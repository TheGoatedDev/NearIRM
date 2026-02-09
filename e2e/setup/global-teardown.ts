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
	console.log("\nCleaning up E2E test environment...\n");

	// Stop BullMQ workers
	try {
		const workerProcess = (globalThis as any).__WORKER_PROCESS__;
		if (workerProcess) {
			console.log("Stopping BullMQ workers...");
			workerProcess.kill("SIGTERM");

			// Wait for graceful shutdown with 3-second timeout
			const shutdownTimeout = new Promise<void>((resolve) => {
				setTimeout(() => {
					if (!workerProcess.killed) {
						console.warn("Workers did not stop gracefully, forcing SIGKILL");
						workerProcess.kill("SIGKILL");
					}
					resolve();
				}, 3000);
			});

			const processExit = new Promise<void>((resolve) => {
				workerProcess.on("exit", () => resolve());
			});

			await Promise.race([processExit, shutdownTimeout]);
			console.log("✅ Workers stopped");
		}
	} catch (error) {
		console.error("Error stopping workers:", error);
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
		console.error("Error stopping mock servers:", error);
	}

	// Clean up all test data from this run
	try {
		await cleanupTestData("%@e2e-test.local");
		await cleanupTestData("%@e2e-auth.local");
		console.log("Test data cleaned up");
	} catch (error) {
		console.error("Error cleaning up test data:", error);
	}

	// Close database connection pool
	try {
		await closeTestDb();
		console.log("Database connections closed");
	} catch (error) {
		console.error("Error closing database:", error);
	}

	// Clean up any leftover .server-info.json from old runs
	const infoPath = path.join(process.cwd(), "e2e/.server-info.json");
	if (fs.existsSync(infoPath)) {
		fs.unlinkSync(infoPath);
	}

	console.log("Cleanup complete!\n");
}
