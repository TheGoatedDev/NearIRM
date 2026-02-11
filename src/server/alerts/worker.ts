import { createId } from "@paralleldrive/cuid2";
import { type Job, Worker } from "bullmq";
import { and, eq, gt } from "drizzle-orm";
import {
	findMatchingPolicy,
	isAlertSuppressed,
	startEscalation,
} from "@/lib/policies";
import { severityMappingSchema } from "@/lib/schemas/integrations";
import { db } from "@/server/db";
import { alertAuditLog, alerts } from "@/server/db/schema/alerts";
import { integrations } from "@/server/db/schema/integrations";
import {
	alertEscalations,
	notificationPolicies,
} from "@/server/db/schema/policies";
import { workerConnection } from "@/server/queue/connection";
import { createAlertAuditEntry } from "./audit";
import { computeIncidentKey } from "./fingerprint";
import {
	extractGrafanaSeverity,
	extractSignozSeverity,
	type InternalSeverity,
	normalizeSeverity,
} from "./normalize";
import { cancelAutoResolution, resolveAlert } from "./resolve";
import {
	alertJobDataSchema,
	type AlertJobData,
	type GenericWebhookPayload,
	type GrafanaWebhookPayload,
	type SignozWebhookPayload,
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
	// Parse and validate job data with discriminated union
	const jobData = alertJobDataSchema.parse(job.data);
	const { integrationId, source, payload, receivedAt } = jobData;

	// Load integration for severity mapping and dedup window
	const integration = await db.query.integrations.findFirst({
		where: eq(integrations.id, integrationId),
	});

	if (!integration) {
		throw new Error(`Integration not found: ${integrationId}`);
	}

	const dedupWindowHours = integration.dedupWindowHours ?? 24;
	const severityMapping = severityMappingSchema
		.nullable()
		.parse(integration.severityMapping);

	// TypeScript now narrows payload based on source discriminator
	if (source === "grafana") {
		// Grafana sends array of alerts - process each
		const results: ProcessedAlert[] = [];

		for (const alert of payload.alerts) {
			const result = await processGrafanaAlert(
				integrationId,
				integration.organizationId,
				alert,
				payload,
				severityMapping,
				dedupWindowHours,
				receivedAt,
			);
			results.push(result);
		}

		return results;
	} else if (source === "signoz") {
		// SigNoz sends array of alerts - process each
		const results: ProcessedAlert[] = [];

		for (const alert of payload.alerts) {
			const result = await processSignozAlert(
				integrationId,
				integration.organizationId,
				alert,
				payload,
				severityMapping,
				dedupWindowHours,
				receivedAt,
			);
			results.push(result);
		}

		return results;
	} else {
		// Generic webhook - single alert
		return processGenericAlert(
			integrationId,
			integration.organizationId,
			payload,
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
		alert.labels.alertname ?? alert.labels.__alert_rule_title__ ?? "unknown";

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

async function processSignozAlert(
	integrationId: string,
	organizationId: string,
	alert: SignozWebhookPayload["alerts"][0],
	envelope: SignozWebhookPayload,
	severityMapping: Record<string, string> | null,
	dedupWindowHours: number,
	receivedAt: string,
): Promise<ProcessedAlert> {
	// Extract alertname from labels (SigNoz convention)
	const alertname = alert.labels.alertname ?? "unknown";

	// Compute incident key from alertname + labels
	const incidentKey = await computeIncidentKey({
		alertname,
		labels: alert.labels,
	});

	// Extract and normalize severity
	const severity = extractSignozSeverity(alert.labels, severityMapping);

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
		source: "signoz",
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
	source: "grafana" | "generic" | "signoz";
	rawPayload: unknown;
	dedupWindowHours: number;
	receivedAt: string;
}

async function deduplicateAndInsert(data: AlertData): Promise<ProcessedAlert> {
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
				})
				.where(eq(alerts.id, existingAlert.id));

			await createAlertAuditEntry(tx, existingAlert.id, "alert_deduplicated", {
				occurrenceCount: newCount,
				receivedAt: data.receivedAt,
			});
		});

		// Handle external resolution signal (after transaction)
		// Call resolveAlert to properly stop escalation and cancel auto-resolve jobs
		if (data.state === "resolved" && existingAlert.state !== "resolved") {
			await resolveAlert(existingAlert.id, "external");
		}

		// Handle re-fire: new firing event for acknowledged alert
		if (data.state === "firing" && existingAlert.state === "acknowledged") {
			await handleAlertRefire(existingAlert.id, data.organizationId);
		}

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

	// Only route firing alerts (not resolved alerts)
	if (data.state === "firing") {
		await routeAlertToPolicy(alertId, data.organizationId);
	}

	return {
		id: alertId,
		incidentKey: data.incidentKey,
		deduplicated: false,
		occurrenceCount: 1,
	};
}

/**
 * Handle alert re-fire when a new firing event arrives for an acknowledged alert.
 * Behavior depends on policy's reAckBehavior:
 * - clear_on_fire: Clear acknowledgment, restart escalation
 * - keep_acknowledged: Keep acknowledged, just log the re-fire
 *
 * @param alertId - Alert that re-fired
 * @param organizationId - Organization ID
 */
