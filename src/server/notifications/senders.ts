import { render } from "@react-email/components";
import nodemailer from "nodemailer";
import type { ReactElement } from "react";
import webpush from "web-push";

import { env } from "@/env";

type WebhookPayload = {
	title: string;
	body: string;
	severity: string;
	alertId: string;
	organizationId: string;
};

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
		console.log("[SMTP] Connection verified successfully");
	} catch (error) {
		console.error(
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
	console.log(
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
		console.log(`[SMTP] Successfully sent email to=${params.to}`);
	} catch (error) {
		console.error(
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
