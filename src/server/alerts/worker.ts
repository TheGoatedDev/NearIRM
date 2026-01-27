import { Worker, type Job } from "bullmq";
import { createId } from "@paralleldrive/cuid2";
import { and, eq, gt } from "drizzle-orm";
import { workerConnection } from "@/server/queue/connection";
import { db } from "@/server/db";
import { alerts } from "@/server/db/schema/alerts";
import { integrations } from "@/server/db/schema/integrations";
import { computeIncidentKey } from "./fingerprint";
import {
	extractGrafanaSeverity,
	normalizeSeverity,
	type InternalSeverity,
} from "./normalize";
import { createAlertAuditEntry } from "./audit";
import type {
	GrafanaWebhookPayload,
	GenericWebhookPayload,
	AlertJobData,
} from "./schemas";

interface ProcessedAlert {
	id: string;
	incidentKey: string;
	deduplicated: boolean;
	occurrenceCount: number;
}

/**
 * Process a single alert from the ingestion queue.
 * Handles both Grafana and generic webhook payloads.
 */
export async function processAlertJob(
	job: Job<AlertJobData>,
): Promise<ProcessedAlert | ProcessedAlert[]> {
	const { integrationId, source, payload, receivedAt } = job.data;

	// Load integration for severity mapping and dedup window
	const integration = await db.query.integrations.findFirst({
		where: eq(integrations.id, integrationId),
	});

	if (!integration) {
		throw new Error(`Integration not found: ${integrationId}`);
	}

	const dedupWindowHours = integration.dedupWindowHours ?? 24;
	const severityMapping = integration.severityMapping as Record<
		string,
		string
	> | null;

	if (source === "grafana") {
		// Grafana sends array of alerts - process each
		const grafanaPayload = payload as GrafanaWebhookPayload;
		const results: ProcessedAlert[] = [];

		for (const alert of grafanaPayload.alerts) {
			const result = await processGrafanaAlert(
				integrationId,
				integration.organizationId,
				alert,
				grafanaPayload,
				severityMapping,
				dedupWindowHours,
				receivedAt,
			);
			results.push(result);
		}

		return results;
	} else {
		// Generic webhook - single alert
		const genericPayload = payload as GenericWebhookPayload;
		return processGenericAlert(
			integrationId,
			integration.organizationId,
			genericPayload,
			severityMapping,
			dedupWindowHours,
			receivedAt,
		);
	}
}

async function processGrafanaAlert(
	integrationId: string,
	organizationId: string,
	alert: GrafanaWebhookPayload["alerts"][0],
	envelope: GrafanaWebhookPayload,
	severityMapping: Record<string, string> | null,
	dedupWindowHours: number,
	receivedAt: string,
): Promise<ProcessedAlert> {
	// Extract alertname from labels (Grafana convention)
	const alertname =
		alert.labels.alertname ??
		alert.labels.__alert_rule_title__ ??
		"unknown";

	// Compute incident key from alertname + labels
	const incidentKey = await computeIncidentKey({
		alertname,
		labels: alert.labels,
	});

	// Extract and normalize severity
	const severity = extractGrafanaSeverity(alert.labels, severityMapping);

	// Map status to internal state
	const state = alert.status === "resolved" ? "resolved" : "firing";

	// Check for existing alert within dedup window
	return deduplicateAndInsert({
		integrationId,
		organizationId,
		incidentKey,
		alertname,
		severity,
		state,
		labels: alert.labels,
		annotations: alert.annotations ?? {},
		source: "grafana",
		rawPayload: { alert, envelope },
		dedupWindowHours,
		receivedAt,
	});
}

async function processGenericAlert(
	integrationId: string,
	organizationId: string,
	payload: GenericWebhookPayload,
	severityMapping: Record<string, string> | null,
	dedupWindowHours: number,
	receivedAt: string,
): Promise<ProcessedAlert> {
	const {
		alertname,
		status,
		severity: sourceSeverity,
		labels,
		annotations,
	} = payload;

	// Compute incident key
	const incidentKey = await computeIncidentKey({
		alertname,
		labels: labels ?? {},
	});

	// Normalize severity
	const severity = normalizeSeverity(sourceSeverity, severityMapping);

	// Map status to internal state
	const state = status === "resolved" ? "resolved" : "firing";

	return deduplicateAndInsert({
		integrationId,
		organizationId,
		incidentKey,
		alertname,
		severity,
		state,
		labels: labels ?? {},
		annotations: annotations ?? {},
		source: "generic",
		rawPayload: payload,
		dedupWindowHours,
		receivedAt,
	});
}

