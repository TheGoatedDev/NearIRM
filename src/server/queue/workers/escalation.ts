import { logger } from "@/lib/logger";
/**
 * Escalation Worker
 *
 * BullMQ worker that processes escalation timeout jobs.
 * Executes when step timeout expires and alert hasn't been acknowledged.
 */

import { type Job, Worker } from "bullmq";
import {
	executeEscalationStep,
	executeReEscalation,
} from "@/lib/policies/escalation";
import {
	escalationJobDataSchema,
	reEscalationJobDataSchema,
} from "@/lib/schemas/jobs";
import { withJobSpan } from "@/server/otel/spans";
import { workerConnection } from "@/server/queue/connection";

/**
 * Start the escalation worker.
 *
 * Processes delayed escalation jobs from the escalations queue.
 * Higher concurrency (10) than alert worker because escalation jobs
 * are lighter (fewer DB operations, mostly routing logic).
 *
 * Handles two job types:
 * - escalation-timeout: Normal escalation step execution
 * - re-escalation-check: Re-notification after acknowledgment timeout
 *
 * Call this from a separate worker process (not the Next.js API).
 *
 * @returns Worker instance
 */
export function startEscalationWorker(): Worker {
	const worker = new Worker(
		"escalations",
		async (job: Job): Promise<void> =>
			withJobSpan("worker.escalation.process", job, async () => {
				if (job.name === "re-escalation-check") {
					const data = reEscalationJobDataSchema.parse(job.data);
					await executeReEscalation(data);
				} else {
					// Default to escalation-timeout
					const data = escalationJobDataSchema.parse(job.data);
					await executeEscalationStep(data);
				}
			}),
		{
			connection: workerConnection,
			concurrency: 10, // Process 10 escalation jobs in parallel
		},
	);

	worker.on("completed", (job) => {
		logger.info(
			`Escalation job ${job.id} completed for alert ${job.data.alertId}`,
		);
	});

	worker.on("failed", (job, err) => {
		logger.error(`Escalation job ${job?.id} failed:`, err.message);
	});

	worker.on("error", (err) => {
		logger.error("Escalation worker error:", err);
	});

	logger.info("Escalation worker started");
	return worker;
}
