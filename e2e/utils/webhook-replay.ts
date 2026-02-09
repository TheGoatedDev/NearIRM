/**
 * Polar webhook replay utilities with HMAC signature generation (Svix format).
 *
 * Polar uses Svix for webhook delivery, which uses the following format:
 * - Headers: webhook-id, webhook-timestamp, webhook-signature
 * - Signature: base64(HMAC-SHA256(secret, "${msg_id}.${timestamp}.${body}"))
 * - Secret is base64-decoded before use as HMAC key (Svix prefixes with "whsec_")
 */

import { createHmac } from "node:crypto";

export interface PolarWebhookEvent {
	type: string;
	data: {
		id: string;
		status: string;
		recurringInterval: "month" | "year";
		currentPeriodStart: Date;
		currentPeriodEnd: Date;
		cancelAtPeriodEnd: boolean;
		canceledAt: Date | null;
		endedAt: Date | null;
		trialStart?: Date | null;
		trialEnd?: Date | null;
		seats?: number | null;
		metadata?: Record<string, string>;
	};
}

/**
 * Generate Svix-compatible webhook signature.
 */
export function generatePolarWebhookSignature(
	payload: string,
	secret: string,
	msgId: string,
	timestamp: string,
): string {
	// Strip whsec_ prefix if present
	const cleanSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;

	// Base64-decode the secret to get raw key bytes
	const keyBytes = Buffer.from(cleanSecret, "base64");

	// Compute HMAC-SHA256 of "${msgId}.${timestamp}.${payload}"
	const signedContent = `${msgId}.${timestamp}.${payload}`;
	const hmac = createHmac("sha256", keyBytes);
	hmac.update(signedContent);
	const signature = hmac.digest("base64");

	// Return in Svix format: "v1,{signature}"
	return `v1,${signature}`;
}

/**
 * Replay a Polar webhook event to the application's webhook endpoint.
 * Returns the fetch Response for verification in tests.
 */
export async function replayPolarWebhook(
	event: PolarWebhookEvent,
	webhookSecret?: string,
): Promise<Response> {
	const secret =
		webhookSecret ??
		process.env.POLAR_WEBHOOK_SECRET ??
		"whsec_test_placeholder";

	const msgId = `msg_${Date.now()}`;
	const timestamp = Math.floor(Date.now() / 1000).toString();
	const payload = JSON.stringify(event);

	const signature = generatePolarWebhookSignature(
		payload,
		secret,
		msgId,
		timestamp,
	);

	return fetch("http://localhost:3000/api/auth/polar/webhooks", {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"webhook-id": msgId,
			"webhook-timestamp": timestamp,
			"webhook-signature": signature,
		},
		body: payload,
	});
}

/**
 * Create a subscription.created event payload.
 */
export function createSubscriptionCreatedEvent(
	customerId: string,
	productId: string,
	referenceId: string,
): PolarWebhookEvent {
	const now = new Date();
	const periodEnd = new Date();
	periodEnd.setMonth(periodEnd.getMonth() + 1);

	return {
		type: "subscription.created",
		data: {
			id: `sub_${Date.now()}`,
			status: "active",
			recurringInterval: "month",
			currentPeriodStart: now,
			currentPeriodEnd: periodEnd,
			cancelAtPeriodEnd: false,
			canceledAt: null,
			endedAt: null,
			trialStart: null,
			trialEnd: null,
			seats: null,
			metadata: {
				referenceId,
				customerId,
				productId,
			},
		},
	};
}

/**
 * Create a subscription.canceled event payload.
 */
export function createSubscriptionCancelledEvent(
	subscriptionId: string,
	customerId: string,
	referenceId: string,
): PolarWebhookEvent {
	const now = new Date();
	const periodEnd = new Date();
	periodEnd.setMonth(periodEnd.getMonth() + 1);

	return {
		type: "subscription.canceled",
		data: {
			id: subscriptionId,
			status: "canceled",
			recurringInterval: "month",
			currentPeriodStart: now,
			currentPeriodEnd: periodEnd,
			cancelAtPeriodEnd: true,
			canceledAt: now,
			endedAt: null,
			trialStart: null,
			trialEnd: null,
			seats: null,
			metadata: {
				referenceId,
				customerId,
			},
		},
	};
}

/**
 * Create a subscription.updated event payload.
 */
export function createSubscriptionUpdatedEvent(
	subscriptionId: string,
	customerId: string,
	referenceId: string,
	status: string,
	recurringInterval: "month" | "year" = "month",
): PolarWebhookEvent {
	const now = new Date();
	const periodEnd = new Date();
	periodEnd.setMonth(periodEnd.getMonth() + 1);

	return {
		type: "subscription.updated",
		data: {
			id: subscriptionId,
			status,
			recurringInterval: recurringInterval,
			currentPeriodStart: now,
			currentPeriodEnd: periodEnd,
			cancelAtPeriodEnd: false,
			canceledAt: null,
			endedAt: null,
			trialStart: null,
			trialEnd: null,
			seats: null,
			metadata: {
				referenceId,
				customerId,
			},
		},
	};
}
