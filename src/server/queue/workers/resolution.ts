import { logger } from "@/lib/logger";
/**
 * Resolution Worker
 *
 * Processes auto-resolve jobs scheduled after alert acknowledgment.
 * Checks alert state before resolving (race condition defense).
 */

import { type Job, Worker } from "bullmq";
import { resolutionJobDataSchema } from "@/lib/schemas/jobs";
import { resolveAlert } from "@/server/alerts/resolve";
import { db } from "@/server/db";
import { withJobSpan } from "@/server/otel/spans";
import { workerConnection } from "@/server/queue/connection";

/**
 * Process auto-resolution job.
 *
 * Race condition defense: Check alert state before resolving.
 * If already resolved, return early (idempotent).
 */
async function processResolutionJob(job: Job): Promise<void> {
	return withJobSpan("worker.resolution.process", job, async () => {
		const { alertId } = resolutionJobDataSchema.parse(job.data);

		// Check alert state first (race condition defense)
		const alert = await db.alert.findFirst({
			where: { id: alertId },
		});

		if (!alert) {
			logger.info(`Alert ${alertId} not found for auto-resolution`);
			return;
		}

		if (alert.state === "resolved") {
			logger.info(
				`Alert ${alertId} already resolved, skipping auto-resolution`,
			);
			return;
		}

		// Only auto-resolve acknowledged alerts
		if (alert.state !== "acknowledged") {
			logger.info(
				`Alert ${alertId} not acknowledged (state=${alert.state}), skipping auto-resolution`,
			);
			return;
		}

		// Resolve the alert
		const result = await resolveAlert(alertId, "auto");

		if (result.success) {
			logger.info(`Alert ${alertId} auto-resolved successfully`);
		} else if (result.alreadyResolved) {
			logger.info(`Alert ${alertId} was already resolved`);
		} else {
			logger.error(`Failed to auto-resolve alert ${alertId}: ${result.error}`);
		}
	});
}

/**
 * Start the resolution worker.
 * Call this from the worker process alongside alert and escalation workers.
 */
export function startResolutionWorker(): Worker {
	const worker = new Worker("resolutions", processResolutionJob, {
		connection: workerConnection,
		concurrency: 5, // Process 5 jobs in parallel
	});

	worker.on("completed", (job) => {
		logger.info(
			`Resolution job ${job.id} completed for alert ${job.data.alertId}`,
		);
	});

	worker.on("failed", (job, err) => {
		logger.error(`Resolution job ${job?.id} failed:`, err.message);
	});

	worker.on("error", (err) => {
		logger.error("Resolution worker error:", err);
	});

	logger.info("Resolution worker started");
	return worker;
}
