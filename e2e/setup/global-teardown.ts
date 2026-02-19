import { logger } from "../../src/lib/logger";
/**
 * Global teardown for E2E tests.
 *
 * Closes database connections and cleans up stale files.
 * The Next.js server is managed by Playwright's webServer config and stopped automatically.
 */

import fs from "node:fs";
import path from "node:path";
import { stopPolarMock } from "../mocks/polar-server";
import { stopWahaMock } from "../mocks/waha-server";
import { cleanupTestData } from "../utils/cleanup";
import { closeTestDb } from "../utils/db-helpers";

export default async function globalTeardown() {
	logger.info("\nCleaning up E2E test environment...\n");

	// Stop BullMQ workers
	try {
		const workerProcess = (globalThis as any).__WORKER_PROCESS__;
		if (workerProcess) {
			logger.info("Stopping BullMQ workers...");
			workerProcess.kill("SIGTERM");

			// Wait for graceful shutdown with 3-second timeout
			const shutdownTimeout = new Promise<void>((resolve) => {
				setTimeout(() => {
					if (!workerProcess.killed) {
						logger.warn("Workers did not stop gracefully, forcing SIGKILL");
						workerProcess.kill("SIGKILL");
					}
					resolve();
				}, 3000);
			});

			const processExit = new Promise<void>((resolve) => {
				workerProcess.on("exit", () => resolve());
			});

			await Promise.race([processExit, shutdownTimeout]);
			logger.info("✅ Workers stopped");
		}
	} catch (error) {
		logger.error("Error stopping workers:", error);
	}

	// Stop mock servers
	try {
		const polarMock = (globalThis as any).__POLAR_MOCK__;
		const wahaMock = (globalThis as any).__WAHA_MOCK__;
		if (polarMock) {
			await stopPolarMock(polarMock);
		}
		if (wahaMock) {
			await stopWahaMock(wahaMock);
		}
	} catch (error) {
		logger.error("Error stopping mock servers:", error);
	}

	// Clean up all test data from this run
	try {
		await cleanupTestData("%@e2e-test.local");
		await cleanupTestData("%@e2e-auth.local");
		logger.info("Test data cleaned up");
	} catch (error) {
		logger.error("Error cleaning up test data:", error);
	}

	// Close database connection pool
	try {
		await closeTestDb();
		logger.info("Database connections closed");
	} catch (error) {
		logger.error("Error closing database:", error);
	}

	// Clean up any leftover .server-info.json from old runs
	const infoPath = path.join(process.cwd(), "e2e/.server-info.json");
	if (fs.existsSync(infoPath)) {
		fs.unlinkSync(infoPath);
	}

	logger.info("Cleanup complete!\n");
}