interface AlertData {
	integrationId: string;
	organizationId: string;
	incidentKey: string;
	alertname: string;
	severity: InternalSeverity;
	state: "firing" | "acknowledged" | "resolved";
	labels: Record<string, string>;
	annotations: Record<string, string>;
	source: "grafana" | "generic";
	rawPayload: unknown;
	dedupWindowHours: number;
	receivedAt: string;
}

async function deduplicateAndInsert(
	data: AlertData,
): Promise<ProcessedAlert> {
	const cutoff = new Date();
	cutoff.setHours(cutoff.getHours() - data.dedupWindowHours);

	// Check for existing alert within dedup window
	const existingAlert = await db.query.alerts.findFirst({
		where: and(
			eq(alerts.incidentKey, data.incidentKey),
			eq(alerts.integrationId, data.integrationId),
			gt(alerts.lastSeenAt, cutoff),
		),
	});

	if (existingAlert) {
		// Duplicate - update lastSeenAt and increment counter
		const newCount = existingAlert.occurrenceCount + 1;

		await db.transaction(async (tx) => {
			await tx
				.update(alerts)
				.set({
					lastSeenAt: new Date(),
					occurrenceCount: newCount,
					// Update state if resolved alert comes in
					...(data.state === "resolved"
						? {
								state: "resolved",
								resolvedAt: new Date(),
							}
						: {}),
				})
				.where(eq(alerts.id, existingAlert.id));

			await createAlertAuditEntry(
				tx,
				existingAlert.id,
				"alert_deduplicated",
				{
					occurrenceCount: newCount,
					receivedAt: data.receivedAt,
				},
			);

			// If status changed to resolved, also log that
			if (
				data.state === "resolved" &&
				existingAlert.state !== "resolved"
			) {
				await createAlertAuditEntry(tx, existingAlert.id, "alert_resolved", {
					source: "webhook",
					previousState: existingAlert.state,
				});
			}
		});

		return {
			id: existingAlert.id,
			incidentKey: data.incidentKey,
			deduplicated: true,
			occurrenceCount: newCount,
		};
	}

	// New alert - create with full data
	const alertId = createId();

	await db.transaction(async (tx) => {
		await tx.insert(alerts).values({
			id: alertId,
			organizationId: data.organizationId,
			integrationId: data.integrationId,
			incidentKey: data.incidentKey,
			alertname: data.alertname,
			severity: data.severity,
			state: data.state,
			labels: data.labels,
			annotations: data.annotations,
			source: data.source,
			rawPayload: data.rawPayload as Record<string, unknown>,
			occurrenceCount: 1,
			firstSeenAt: new Date(),
			lastSeenAt: new Date(),
			...(data.state === "resolved" ? { resolvedAt: new Date() } : {}),
		});

		await createAlertAuditEntry(tx, alertId, "alert_created", {
			source: data.source,
			severity: data.severity,
			state: data.state,
			incidentKey: data.incidentKey,
		});
	});

	return {
		id: alertId,
		incidentKey: data.incidentKey,
		deduplicated: false,
		occurrenceCount: 1,
	};
}

/**
 * Start the alert ingestion worker.
 * Call this from a separate worker process (not the Next.js API).
 */
export function startAlertWorker(): Worker<AlertJobData> {
	const worker = new Worker<AlertJobData>(
		"alert-ingestion",
		processAlertJob,
		{
			connection: workerConnection,
			concurrency: 5, // Process 5 jobs in parallel
		},
	);

	worker.on("completed", (job, result) => {
		console.log(`Alert job ${job.id} completed:`, result);
	});

	worker.on("failed", (job, err) => {
		console.error(`Alert job ${job?.id} failed:`, err.message);
	});

	worker.on("error", (err) => {
		console.error("Alert worker error:", err);
	});

	console.log("Alert ingestion worker started");
	return worker;
}
