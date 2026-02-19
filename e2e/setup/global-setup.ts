import { logger } from "../../src/lib/logger";
/**
 * Global setup for E2E tests.
 *
 * Reads DATABASE_URL from environment, sets all required env vars for the test process,
 * and runs migrations. The Next.js server is managed by Playwright's webServer config.
 *
 * For local dev: Use existing MySQL with DATABASE_URL in .env or .env.test
 * For CI: GitHub Actions service container provides MySQL
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createPolarMockServer, startPolarMock } from "../mocks/polar-server";
import { createWahaMockServer, startWahaMock } from "../mocks/waha-server";
import { cleanupTestData } from "../utils/cleanup";

/**
 * Load DATABASE_URL from environment or config files.
 * Priority: process.env → .env.test → .env
 */
function loadDatabaseUrl(): string {
	// First, check environment variable (set by CI or explicitly)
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
 * Get the test environment variables needed for the app to run.
 * These are applied to process.env and inherited by Playwright's webServer command.
 */
function getTestEnv(databaseUrl: string): NodeJS.ProcessEnv {
	return {
		...process.env,
		DATABASE_URL: databaseUrl,
		NODE_ENV: "test",
		BETTER_AUTH_SECRET: "e2e-test-secret-at-least-32-chars-long",
		API_KEY_SECRET: "e2e-test-secret-at-least-32-chars-long",
		BETTER_AUTH_URL: "http://localhost:3000",
		SMTP_HOST: "localhost",
		SMTP_PORT: "1025",
		SMTP_USER: "test",
		SMTP_PASS: "test",
		SMTP_FROM: "test@e2e-test.local",
		SMTP_SECURE: "false",
		// Web push keys (placeholder values for testing)
		WEB_PUSH_PUBLIC_KEY:
			"BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U",
		WEB_PUSH_PRIVATE_KEY: "UUxI4O8-FbRouAf7-1Qq3sbBFJ1fALv4U6CzTU5TXwY",
		WEB_PUSH_SUBJECT: "mailto:test@e2e-test.local",
		NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY:
			"BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U",
		POLAR_ACCESS_TOKEN: "pat_test_placeholder",
		POLAR_WEBHOOK_SECRET: "whsec_test_secret_for_e2e_webhooks_validation",
		POLAR_PRODUCT_ID_MONTHLY: "prod_test_monthly_placeholder",
		POLAR_PRODUCT_ID_YEARLY: "prod_test_yearly_placeholder",
		REDIS_HOST: "localhost",
		REDIS_PORT: "6379",
		BYPASS_SUBSCRIPTION_CHECK: "true",
		NEXT_PUBLIC_APP_URL: "http://localhost:3000",
		WAHA_API_URL: "http://localhost:3002",
		WAHA_API_KEY: "test-waha-api-key",
		POLAR_SERVER_URL: "http://localhost:3001",
	};
}

export default async function globalSetup() {
	logger.info("\n🚀 Starting E2E test environment...\n");

	try {
		// Load DATABASE_URL from environment or config files
		const databaseUrl = loadDatabaseUrl();
		logger.info("✅ Found DATABASE_URL");

		// Get the full test environment and apply it to process.env
		// This ensures Playwright's webServer command inherits all required env vars
		const testEnv = getTestEnv(databaseUrl);
		Object.assign(process.env, testEnv);
		logger.info("✅ Applied test environment variables");

		// Run Prisma migrations on the test database using pnpm
		// Note: Prisma commands load Next.js env validation, so we need all env vars set
		logger.info("📊 Running Prisma migrations...");
		execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
			env: testEnv,
			stdio: "inherit",
		});
		logger.info("✅ Prisma migrations complete");

		// Clean up stale auth state files from previous runs
		// These files cache worker sessions that may be expired or for deleted users
		const authDirs = [
			path.join(process.cwd(), "e2e/test-results/.auth"),
			path.join(process.cwd(), "e2e/.auth"),
		];
		for (const dir of authDirs) {
			if (fs.existsSync(dir)) {
				const files = fs.readdirSync(dir);
				for (const file of files) {
					if (file.startsWith("worker-") && file.endsWith(".json")) {
						fs.unlinkSync(path.join(dir, file));
					}
				}
			}
		}
		logger.info("✅ Cleaned stale auth state files");

		// Clean up stale test data from previous runs
		// This prevents FK violations from leftover data
		try {
			// Clean up test-created data (signup, magic-link, etc.)
			await cleanupTestData("@e2e-test.local");
			// Clean up worker auth users and their org/team data
			await cleanupTestData("@e2e-auth.local");
			logger.info("✅ Cleaned stale test data from database");
		} catch (error) {
			logger.warn(
				"⚠️  Stale test data cleanup failed (may be first run):",
				error,
			);
		}

		// Start mock servers for external services
		logger.info("🔧 Starting mock servers...");
		const polarMock = createPolarMockServer(3001);
		const wahaMock = createWahaMockServer(3002);
		await Promise.all([startPolarMock(polarMock), startWahaMock(wahaMock)]);

		// Store mock instances on globalThis for teardown access
		(globalThis as any).__POLAR_MOCK__ = polarMock;
		(globalThis as any).__WAHA_MOCK__ = wahaMock;

		// Start BullMQ workers for alert processing
		logger.info("🔧 Starting BullMQ workers...");
		const { spawn } = await import("node:child_process");
		const workerProcess = spawn("npx", ["tsx", "scripts/start-worker.ts"], {
			env: testEnv,
			stdio: "pipe",
		});

		// Pipe worker output to console with prefix for debugging
		workerProcess.stdout?.on("data", (data) => {
			logger.info(`[WORKER] ${data.toString().trim()}`);
		});
		workerProcess.stderr?.on("data", (data) => {
			logger.error(`[WORKER] ${data.toString().trim()}`);
		});

		// Store worker process on globalThis for teardown access
		(globalThis as any).__WORKER_PROCESS__ = workerProcess;

		// Brief delay to let workers connect to Redis before tests begin
		await new Promise((resolve) => setTimeout(resolve, 2000));
		logger.info(`✅ Workers started (PID: ${workerProcess.pid})`);

		logger.info(
			"\n✨ E2E environment ready! Playwright will now start the web server.\n",
		);
	} catch (error) {
		logger.error("❌ Failed to start E2E environment:", error);
		throw error;
	}
}
