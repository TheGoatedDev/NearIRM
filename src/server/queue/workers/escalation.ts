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
	type EscalationJobData,
} from "@/lib/policies/escalation";

/**
 * Start the escalation worker.
 *
 * Processes delayed escalation jobs from the escalations queue.
 * Higher concurrency (10) than alert worker because escalation jobs
 * are lighter (fewer DB operations, mostly routing logic).
 *
 * Call this from a separate worker process (not the Next.js API).
 *
 * @returns Worker instance
 */
export function startEscalationWorker(): Worker<EscalationJobData> {
	const worker = new Worker<EscalationJobData>(
		"escalations",
		async (job: Job<EscalationJobData>) => {
			await executeEscalationStep(job.data);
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
