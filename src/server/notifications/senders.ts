import { render } from "@react-email/components";
import nodemailer from "nodemailer";
import type { ReactElement } from "react";
import webpush from "web-push";
import { env } from "@/env";
import { logger } from "@/lib/logger";

type WebhookPayload = {
	title: string;
	body: string;
	severity: string;
	alertId: string;
	organizationId: string;
};

interface DiscordEmbedPayload {
	title: string;
	body: string;
	severity: string;
	alertId: string;
	organizationName: string;
	source: string;
	labels?: Record<string, string>;
	notificationTier?: "standard" | "important" | "critical";
}

let vapidConfigured = false;

const ensureVapidConfigured = () => {
	if (vapidConfigured) return;
	webpush.setVapidDetails(
		env.WEB_PUSH_SUBJECT,
		env.WEB_PUSH_PUBLIC_KEY,
		env.WEB_PUSH_PRIVATE_KEY,
	);
	vapidConfigured = true;
};

// SMTP transporter for magic link emails
const smtpTransporter = nodemailer.createTransport({
	host: env.SMTP_HOST,
	port: env.SMTP_PORT,
	secure: env.SMTP_SECURE,
	auth: {
		user: env.SMTP_USER,
		pass: env.SMTP_PASS,
	},
});

// Verify SMTP connection on startup (non-blocking)
void (async () => {
	try {
		await smtpTransporter.verify();
		logger.info("[SMTP] Connection verified successfully");
	} catch (error) {
		logger.error(
			"[SMTP] Connection verification failed - emails will not work:",
			error,
		);
	}
})();

export const sendEmailSMTP = async (params: {
	to: string;
	subject: string;
	html?: string;
	text?: string;
}) => {
	logger.info(
		`[SMTP] Sending email to=${params.to} subject="${params.subject}"`,
	);

	try {
		await smtpTransporter.sendMail({
			from: env.SMTP_FROM,
			to: params.to,
			subject: params.subject,
			html: params.html,
			text: params.text,
		});
		logger.info(`[SMTP] Successfully sent email to=${params.to}`);
	} catch (error) {
		logger.error(
			`[SMTP] Failed to send email to=${params.to} subject="${params.subject}"`,
			error,
		);
		throw error;
	}
};

export const sendEmailTemplate = async (params: {
	to: string;
	subject: string;
	template: ReactElement;
	text?: string;
}) => {
	const html = await render(params.template);
	const text =
		params.text ??
		(await render(params.template, {
			plainText: true,
		}));

	await sendEmailSMTP({
		to: params.to,
		subject: params.subject,
		html,
		text,
	});
};

export const sendSlackWebhook = async (
	webhookUrl: string,
	payload: WebhookPayload,
) => {
	const response = await fetch(webhookUrl, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			text: `*${payload.title}* (${payload.severity})\n${payload.body}`,
		}),
	});

	if (!response.ok) {
		throw new Error(`Slack webhook failed: ${response.status}`);
	}
};

export const sendGenericWebhook = async (
	webhookUrl: string,
	payload: WebhookPayload,
) => {
	const response = await fetch(webhookUrl, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	});

	if (!response.ok) {
		throw new Error(`Webhook failed: ${response.status}`);
	}
};

export const sendWebPush = async (params: {
	subscription: {
		endpoint: string;
		keys: { p256dh: string; auth: string };
	};
	payload: WebhookPayload;
}) => {
	ensureVapidConfigured();
	await webpush.sendNotification(
		params.subscription,
		JSON.stringify({
			title: params.payload.title,
			body: params.payload.body,
			data: { alertId: params.payload.alertId },
		}),
	);
};

export const sendDiscordEmbed = async (
	webhookUrl: string,
	payload: DiscordEmbedPayload,
) => {
	// Map severity to Discord embed color (hex integer)
	const severityColors: Record<string, number> = {
		critical: 0xdc2626, // red
		high: 0xf59e0b, // amber
		warning: 0xf59e0b, // amber
		medium: 0x3b82f6, // blue
		low: 0x22c55e, // green
		info: 0x22c55e, // green
	};

	const color = severityColors[payload.severity.toLowerCase()] ?? 0x6b7280; // gray default

	// Map severity to emoji for visual scanning
	const severityEmojis: Record<string, string> = {
		critical: "🔴", // RED_CIRCLE
		high: "🟠", // ORANGE_CIRCLE
		warning: "🟠", // ORANGE_CIRCLE
		medium: "🔵", // BLUE_CIRCLE
		low: "🟢", // GREEN_CIRCLE
		info: "🟢", // GREEN_CIRCLE
	};

	const severityEmoji = severityEmojis[payload.severity.toLowerCase()] ?? "⚪"; // WHITE_CIRCLE default

	// Build description with acknowledge link
	const description = payload.body;

	// Build fields array
	const fields = [
		{
			name: "Organization",
			value: payload.organizationName,
			inline: true,
		},
		{
			name: "Severity",
			value: `${severityEmoji} ${payload.severity}`,
			inline: true,
		},
		{
			name: "Source",
			value: payload.source,
			inline: true,
		},
		{
			name: "Alert ID",
			value: `\`${payload.alertId.slice(0, 8)}...\``,
			inline: false,
		},
	];

	// Add labels field if present (limit to first 5 labels to avoid embed overflow)
	if (payload.labels && Object.keys(payload.labels).length > 0) {
		const labelEntries = Object.entries(payload.labels).slice(0, 5);
		const labelText = labelEntries.map(([k, v]) => `${k}=${v}`).join(", ");
		fields.push({
			name: "Labels",
			value: labelText,
			inline: false,
		});
	}

	const baseUrl = env.NEXT_PUBLIC_APP_URL;
	const iconUrl = `${baseUrl}/nearlunar.png`;

	const embed = {
		title: payload.title,
		description,
		color,
		fields,
		timestamp: new Date().toISOString(),
		footer: {
			text: "NearIRM",
			icon_url: iconUrl,
		},
	};

	const mentionContent =
		payload.notificationTier === "critical"
			? "@everyone"
			: payload.notificationTier === "important"
				? "@here"
				: undefined;

	const response = await fetch(webhookUrl, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(
			mentionContent
				? { content: mentionContent, embeds: [embed] }
				: { embeds: [embed] },
		),
	});

	if (!response.ok) {
		throw new Error(`Discord webhook failed: ${response.status}`);
	}
};
