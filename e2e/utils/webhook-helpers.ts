/**
 * Webhook testing utilities for E2E tests.
 *
 * Provides helpers for:
 * - Creating test integrations with API keys
 * - Building webhook payloads (Grafana and generic)
 * - Sending webhook requests
 */

import { createHmac, randomBytes } from "node:crypto";
import { createId } from "@paralleldrive/cuid2";
import { integrations } from "../../src/server/db/schema/integrations";
import type {
	GrafanaWebhookPayload,
	GenericWebhookPayload,
} from "../../src/server/alerts/schemas";
import { getTestDb } from "./db-helpers";

/**
 * Generate API key using the same logic as generateApiKey in auth.ts
 */
function generateApiKey(): { key: string; hash: string; prefix: string } {
	const key = randomBytes(32).toString("hex");
	// Use BETTER_AUTH_SECRET from test env (set in global-setup.ts)
	const secret = "e2e-test-secret-at-least-32-chars-long";
	const hash = createHmac("sha256", secret).update(key).digest("hex");
	const prefix = key.substring(0, 8);
	return { key, hash, prefix };
}

/**
 * Create a test integration in the database.
 * Returns integration ID, API key, and webhook URL.
 */
export async function createTestIntegration(
	orgId: string,
	type: "grafana" | "generic",
): Promise<{
	integrationId: string;
	apiKey: string;
	webhookUrl: string;
}> {
	const db = await getTestDb();
	const { key, hash, prefix } = generateApiKey();

	const integrationId = createId();

	await db.insert(integrations).values({
		id: integrationId,
		organizationId: orgId,
		name: `Test ${type} Integration`,
		type,
		apiKeyHash: hash,
		apiKeyPrefix: prefix,
		isEnabled: true,
	});

	const webhookUrl = `http://localhost:3000/api/webhooks/${type}/${integrationId}`;

	return {
		integrationId,
		apiKey: key,
		webhookUrl,
	};
}

/**
 * Create a Grafana webhook payload with sensible defaults.
 */
export function createGrafanaPayload(opts: {
	alertname: string;
	severity: string;
	status: "firing" | "resolved";
	labels?: Record<string, string>;
	annotations?: Record<string, string>;
}): GrafanaWebhookPayload {
	const now = new Date().toISOString();
	const fingerprint = randomBytes(8).toString("hex");

	return {
		receiver: "test-receiver",
		status: opts.status,
		alerts: [
			{
				status: opts.status,
				labels: {
					alertname: opts.alertname,
					severity: opts.severity,
					...(opts.labels || {}),
				},
				annotations: opts.annotations || {},
				startsAt: now,
				fingerprint,
			},
		],
		groupLabels: {},
		commonLabels: {
			alertname: opts.alertname,
			severity: opts.severity,
		},
		commonAnnotations: opts.annotations || {},
		externalURL: "https://grafana.example.com",
		version: "4",
		groupKey: `{alertname="${opts.alertname}"}`,
	};
}

/**
 * Create a generic webhook payload.
 */
export function createGenericPayload(opts: {
	alertname: string;
	severity?: string;
	status?: "firing" | "resolved";
	labels?: Record<string, string>;
	annotations?: Record<string, string>;
}): GenericWebhookPayload {
	return {
		alertname: opts.alertname,
		status: opts.status || "firing",
		severity: opts.severity,
		labels: opts.labels || {},
		annotations: opts.annotations || {},
	};
}

/**
 * Send a webhook to the specified URL with API key authentication.
 */
export async function sendWebhook(
	webhookUrl: string,
	apiKey: string,
	payload: unknown,
): Promise<Response> {
	return fetch(webhookUrl, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			"X-API-Key": apiKey,
		},
		body: JSON.stringify(payload),
	});
}
