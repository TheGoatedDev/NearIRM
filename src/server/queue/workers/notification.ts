/**
 * Notification Worker
 *
 * Processes notification jobs from notificationQueue.
 * Sends via channel with retry on failure (BullMQ handles backoff).
 */

import { type Job, Worker } from "bullmq";
import { isChannelDisabled } from "@/lib/notifications";
import { notificationJobDataSchema } from "@/lib/schemas/jobs";
import { db } from "@/server/db";
import { sendNotification } from "@/server/notifications/send";
import { withJobSpan } from "@/server/otel/spans";
import { workerConnection } from "@/server/queue/connection";

async function processNotificationJob(job: Job): Promise<void> {
	return withJobSpan("worker.notification.process", job, async () => {
		const { alertId, userId, tier, channel, destination, escalationId } =
			notificationJobDataSchema.parse(job.data);

		// Skip globally disabled channels
		if (isChannelDisabled(channel)) {
			console.log(
				`Channel ${channel} is disabled by administrator, skipping notification for alert ${alertId}`,
			);
			return;
		}

		// Race condition defense: Check alert state
		const alert = await db.alert.findFirst({
			where: { id: alertId },
		});

		if (!alert || alert.state !== "firing") {
			console.log(
				`Alert ${alertId} state is ${alert?.state}, skipping notification`,
			);
			return;
		}

		// Check escalation state if provided
		if (escalationId) {
			const escalation = await db.alertEscalation.findFirst({
				where: { id: escalationId },
			});

			if (escalation && escalation.escalationStatus !== "active") {
				console.log(
					`Escalation for alert ${alertId} is ${escalation.escalationStatus}, skipping`,
				);
				return;
			}
		}

		// Send notification (throws on failure for BullMQ retry)
		const result = await sendNotification({
			alertId,
			userId,
			channel,
			destination,
			tier,
			escalationId,
			attemptNumber: job.attemptsMade + 1,
		});

		if (!result.success) {
			throw new Error(result.error ?? "Notification failed");
		}
	});
}

export function startNotificationWorker(): Worker {
	const worker = new Worker("notifications", processNotificationJob, {
		connection: workerConnection,
		concurrency: 10,
	});

	worker.on("completed", (job) => {
		console.log(`Notification job ${job.id} completed`);
	});

	worker.on("failed", (job, err) => {
		console.error(`Notification job ${job?.id} failed:`, err.message);
	});

	worker.on("error", (err) => {
		console.error("Notification worker error:", err);
	});

	console.log("Notification worker started");
	return worker;
}
