/**
 * Escalation Worker
 *
 * BullMQ worker that processes escalation timeout jobs.
 * Executes when step timeout expires and alert hasn't been acknowledged.
 */

import { Worker, type Job } from "bullmq";
import { workerConnection } from "@/server/queue/connection";
import {
	executeEscalationStep,
	executeReEscalation,
	type EscalationJobData,
	type ReEscalationJobData,
} from "@/lib/policies/escalation";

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
export function startEscalationWorker(): Worker<
	EscalationJobData | ReEscalationJobData
> {
	const worker = new Worker<EscalationJobData | ReEscalationJobData>(
		"escalations",
		async (
			job: Job<EscalationJobData | ReEscalationJobData>,
		): Promise<void> => {
			if (job.name === "re-escalation-check") {
				await executeReEscalation(job.data as ReEscalationJobData);
			} else {
				// Default to escalation-timeout
				await executeEscalationStep(job.data as EscalationJobData);
			}
		},
		{
			connection: workerConnection,
			concurrency: 10, // Process 10 escalation jobs in parallel
		},
	);

	worker.on("completed", (job) => {
		console.log(
			`Escalation job ${job.id} completed for alert ${job.data.alertId}`,
		);
	});

	worker.on("failed", (job, err) => {
		console.error(`Escalation job ${job?.id} failed:`, err.message);
	});

	worker.on("error", (err) => {
		console.error("Escalation worker error:", err);
	});

	console.log("Escalation worker started");
	return worker;
}
