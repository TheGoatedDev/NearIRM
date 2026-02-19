import { Queue } from "bullmq";
import { logger } from "@/lib/logger";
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

/**
 * Queue for processing incoming webhook alerts.
 * Uses faster retry (1s base) since alert processing is time-sensitive.
 */
export const alertIngestionQueue = new Queue("alert-ingestion", {
	connection: redisConnection,
	defaultJobOptions: {
		attempts: 3,
		backoff: {
			type: "exponential",
			delay: 1000, // 1s, 2s, 4s - faster retry for alert processing
		},
		removeOnComplete: {
			age: 3600, // Keep completed jobs for 1 hour
			count: 1000, // Keep max 1000 completed jobs
		},
		removeOnFail: false, // Keep failed jobs for debugging
	},
});

// Error event listeners to prevent crashes
notificationQueue.on("error", (err) => {
	logger.error("Notification queue error:", err);
});

escalationQueue.on("error", (err) => {
	logger.error("Escalation queue error:", err);
});

alertIngestionQueue.on("error", (err) => {
	logger.error("Alert ingestion queue error:", err);
});

/**
 * Queue for auto-resolution jobs.
 * Handles automatic alert resolution after acknowledgment timeout.
 */
export const resolutionQueue = new Queue("resolutions", {
	connection: redisConnection,
	defaultJobOptions: {
		attempts: 3,
		backoff: {
			type: "exponential",
			delay: 1000, // 1s, 2s, 4s
		},
		removeOnComplete: {
			age: 3600, // Keep completed jobs for 1 hour
			count: 100, // Keep max 100 completed jobs
		},
		removeOnFail: false, // Keep failed jobs for debugging
	},
});

resolutionQueue.on("error", (err) => {
	logger.error("Resolution queue error:", err);
});
