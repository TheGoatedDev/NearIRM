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
import { logger } from "../src/server/logging/logger";
import {
	registerWorkerOtel,
	shutdownWorkerOtel,
} from "../src/server/otel/worker";

logger.info("Starting workers", {
	redisHost: process.env.REDIS_HOST ?? "localhost",
	redisPort: process.env.REDIS_PORT ?? "6379",
});

async function startWorkers() {
	await registerWorkerOtel();

	const [
		{ startAlertWorker },
		{ startEscalationWorker },
		{ startNotificationWorker },
		{ startResolutionWorker },
	] = await Promise.all([
		import("../src/server/alerts/worker"),
		import("../src/server/queue/workers/escalation"),
		import("../src/server/queue/workers/notification"),
		import("../src/server/queue/workers/resolution"),
	]);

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
		logger.info("Shutting down workers");
		await Promise.all([
			alertWorker.close(),
			escalationWorker.close(),
			resolutionWorker.close(),
			notificationWorker.close(),
		]);
		await shutdownWorkerOtel();
		process.exit(0);
	};

	process.on("SIGTERM", shutdown);
	process.on("SIGINT", shutdown);

	logger.info("Workers started");
}

startWorkers().catch((error) => {
	logger.error("Failed to start workers", {
		error: error instanceof Error ? error.message : String(error),
	});
	shutdownWorkerOtel()
		.catch(() => undefined)
		.finally(() => process.exit(1));
});
