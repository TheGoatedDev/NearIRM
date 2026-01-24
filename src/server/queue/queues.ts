import { Queue } from "bullmq";
import { redisConnection } from "./connection";

/**
 * Queue for sending notifications to users.
 * Handles email, push, Slack, and webhook notifications.
 */
export const notificationQueue = new Queue("notifications", {
	connection: redisConnection,
	defaultJobOptions: {
		attempts: 5,
		backoff: {
			type: "exponential",
			delay: 2000, // 2s, 4s, 8s, 16s, 32s
		},
		removeOnComplete: {
			age: 3600, // Keep completed jobs for 1 hour
			count: 100, // Keep max 100 completed jobs
		},
		removeOnFail: false, // Keep failed jobs for debugging
	},
});

/**
 * Queue for escalation timeout jobs.
 * Handles alert escalation when acknowledgment timeouts are exceeded.
 */
export const escalationQueue = new Queue("escalations", {
	connection: redisConnection,
	defaultJobOptions: {
		attempts: 5,
		backoff: {
			type: "exponential",
			delay: 2000, // 2s, 4s, 8s, 16s, 32s
		},
		removeOnComplete: {
			age: 3600, // Keep completed jobs for 1 hour
			count: 100, // Keep max 100 completed jobs
		},
		removeOnFail: false, // Keep failed jobs for debugging
	},
});

// Error event listeners to prevent crashes
notificationQueue.on("error", (err) => {
	console.error("Notification queue error:", err);
});

escalationQueue.on("error", (err) => {
	console.error("Escalation queue error:", err);
});
