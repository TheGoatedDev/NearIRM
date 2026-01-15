import { Resend } from "resend";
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

const resend = new Resend(env.RESEND_API_KEY);

export const sendEmailResend = async (params: {
	to: string;
	subject: string;
	text: string;
}) => {
	const { error } = await resend.emails.send({
		from: env.RESEND_FROM_EMAIL,
		to: params.to,
		subject: params.subject,
		text: params.text,
	});

	if (error) {
		throw new Error(error.message);
	}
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
