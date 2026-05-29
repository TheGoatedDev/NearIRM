/**
 * Notification Send Utilities
 *
 * Dispatches notifications to channels with delivery tracking.
 * Creates delivery records and embeds acknowledgment deep links.
 */

import { env } from "@/env";
import { logger } from "@/lib/logger";
import { isChannelDisabled } from "@/lib/notifications";
import {
	pushoverConfigSchema,
	webpushConfigSchema,
} from "@/lib/schemas/targets";
import { generateAckToken } from "@/server/alerts/tokens";
import { db } from "@/server/db";
import { notificationQueue } from "@/server/queue/queues";
import { sendPushoverMessage } from "./pushover";
import {
	sendDiscordEmbed,
	sendEmailSMTP,
	sendGenericWebhook,
	sendSlackWebhook,
	sendWebPush,
} from "./senders";

type NotificationType = "escalation" | "resolved";
type ResolutionSource = "auto" | "manual" | "external";

/** Escape HTML special characters to prevent XSS in email content. */
function escapeHtml(str: string): string {
	return str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function getResolutionSourceText(source: ResolutionSource | undefined): string {
	switch (source) {
		case "manual":
			return "Resolved manually";
		case "auto":
			return "Auto-resolved";
		case "external":
			return "Resolved by source system";
		default:
			return "Resolved";
	}
}

function getPushoverPriority(
	tier: "standard" | "important" | "critical",
): 0 | 1 | 2 {
	if (tier === "critical") return 2;
	if (tier === "important") return 1;
	return 0;
}

interface SendNotificationParams {
	alertId: string;
	userId: string;
	channel: string;
	destination: string;
	tier: "standard" | "important" | "critical";
	escalationId?: string;
	notificationType?: NotificationType;
	resolutionSource?: ResolutionSource;
	resolvedByUserId?: string;
	attemptNumber?: number;
}

interface SendResolveNotificationParams {
	alertId: string;
	source: ResolutionSource;
	userId?: string;
}

interface SendResult {
	success: boolean;
	deliveryId: string;
	providerMessageId?: string;
	error?: string;
}

/**
 * Generate acknowledgment token and build deep link URL.
 */
async function generateAckTokenAndUrl(
	alertId: string,
): Promise<{ token: string; ackUrl: string }> {
	const { token } = await generateAckToken(alertId);
	const baseUrl = env.BETTER_AUTH_URL ?? "http://localhost:3000";
	const ackUrl = `${baseUrl}/api/alerts/${alertId}/acknowledge?token=${token}`;

	return { token, ackUrl };
}

/**
 * Send notification through user's preferred channel with delivery tracking.
 */
export async function sendNotification(
	params: SendNotificationParams,
): Promise<SendResult> {
	const {
		alertId,
		userId,
		channel,
		destination,
		tier,
		escalationId,
		notificationType = "escalation",
		resolutionSource,
		attemptNumber = 1,
	} = params;

	// Block globally disabled channels
	if (isChannelDisabled(channel)) {
		const delivery = await db.notificationDelivery.create({
			data: {
				alertId,
				escalationId,
				userId,
				channel,
				destination,
				tier,
				deliveryStatus: "failed",
				error: "Channel disabled by administrator",
				attemptNumber,
				createdAt: new Date(),
			},
		});

		return {
			success: false,
			deliveryId: delivery.id,
			error: "Channel disabled by administrator",
		};
	}

	// Load alert details
	const alert = await db.alert.findFirst({
		where: { id: alertId },
	});

	if (!alert) {
		throw new Error(`Alert ${alertId} not found`);
	}

	// Load user details
	const targetUser = await db.user.findFirst({
		where: { id: userId },
	});

	if (!targetUser) {
		throw new Error(`User ${userId} not found`);
	}

	// Create delivery record with pending status
	const delivery = await db.notificationDelivery.create({
		data: {
			alertId,
			escalationId,
			userId,
			channel,
			destination,
			tier,
			deliveryStatus: "pending",
			attemptNumber,
			createdAt: new Date(),
		},
	});

	const deliveryId = delivery.id;

	// Update to sending status
	await db.notificationDelivery.update({
		where: { id: deliveryId },
		data: { deliveryStatus: "sending" },
	});

	try {
		// Build notification payload
		const title = alert.alertname;
		const body =
			alert.annotations?.summary ??
			alert.annotations?.description ??
			"Alert fired";
		const severity = alert.severity;
		const isResolved = notificationType === "resolved";
		const resolutionText = getResolutionSourceText(resolutionSource);

		let providerMessageId: string | undefined;

		if (isResolved) {
			// Resolve notifications — informational only, no ack link
			switch (channel) {
				case "email": {
					const safeTitle = escapeHtml(title);
					const safeSeverity = escapeHtml(severity);
					const safeBody = escapeHtml(body);
					const safeResolutionText = escapeHtml(resolutionText);

					await sendEmailSMTP({
						to: destination,
						subject: `[RESOLVED] ${title}`,
						html: `
								<h2>\u2705 Resolved: ${safeTitle}</h2>
								<p><strong>Severity:</strong> ${safeSeverity}</p>
								<p><strong>Resolution:</strong> ${safeResolutionText}</p>
								<p>${safeBody}</p>
								<p>This alert has been resolved. No action required.</p>
							`,
						text: `RESOLVED: ${title}\nSeverity: ${severity}\nResolution: ${resolutionText}\n\n${body}\n\nThis alert has been resolved. No action required.`,
					});
					break;
				}

				case "webhook": {
					await sendGenericWebhook(destination, {
						title: `[RESOLVED] ${title}`,
						body: `${resolutionText}: ${body}`,
						severity,
						alertId,
						organizationId: alert.organizationId,
					});
					break;
				}

				case "slack": {
					await sendSlackWebhook(destination, {
						title: `[RESOLVED] ${title}`,
						body: `${resolutionText}: ${body}`,
						severity,
						alertId,
						organizationId: alert.organizationId,
					});
					break;
				}

				case "discord": {
					const org = await db.organization.findFirst({
						where: { id: alert.organizationId },
						select: { name: true },
					});

					await sendDiscordEmbed(destination, {
						title: `[RESOLVED] ${title}`,
						body: `${resolutionText}: ${body}`,
						severity,
						alertId,
						organizationName: org?.name ?? "Unknown Organization",
						source: alert.source,
						notificationTier: tier,
					});
					break;
				}

				case "push": {
					const subscription = webpushConfigSchema.parse(
						JSON.parse(destination),
					);

					await sendWebPush({
						subscription,
						payload: {
							title: `[RESOLVED] ${title}`,
							body: `${resolutionText}: ${body}`,
							severity,
							alertId,
							organizationId: alert.organizationId,
						},
					});
					break;
				}

				case "pushover": {
					const config = pushoverConfigSchema.parse(JSON.parse(destination));
					const result = await sendPushoverMessage({
						appToken: config.appToken,
						userKey: config.userKey,
						title: `[RESOLVED] ${title}`,
						message: `${resolutionText}: ${body}`,
						priority: 0,
					});
					providerMessageId = result.requestId;
					break;
				}

				case "whatsapp":
				case "whatsapp_message":
				case "whatsapp_call": {
					if (!env.WAHA_API_URL) {
						throw new Error("WhatsApp not configured - WAHA_API_URL missing");
					}

					const response = await fetch(`${env.WAHA_API_URL}/api/sendText`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							session: "default",
							chatId: destination,
							text: `\u2705 *RESOLVED: ${title}* (${severity})\n\n${resolutionText}: ${body}\n\nThis alert has been resolved.`,
						}),
					});

					if (!response.ok) {
						throw new Error(`WhatsApp send failed: ${response.status}`);
					}

					const result = (await response.json()) as { id?: string };
					providerMessageId = result.id;
					break;
				}

				default:
					throw new Error(`Unknown channel: ${channel}`);
			}
		} else {
			// Escalation notifications — include ack link
			const { ackUrl } = await generateAckTokenAndUrl(alertId);

			switch (channel) {
				case "email": {
					const safeTitle = escapeHtml(title);
					const safeSeverity = escapeHtml(severity);
					const safeBody = escapeHtml(body);
					const safeAckUrl = encodeURI(ackUrl);

					await sendEmailSMTP({
						to: destination,
						subject: `[${severity.toUpperCase()}] ${title}`,
						html: `
							<h2>${safeTitle}</h2>
							<p><strong>Severity:</strong> ${safeSeverity}</p>
							<p>${safeBody}</p>
							<p><a href="${safeAckUrl}">Acknowledge Alert</a></p>
						`,
						text: `${title}\nSeverity: ${severity}\n\n${body}\n\nAcknowledge: ${ackUrl}`,
					});
					break;
				}

				case "webhook": {
					await sendGenericWebhook(destination, {
						title,
						body,
						severity,
						alertId,
						organizationId: alert.organizationId,
					});
					break;
				}

				case "slack": {
					await sendSlackWebhook(destination, {
						title,
						body,
						severity,
						alertId,
						organizationId: alert.organizationId,
					});
					break;
				}

				case "discord": {
					const org = await db.organization.findFirst({
						where: { id: alert.organizationId },
						select: { name: true },
					});

					const labels =
						alert.labels &&
						typeof alert.labels === "object" &&
						!Array.isArray(alert.labels)
							? (alert.labels as Record<string, string>)
							: undefined;

					await sendDiscordEmbed(destination, {
						title,
						body,
						severity,
						alertId,
						organizationName: org?.name ?? "Unknown Organization",
						source: alert.source,
						labels,
						notificationTier: tier,
					});
					break;
				}

				case "push": {
					const subscription = webpushConfigSchema.parse(
						JSON.parse(destination),
					);

					await sendWebPush({
						subscription,
						payload: {
							title,
							body,
							severity,
							alertId,
							organizationId: alert.organizationId,
						},
					});
					break;
				}

				case "pushover": {
					const config = pushoverConfigSchema.parse(JSON.parse(destination));
					const result = await sendPushoverMessage({
						appToken: config.appToken,
						userKey: config.userKey,
						title,
						message: `${severity.toUpperCase()}: ${body}`,
						priority: getPushoverPriority(tier),
						url: ackUrl,
						urlTitle: "Acknowledge in NearIRM",
						tags: alertId,
					});
					if (tier === "critical" && !result.receipt) {
						throw new Error("Pushover emergency notification missing receipt");
					}
					providerMessageId = result.receipt ?? result.requestId;
					break;
				}

				case "whatsapp":
				case "whatsapp_message":
				case "whatsapp_call": {
					if (!env.WAHA_API_URL) {
						throw new Error("WhatsApp not configured - WAHA_API_URL missing");
					}

					const response = await fetch(`${env.WAHA_API_URL}/api/sendText`, {
						method: "POST",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify({
							session: "default",
							chatId: destination,
							text: `*${title}* (${severity})\n\n${body}\n\nAcknowledge: ${ackUrl}`,
						}),
					});

					if (!response.ok) {
						throw new Error(`WhatsApp send failed: ${response.status}`);
					}

					const result = (await response.json()) as { id?: string };
					providerMessageId = result.id;
					break;
				}

				default:
					throw new Error(`Unknown channel: ${channel}`);
			}
		}

		// Update delivery status to sent
		await db.notificationDelivery.update({
			where: { id: deliveryId },
			data: {
				deliveryStatus: "sent",
				sentAt: new Date(),
				providerMessageId,
			},
		});

		return {
			success: true,
			deliveryId,
			providerMessageId,
		};
	} catch (error) {
		// Update delivery status to failed
		const errorMessage =
			error instanceof Error ? error.message : "Unknown error";

		await db.notificationDelivery.update({
			where: { id: deliveryId },
			data: {
				deliveryStatus: "failed",
				error: errorMessage,
			},
		});

		return {
			success: false,
			deliveryId,
			error: errorMessage,
		};
	}
}

