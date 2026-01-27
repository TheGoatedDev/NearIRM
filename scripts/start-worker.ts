/**
 * Alert Worker Startup Script
 *
 * Runs the BullMQ worker that processes alerts from the ingestion queue.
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

console.log("Starting alert ingestion worker...");
console.log(
	"Redis:",
	process.env.REDIS_HOST ?? "localhost",
	":",
	process.env.REDIS_PORT ?? "6379",
);

const worker = startAlertWorker();

// Graceful shutdown
process.on("SIGTERM", async () => {
	console.log("Received SIGTERM, shutting down worker...");
	await worker.close();
	process.exit(0);
});

process.on("SIGINT", async () => {
	console.log("Received SIGINT, shutting down worker...");
	await worker.close();
	process.exit(0);
});

console.log("Worker is running. Press Ctrl+C to stop.");
