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
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import * as alertsSchema from "../../src/server/db/schema/alerts";
import * as betterAuthSchema from "../../src/server/db/schema/better-auth";
import * as integrationsSchema from "../../src/server/db/schema/integrations";
import * as notificationsSchema from "../../src/server/db/schema/notifications";
import * as policiesSchema from "../../src/server/db/schema/policies";
import * as preferencesSchema from "../../src/server/db/schema/preferences";
import * as schedulesSchema from "../../src/server/db/schema/schedules";
import * as teamsSchema from "../../src/server/db/schema/teams";
import * as tokensSchema from "../../src/server/db/schema/tokens";

// Shared connection pool for test database
let pool: Pool | null = null;
let testPrisma: PrismaClient | null = null;

/**
 * Get the DATABASE_URL from environment or config files.
 * Priority: process.env → .env.test → .env
 */
function getDatabaseUrl(): string {
	// First, check environment variable
	if (process.env.DATABASE_URL) {
		return process.env.DATABASE_URL;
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

	// Try reading from .env
	const envPath = path.join(process.cwd(), ".env");
	if (fs.existsSync(envPath)) {
		const content = fs.readFileSync(envPath, "utf-8");
		const match = content.match(/DATABASE_URL="?([^"\n]+)"?/);
		if (match?.[1]) {
			return match[1];
		}
	}

	throw new Error(
		"DATABASE_URL not found. Please set it in environment, .env.test, or .env file.",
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
		schema: {
			...betterAuthSchema,
			...alertsSchema,
			...teamsSchema,
			...policiesSchema,
			...schedulesSchema,
			...integrationsSchema,
			...notificationsSchema,
			...preferencesSchema,
			...tokensSchema,
		},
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
 * Get or create a Prisma client for tests.
 * Reads DATABASE_URL from environment or test config files.
 */
export async function getTestPrisma(): Promise<PrismaClient> {
	if (!testPrisma) {
		const dbUrl = new URL(getDatabaseUrl());
		const adapter = new PrismaMariaDb({
			host: dbUrl.hostname,
			port: Number(dbUrl.port) || 3306,
			user: decodeURIComponent(dbUrl.username),
			password: decodeURIComponent(dbUrl.password),
			database: dbUrl.pathname.replace("/", ""),
			connectionLimit: 5,
		});
		testPrisma = new PrismaClient({
			adapter,
			log: process.env.DEBUG ? ["query", "error", "warn"] : ["error"],
		});
	}
	return testPrisma;
}

/**
 * Close the Prisma client connection.
 * Call this in global teardown.
 */
export async function disconnectTestPrisma(): Promise<void> {
	if (testPrisma) {
		await testPrisma.$disconnect();
		testPrisma = null;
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