/**
 * Send resolve notifications to everyone who was previously notified for an alert.
 *
 * Queries NotificationDelivery for distinct successful recipients and enqueues
 * a notification job per unique (userId, channel, destination).
 */
export async function sendResolveNotification(
	params: SendResolveNotificationParams,
): Promise<void> {
	const { alertId, source, userId } = params;

	// Find distinct recipients who successfully received notifications for this alert
	const deliveries = await db.notificationDelivery.findMany({
		where: {
			alertId,
			deliveryStatus: { in: ["sent", "delivered"] },
		},
		select: {
			userId: true,
			channel: true,
			destination: true,
		},
		distinct: ["userId", "channel", "destination"],
	});

	if (deliveries.length === 0) {
		logger.info(
			`No previous recipients found for alert ${alertId}, skipping resolve notifications`,
		);
		return;
	}

	logger.info(
		`Sending resolve notifications to ${deliveries.length} recipients for alert ${alertId} (source=${source})`,
	);

	for (const delivery of deliveries) {
		await notificationQueue.add("send-notification", {
			userId: delivery.userId,
			alertId,
			tier: "standard",
			channel: delivery.channel,
			destination: delivery.destination,
			notificationType: "resolved",
			resolutionSource: source,
			resolvedByUserId: userId,
		});
	}
}
