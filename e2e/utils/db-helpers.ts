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
import { createPool, type Pool } from "mysql2/promise";

// Shared connection for test database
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
 */
export async function executeRawQuery<T>(
	sql: string,
	params?: unknown[],
): Promise<T[]> {
	if (!pool) {
		const databaseUrl = getDatabaseUrl();
		pool = createPool({
			uri: databaseUrl,
			waitForConnections: true,
			connectionLimit: 5,
		});
	}
	const [rows] = await pool.execute(sql, params);
	return rows as T[];
}
