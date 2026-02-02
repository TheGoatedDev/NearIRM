/**
 * Resolution Worker
 *
 * Processes auto-resolve jobs scheduled after alert acknowledgment.
 * Checks alert state before resolving (race condition defense).
 */

import { type Job, Worker } from "bullmq";
import { eq } from "drizzle-orm";
import { resolveAlert } from "@/server/alerts/resolve";
import { db } from "@/server/db";
import { alerts } from "@/server/db/schema/alerts";
import { workerConnection } from "@/server/queue/connection";

interface ResolutionJobData {
	alertId: string;
	organizationId: string;
}

/**
 * Process auto-resolution job.
 *
 * Race condition defense: Check alert state before resolving.
 * If already resolved, return early (idempotent).
 */
async function processResolutionJob(
	job: Job<ResolutionJobData>,
): Promise<void> {
	const { alertId } = job.data;

	// Check alert state first (race condition defense)
	const alert = await db.query.alerts.findFirst({
		where: eq(alerts.id, alertId),
	});

	if (!alert) {
		console.log(`Alert ${alertId} not found for auto-resolution`);
		return;
	}

	if (alert.state === "resolved") {
		console.log(`Alert ${alertId} already resolved, skipping auto-resolution`);
		return;
	}

	// Only auto-resolve acknowledged alerts
	if (alert.state !== "acknowledged") {
		console.log(
			`Alert ${alertId} not acknowledged (state=${alert.state}), skipping auto-resolution`,
		);
		return;
	}

	// Resolve the alert
	const result = await resolveAlert(alertId, "auto");

	if (result.success) {
		console.log(`Alert ${alertId} auto-resolved successfully`);
	} else if (result.alreadyResolved) {
		console.log(`Alert ${alertId} was already resolved`);
	} else {
		console.error(`Failed to auto-resolve alert ${alertId}: ${result.error}`);
	}
}

/**
 * Start the resolution worker.
 * Call this from the worker process alongside alert and escalation workers.
 */
export function startResolutionWorker(): Worker<ResolutionJobData> {
	const worker = new Worker<ResolutionJobData>(
		"resolutions",
		processResolutionJob,
		{
			connection: workerConnection,
			concurrency: 5, // Process 5 jobs in parallel
		},
	);

	worker.on("completed", (job) => {
		console.log(
			`Resolution job ${job.id} completed for alert ${job.data.alertId}`,
		);
	});

	worker.on("failed", (job, err) => {
		console.error(`Resolution job ${job?.id} failed:`, err.message);
	});

	worker.on("error", (err) => {
		console.error("Resolution worker error:", err);
	});

	console.log("Resolution worker started");
	return worker;
}
