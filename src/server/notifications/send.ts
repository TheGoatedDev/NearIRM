/**
 * Notification Send Utilities
 *
 * Dispatches notifications to channels with delivery tracking.
 * Creates delivery records and embeds acknowledgment deep links.
 */

import { eq } from "drizzle-orm";
import { env } from "@/env";
import { isChannelDisabled } from "@/lib/notifications";
import { webpushConfigSchema } from "@/lib/schemas/targets";
import { generateAckToken } from "@/server/alerts/tokens";
import { db } from "@/server/db";
import { alerts } from "@/server/db/schema/alerts";
import { user } from "@/server/db/schema/better-auth";
import { notificationDeliveries } from "@/server/db/schema/notifications";
import {
	sendDiscordEmbed,
	sendEmailSMTP,
	sendGenericWebhook,
	sendSlackWebhook,
	sendWebPush,
} from "./senders";

/** Escape HTML special characters to prevent XSS in email content. */
function escapeHtml(str: string): string {
	return str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

interface SendNotificationParams {
	alertId: string;
	userId: string;
	channel: string;
	destination: string;
	tier: "standard" | "important" | "critical";
	escalationId?: string;
	attemptNumber?: number;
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
		attemptNumber = 1,
	} = params;

	// Block globally disabled channels
	if (isChannelDisabled(channel)) {
		const [delivery] = await db.insert(notificationDeliveries).values({
			alertId,
			escalationId,
			userId,
			channel,
			destination,
			tier,
			status: "failed",
			error: "Channel disabled by administrator",
			attemptNumber,
		});

		return {
			success: false,
			deliveryId: delivery.insertId.toString(),
			error: "Channel disabled by administrator",
		};
	}

	// Load alert details
	const alert = await db.query.alerts.findFirst({
		where: eq(alerts.id, alertId),
	});

	if (!alert) {
		throw new Error(`Alert ${alertId} not found`);
	}

	// Load user details
	const targetUser = await db.query.user.findFirst({
		where: eq(user.id, userId),
	});

	if (!targetUser) {
		throw new Error(`User ${userId} not found`);
	}

	// Create delivery record with pending status
	const [delivery] = await db.insert(notificationDeliveries).values({
		alertId,
		escalationId,
		userId,
		channel,
		destination,
		tier,
		status: "pending",
		attemptNumber,
	});

	const deliveryId = delivery.insertId.toString();

	// Update to sending status
	await db
		.update(notificationDeliveries)
		.set({ status: "sending" })
		.where(eq(notificationDeliveries.id, deliveryId));

	try {
		// Generate acknowledgment token and URL
		const { ackUrl } = await generateAckTokenAndUrl(alertId);

		// Build notification payload
		const title = alert.alertname;
		const body =
			alert.annotations?.summary ??
			alert.annotations?.description ??
			"Alert fired";
		const severity = alert.severity;

		let providerMessageId: string | undefined;

		// Dispatch to channel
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
				await sendDiscordEmbed(destination, {
					title,
					body,
					severity,
					alertId,
					organizationId: alert.organizationId,
				});
				break;
			}

			case "push": {
				// Parse push subscription from destination (stored as JSON string)
				const subscription = webpushConfigSchema.parse(JSON.parse(destination));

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

			case "whatsapp": {
				// WAHA API integration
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

		// Update delivery status to sent
		await db
			.update(notificationDeliveries)
			.set({
				status: "sent",
				sentAt: new Date(),
				providerMessageId,
			})
			.where(eq(notificationDeliveries.id, deliveryId));

		return {
			success: true,
			deliveryId,
			providerMessageId,
		};
	} catch (error) {
		// Update delivery status to failed
		const errorMessage =
			error instanceof Error ? error.message : "Unknown error";

		await db
			.update(notificationDeliveries)
			.set({
				status: "failed",
				error: errorMessage,
			})
			.where(eq(notificationDeliveries.id, deliveryId));

		return {
			success: false,
			deliveryId,
			error: errorMessage,
		};
	}
}
