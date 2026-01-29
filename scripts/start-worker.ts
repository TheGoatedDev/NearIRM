/**
 * Worker Startup Script
 *
 * Runs BullMQ workers for alert ingestion and escalation processing.
 * Run separately from the Next.js server:
 *
 *   pnpm worker:start
 *
 * Or with tsx for development:
 *
 *   pnpm tsx scripts/start-worker.ts
 */

import "dotenv/config";
import { startAlertWorker } from "../src/server/alerts/worker";
import { startEscalationWorker } from "../src/server/queue/workers/escalation";
import { startResolutionWorker } from "../src/server/queue/workers/resolution";
import { startNotificationWorker } from "../src/server/queue/workers/notification";

console.log("Starting workers...");
console.log(
	"Redis:",
	process.env.REDIS_HOST ?? "localhost",
	":",
	process.env.REDIS_PORT ?? "6379",
);

// Start alert ingestion worker
const alertWorker = startAlertWorker();

// Start escalation timeout worker
const escalationWorker = startEscalationWorker();

// Start resolution worker
const resolutionWorker = startResolutionWorker();

// Start notification worker
const notificationWorker = startNotificationWorker();

// Graceful shutdown
const shutdown = async () => {
	console.log("Shutting down workers...");
	await Promise.all([
		alertWorker.close(),
		escalationWorker.close(),
		resolutionWorker.close(),
		notificationWorker.close(),
	]);
	process.exit(0);
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

console.log("Workers started. Press Ctrl+C to stop.");
