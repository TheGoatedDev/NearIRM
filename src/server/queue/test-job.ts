/**
 * Queue test script - verifies Redis connection and BullMQ job processing.
 * Run with: npx tsx src/server/queue/test-job.ts
 */
import { type Job, Worker } from "bullmq";
import { logger } from "@/lib/logger";
import {
	checkRedisHealth,
	redisConnection,
	workerConnection,
} from "./connection";
import { notificationQueue } from "./queues";

async function runTest() {
	logger.info("Testing queue infrastructure...\n");

	// Test 1: Redis health
	logger.info("1. Testing Redis connection...");

	// Wait for connection to be ready (enableOfflineQueue is false)
	await new Promise<void>((resolve, reject) => {
		if (redisConnection.status === "ready") {
			resolve();
			return;
		}
		redisConnection.once("ready", resolve);
		redisConnection.once("error", reject);
		setTimeout(() => reject(new Error("Connection timeout after 5s")), 5000);
	});

	const isHealthy = await checkRedisHealth();
	if (!isHealthy) {
		logger.error("Redis health check failed");
		process.exit(1);
	}
	logger.info("Redis is healthy\n");

	// Test 2: Enqueue a job
	logger.info("2. Enqueueing test job...");
	const testData = { test: true, timestamp: Date.now() };
	const job = await notificationQueue.add("test-job", testData);
	logger.info(`Job enqueued with ID: ${job.id}\n`);

	// Test 3: Process the job with a temporary worker
	logger.info("3. Processing job with test worker...");

	const processedPromise = new Promise<void>((resolve, reject) => {
		const timeout = setTimeout(() => {
			reject(new Error("Job processing timed out after 10 seconds"));
		}, 10000);

		const testWorker = new Worker(
			"notifications",
			async (job: Job) => {
				logger.info(`   Processing job ${job.id}:`, job.data);
				return { processed: true };
			},
			{ connection: workerConnection },
		);

		testWorker.on("completed", async (job) => {
			clearTimeout(timeout);
			logger.info(`Job ${job.id} completed successfully\n`);
			await testWorker.close();
			resolve();
		});

		testWorker.on("failed", async (job, err) => {
			clearTimeout(timeout);
			logger.error(`Job ${job?.id} failed:`, err);
			await testWorker.close();
			reject(err);
		});

		testWorker.on("error", (err) => {
			logger.error("Worker error:", err);
		});
	});

	await processedPromise;

	// Cleanup
	logger.info("4. Cleaning up...");
	await redisConnection.quit();
	await workerConnection.quit();
	logger.info("Connections closed\n");

	logger.info("All queue tests passed!");
	process.exit(0);
}

runTest().catch((err) => {
	logger.error("Test failed:", err);
	process.exit(1);
});
