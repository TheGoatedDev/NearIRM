/**
 * Polar webhook replay utilities with HMAC signature generation (standardwebhooks format).
 *
 * Polar uses standardwebhooks library for webhook delivery, which uses the following format:
 * - Headers: webhook-id, webhook-timestamp, webhook-signature
 * - Signature: base64(HMAC-SHA256(secret_bytes, "${msg_id}.${timestamp}.${body}"))
 * - The Polar SDK converts the UTF-8 secret to base64, then standardwebhooks base64-decodes it back.
 *   Net effect: the HMAC key is the original secret as UTF-8 bytes.
 *
 * IMPORTANT: Payload must match @polar-sh/sdk Zod schemas exactly:
 * - Top-level: { type, timestamp, data }
 * - All field names in snake_case (SDK transforms to camelCase internally)
 * - Nested customer, product, prices, meters, discount objects required
 */

import { createHmac } from "node:crypto";

/**
 * Raw Polar webhook event payload (snake_case, matching SDK inbound schemas).
 * This is the JSON structure sent over the wire.
 */
export interface PolarWebhookEvent {
	type: string;
	timestamp: string;
	data: Record<string, unknown>;
}

/**
 * Generate standardwebhooks-compatible webhook signature.
 *
 * The Polar SDK converts the UTF-8 secret to base64, then passes it to standardwebhooks.
 * The standardwebhooks constructor base64-decodes it back to get the original bytes.
 * Net effect: the HMAC key is the original secret as UTF-8 bytes.
 */
export function generatePolarWebhookSignature(
	payload: string,
	secret: string,
	msgId: string,
	timestamp: string,
): string {
	const signedContent = `${msgId}.${timestamp}.${payload}`;
	const hmac = createHmac("sha256", Buffer.from(secret, "utf-8"));
	hmac.update(signedContent);
	const signature = hmac.digest("base64");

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
		"whsec_test_secret_for_e2e_webhooks_validation";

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
 * Build a minimal but schema-compliant Polar customer object (snake_case).
 */
function buildCustomer(customerId: string): Record<string, unknown> {
	const now = new Date().toISOString();
	return {
		id: customerId,
		created_at: now,
		modified_at: null,
		metadata: {},
		external_id: null,
		email: "test@e2e-test.local",
		email_verified: true,
		type: null,
		name: null,
		billing_address: null,
		tax_id: null,
		organization_id: "polar_org_e2e",
		deleted_at: null,
		avatar_url: "https://example.com/avatar.png",
	};
}

/**
 * Build a minimal but schema-compliant Polar product price object (snake_case).
 */
function buildPrice(
	productId: string,
	recurringInterval: "month" | "year",
): Record<string, unknown> {
	const now = new Date().toISOString();
	return {
		created_at: now,
		modified_at: null,
		id: `price_${Date.now()}`,
		source: "catalog",
		amount_type: "fixed",
		is_archived: false,
		product_id: productId,
		type: "recurring",
		recurring_interval: recurringInterval,
		price_currency: "usd",
		price_amount: recurringInterval === "month" ? 2900 : 29000,
	};
}

/**
 * Build a minimal but schema-compliant Polar product object (snake_case).
 */
function buildProduct(
	productId: string,
	recurringInterval: "month" | "year",
): Record<string, unknown> {
	const now = new Date().toISOString();
	return {
		id: productId,
		created_at: now,
		modified_at: null,
		trial_interval: null,
		trial_interval_count: null,
		name: "NearIRM Pro",
		description: null,
		recurring_interval: recurringInterval,
		recurring_interval_count: 1,
		is_recurring: true,
		is_archived: false,
		organization_id: "polar_org_e2e",
		metadata: {},
		prices: [buildPrice(productId, recurringInterval)],
		benefits: [],
		medias: [],
		attached_custom_fields: [],
	};
}

/**
 * Build a full subscription data object matching Subscription$inboundSchema (snake_case).
 */
function buildSubscriptionData(opts: {
	subscriptionId: string;
	customerId: string;
	productId: string;
	referenceId: string;
	status: string;
	recurringInterval: "month" | "year";
	cancelAtPeriodEnd?: boolean;
	canceledAt?: string | null;
	endedAt?: string | null;
}): Record<string, unknown> {
	const now = new Date().toISOString();
	const periodEnd = new Date();
	periodEnd.setMonth(periodEnd.getMonth() + 1);

	return {
		created_at: now,
		modified_at: null,
		id: opts.subscriptionId,
		amount: opts.recurringInterval === "month" ? 2900 : 29000,
		currency: "usd",
		recurring_interval: opts.recurringInterval,
		recurring_interval_count: 1,
		status: opts.status,
		current_period_start: now,
		current_period_end: periodEnd.toISOString(),
		trial_start: null,
		trial_end: null,
		cancel_at_period_end: opts.cancelAtPeriodEnd ?? false,
		canceled_at: opts.canceledAt ?? null,
		started_at: now,
		ends_at: null,
		ended_at: opts.endedAt ?? null,
		customer_id: opts.customerId,
		product_id: opts.productId,
		discount_id: null,
		checkout_id: null,
		customer_cancellation_reason: null,
		customer_cancellation_comment: null,
		metadata: {
			referenceId: opts.referenceId,
		},
		customer: buildCustomer(opts.customerId),
		product: buildProduct(opts.productId, opts.recurringInterval),
		discount: null,
		prices: [buildPrice(opts.productId, opts.recurringInterval)],
		meters: [],
	};
}

/**
 * Create a subscription.created event payload.
 */
export function createSubscriptionCreatedEvent(
	customerId: string,
	productId: string,
	referenceId: string,
): PolarWebhookEvent {
	return {
		type: "subscription.created",
		timestamp: new Date().toISOString(),
		data: buildSubscriptionData({
			subscriptionId: `sub_${Date.now()}`,
			customerId,
			productId,
			referenceId,
			status: "active",
			recurringInterval: "month",
		}),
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
	const now = new Date().toISOString();
	return {
		type: "subscription.canceled",
		timestamp: now,
		data: buildSubscriptionData({
			subscriptionId,
			customerId,
			productId: `prod_${Date.now()}`,
			referenceId,
			status: "canceled",
			recurringInterval: "month",
			cancelAtPeriodEnd: true,
			canceledAt: now,
		}),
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
	return {
		type: "subscription.updated",
		timestamp: new Date().toISOString(),
		data: buildSubscriptionData({
			subscriptionId,
			customerId,
			productId: `prod_${Date.now()}`,
			referenceId,
			status,
			recurringInterval,
		}),
	};
}
