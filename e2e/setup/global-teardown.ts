/**
 * Global teardown for E2E tests.
 *
 * Closes database connections and cleans up stale files.
 * The Next.js server is managed by Playwright's webServer config and stopped automatically.
 */

import fs from "node:fs";
import path from "node:path";
import { closeTestDb } from "../utils/db-helpers";
import { stopPolarMock } from "../mocks/polar-server";
import { stopWahaMock } from "../mocks/waha-server";

export default async function globalTeardown() {
	console.log("\nCleaning up E2E test environment...\n");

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
