import Redis from "ioredis";
import { env } from "@/env.js";
import { logger } from "@/lib/logger";

/**
 * Redis connection for Queue instances (producers).
 * Fast-fail configuration for queue operations.
 */
export const redisConnection = new Redis({
	host: env.REDIS_HOST,
	port: env.REDIS_PORT,
	password: env.REDIS_PASSWORD,
	maxRetriesPerRequest: 20, // Fast-fail for queue operations
	enableReadyCheck: true,
	enableOfflineQueue: false, // Queues should fail quickly if Redis unavailable
});

/**
 * Redis connection for Worker instances (consumers).
 * Persistent configuration that tolerates temporary disconnections.
 */
export const workerConnection = new Redis({
	host: env.REDIS_HOST,
	port: env.REDIS_PORT,
	password: env.REDIS_PASSWORD,
	maxRetriesPerRequest: null, // Workers wait indefinitely for Redis
	enableReadyCheck: true,
	enableOfflineQueue: true, // Workers tolerate disconnection
});

// Error handlers to prevent crashes when Redis is unavailable
redisConnection.on("error", (err) => {
	// Log errors but don't crash the process
	logger.error("Redis connection error (queue):", err.message);
});

workerConnection.on("error", (err) => {
	// Log errors but don't crash the process
	logger.error("Redis connection error (worker):", err.message);
});

/**
 * Check Redis health using PING command.
 *
 * @returns Promise that resolves to true if Redis responds with PONG
 */
export async function checkRedisHealth(): Promise<boolean> {
	try {
		const result = await redisConnection.ping();
		return result === "PONG";
	} catch {
		return false;
	}
}
