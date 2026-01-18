/**
 * Database helpers for E2E tests.
 *
 * Provides a direct connection to the test database for:
 * - Querying verification tokens (bypassing email)
 * - Creating test data directly
 * - Cleaning up after tests
 */

import fs from "node:fs";
import path from "node:path";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import * as betterAuthSchema from "../../src/server/db/schema/better-auth";

// Shared connection pool for test database
let pool: Pool | null = null;

/**
 * Get the DATABASE_URL from environment or test config files.
 * Test workers don't inherit env vars from global setup, so we need to
 * read from the files created during setup.
 */
function getDatabaseUrl(): string {
	// First, check environment variable
	if (process.env.DATABASE_URL) {
		return process.env.DATABASE_URL;
	}

	// Try reading from .container-info.json (created by global setup)
	const containerInfoPath = path.join(process.cwd(), "e2e/.container-info.json");
	if (fs.existsSync(containerInfoPath)) {
		try {
			const info = JSON.parse(fs.readFileSync(containerInfoPath, "utf-8"));
			if (info.databaseUrl) {
				return info.databaseUrl;
			}
		} catch {
			// Fall through to next option
		}
	}

	// Try reading from .env.test
	const envTestPath = path.join(process.cwd(), ".env.test");
	if (fs.existsSync(envTestPath)) {
		const content = fs.readFileSync(envTestPath, "utf-8");
		const match = content.match(/DATABASE_URL="?([^"\n]+)"?/);
		if (match?.[1]) {
			return match[1];
		}
	}

	throw new Error(
		"DATABASE_URL not found - ensure global setup has run (check .env.test or e2e/.container-info.json)"
	);
}

/**
 * Get or create a database connection pool for tests.
 * Reads DATABASE_URL from environment or test config files.
 */
export async function getTestDb() {
	if (!pool) {
		const databaseUrl = getDatabaseUrl();

		pool = createPool({
			uri: databaseUrl,
			waitForConnections: true,
			connectionLimit: 5,
		});
	}

	return drizzle(pool, {
		schema: betterAuthSchema,
		mode: "default",
	});
}

/**
 * Close the database connection pool.
 * Call this in global teardown.
 */
export async function closeTestDb() {
	if (pool) {
		await pool.end();
		pool = null;
	}
}

/**
 * Execute raw SQL query against test database.
 * Useful for complex queries not easily expressed with Drizzle.
 */
export async function executeRawQuery<T>(
	sql: string,
	params?: unknown[],
): Promise<T[]> {
	// Ensure pool is initialized
	await getTestDb();
	if (!pool) throw new Error("Database pool not initialized");
	const [rows] = await pool.execute(sql, params);
	return rows as T[];
}