async function handleAlertRefire(
	alertId: string,
	organizationId: string,
): Promise<void> {
	// Get escalation for this alert
	const escalation = await db.query.alertEscalations.findFirst({
		where: eq(alertEscalations.alertId, alertId),
	});

	if (!escalation) {
		// No escalation - default to keep_acknowledged
		await logAlertAudit(alertId, "alert_refired_no_escalation", {
			behavior: "keep_acknowledged",
		});
		return;
	}

	// Get policy for reAckBehavior
	const policy = escalation.policyId
		? await db.query.notificationPolicies.findFirst({
				where: eq(notificationPolicies.id, escalation.policyId),
			})
		: null;

	const reAckBehavior = policy?.reAckBehavior ?? "keep_acknowledged";

	if (reAckBehavior === "clear_on_fire") {
		// Get alert data for escalation restart
		const alert = await db.query.alerts.findFirst({
			where: eq(alerts.id, alertId),
		});

		if (!alert) {
			return;
		}

		// Clear acknowledgment and restart escalation
		await db.transaction(async (tx) => {
			// Reset alert state to firing
			await tx
				.update(alerts)
				.set({
					state: "firing",
					acknowledgedAt: null,
					acknowledgedBy: null,
				})
				.where(eq(alerts.id, alertId));

			// Reset escalation
			await tx
				.update(alertEscalations)
				.set({
					escalationStatus: "active",
					currentStepNumber: 0,
					acknowledgedAt: null,
					acknowledgedBy: null,
				})
				.where(eq(alertEscalations.id, escalation.id));

			// Log the re-fire
			await tx.insert(alertAuditLog).values({
				id: createId(),
				alertId,
				action: "alert_refired_cleared",
				actorId: null,
				metadata: JSON.stringify({
					reAckBehavior,
					previousAcknowledgedBy: escalation.acknowledgedBy,
				}),
			});
		});

		// Cancel auto-resolution job (AFTER transaction)
		await cancelAutoResolution(alertId);

		// Restart escalation if policy exists
		if (policy) {
			const matchedPolicy = await findMatchingPolicy(organizationId, {
				severity: alert.severity,
				source: alert.source,
				labels: alert.labels as Record<string, string>,
			});

			if (matchedPolicy && matchedPolicy.escalationSteps.length > 0) {
				await startEscalation(alertId, organizationId, matchedPolicy);
			}
		}
	} else {
		// keep_acknowledged - just log the re-fire
		await logAlertAudit(alertId, "alert_refired_kept", {
			reAckBehavior,
		});
	}
}

/**
 * Route a new alert to the appropriate notification policy and start escalation.
 */
async function routeAlertToPolicy(
	alertId: string,
	organizationId: string,
): Promise<void> {
	try {
		// Check if organization is in suppression
		const suppressed = await isAlertSuppressed(organizationId);

		if (suppressed) {
			// Create suppressed escalation record
			const escalationId = createId();
			await db.insert(alertEscalations).values({
				id: escalationId,
				alertId,
				policyId: null,
				currentStepNumber: 0,
				escalationStatus: "suppressed",
				startedAt: new Date(),
			});

			await logAlertAudit(alertId, "alert_suppressed", {
				reason: "active_suppression_window",
			});

			return;
		}

		// Load alert for matching
		const alert = await db.query.alerts.findFirst({
			where: eq(alerts.id, alertId),
		});

		if (!alert) {
			console.error(`Alert ${alertId} not found for routing`);
			return;
		}

		// Find matching policy
		const matchedPolicy = await findMatchingPolicy(organizationId, {
			severity: alert.severity,
			source: alert.source,
			labels: alert.labels,
		});

		if (!matchedPolicy) {
			// No policy matched (not even default) - log and continue
			console.warn(
				`No policy found for alert ${alertId} in org ${organizationId}`,
			);
			await logAlertAudit(alertId, "alert_unrouted", {
				reason: "no_matching_policy",
			});
			return;
		}

		// Check if policy has escalation steps
		if (matchedPolicy.escalationSteps.length === 0) {
			// Policy matched but no steps (e.g., "drop silently" default)
			await logAlertAudit(alertId, "alert_matched_policy", {
				policyId: matchedPolicy.policy.id,
				policyName: matchedPolicy.policy.name,
				action: "no_escalation_steps",
			});
			return;
		}

		// Start escalation
		await startEscalation(alertId, organizationId, matchedPolicy);

		await logAlertAudit(alertId, "escalation_started", {
			policyId: matchedPolicy.policy.id,
			policyName: matchedPolicy.policy.name,
			stepCount: matchedPolicy.escalationSteps.length,
		});
	} catch (error) {
		// Log error but don't fail the alert creation
		console.error(`Failed to route alert ${alertId}:`, error);
		await logAlertAudit(alertId, "routing_failed", {
			error: error instanceof Error ? error.message : String(error),
		});
	}
}

/**
 * Log an audit entry for an alert (standalone helper).
 */
async function logAlertAudit(
	alertId: string,
	action: string,
	metadata: Record<string, unknown>,
): Promise<void> {
	await db.insert(alertAuditLog).values({
		id: createId(),
		alertId,
		action,
		metadata: JSON.stringify(metadata),
	});
}

/**
 * Start the alert ingestion worker.
 * Call this from a separate worker process (not the Next.js API).
 */
export function startAlertWorker(): Worker<AlertJobData> {
	const worker = new Worker<AlertJobData>("alert-ingestion", processAlertJob, {
		connection: workerConnection,
		concurrency: 5, // Process 5 jobs in parallel
	});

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
