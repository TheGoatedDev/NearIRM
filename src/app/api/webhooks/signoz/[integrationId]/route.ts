import { type NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/logger";
import { logFailedAuth, verifyApiKey } from "@/server/alerts/auth";
import { signozWebhookSchema } from "@/server/alerts/schemas";
import { alertIngestionQueue } from "@/server/queue/queues";

/**
 * POST /api/webhooks/signoz/[integrationId]
 *
 * Receives SigNoz Alertmanager webhook payloads.
 * Validates API key, parses payload, enqueues for processing, returns 202.
 *
 * Headers:
 *   Authorization: Bearer <key> (primary method, SigNoz default)
 *   X-API-Key: Integration API key (fallback for backward compatibility)
 *
 * Response:
 *   202 Accepted - Alert enqueued for processing
 *   400 Bad Request - Invalid payload
 *   401 Unauthorized - Invalid or missing API key
 *   500 Internal Server Error - Queue error
 */
export async function POST(
	request: NextRequest,
	{ params }: { params: Promise<{ integrationId: string }> },
): Promise<NextResponse> {
	const { integrationId } = await params;

	// 1. Authenticate
	// SigNoz sends API key as Bearer token in Authorization header
	const authHeader = request.headers.get("Authorization");
	const apiKey = authHeader?.startsWith("Bearer ")
		? authHeader.slice(7)
		: request.headers.get("X-API-Key");
	const integration = await verifyApiKey(integrationId, apiKey);

	if (!integration) {
		await logFailedAuth(integrationId, "Invalid API key", {
			hasAuthHeader: !!authHeader,
			hasKey: !!apiKey,
			userAgent: request.headers.get("User-Agent"),
			ip:
				request.headers.get("X-Forwarded-For") ??
				request.headers.get("X-Real-IP"),
		});
		return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
	}

	// 2. Check integration type matches endpoint
	if (integration.type !== "signoz") {
		await logFailedAuth(integrationId, "Integration type mismatch", {
			expected: "signoz",
			actual: integration.type,
		});
		return NextResponse.json(
			{ error: "Integration type mismatch. Use the correct webhook URL." },
			{ status: 400 },
		);
	}

	// 3. Parse and validate payload
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
	}

	const parsed = signozWebhookSchema.safeParse(body);
	if (!parsed.success) {
		return NextResponse.json(
			{
				error: "Invalid payload",
				details: parsed.error.issues.map((i) => ({
					path: i.path.join("."),
					message: i.message,
				})),
			},
			{ status: 400 },
		);
	}

	// 4. Enqueue for async processing
	try {
		await alertIngestionQueue.add(
			"signoz-alert",
			{
				integrationId,
				source: "signoz",
				payload: parsed.data,
				receivedAt: new Date().toISOString(),
			},
			{
				// Use SigNoz's groupKey as job ID for idempotency
				// BullMQ forbids ':' in custom job IDs, so replace them
				jobId: parsed.data.groupKey
					? `signoz-${integrationId}-${parsed.data.groupKey.replaceAll(":", "_")}-${Date.now()}`
					: undefined,
			},
		);
	} catch (err) {
		logger.error("Failed to enqueue alert:", err);
		return NextResponse.json(
			{ error: "Failed to process alert" },
			{ status: 500 },
		);
	}

	// 5. Return 202 Accepted immediately
	return NextResponse.json(
		{
			status: "accepted",
			alerts: parsed.data.alerts.length,
		},
		{ status: 202 },
	);
}
