import { startMySqlContainer, getDatabaseUrl } from "../utils/container";
import { startDevServer } from "../utils/server";
import { createPool } from "mysql2/promise";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "../..");
const execAsync = promisify(exec);

/**
 * Global setup runs before all tests.
 *
 * Order of operations is critical:
 * 1. Start MySQL Testcontainer (creates database)
 * 2. Start Next.js dev server with Testcontainer's DATABASE_URL
 * 3. Run drizzle-kit push (creates tables)
 * 4. Create test user and session in database
 * 5. Save auth state for tests
 */
async function globalSetup() {
	console.log("\n🚀 Running global setup...\n");

	// Step 1: Start MySQL container
	await startMySqlContainer();
	const databaseUrl = getDatabaseUrl();
	console.log(`📍 Database URL: ${databaseUrl}`);

	// Store database URL in process.env for subsequent operations
	process.env.DATABASE_URL = databaseUrl;

	// Step 2: Write DATABASE_URL to .env.local so Next.js uses the Testcontainer URL
	// .env.local has highest precedence and is always loaded by Next.js
	const envLocalPath = path.join(projectRoot, ".env.local");
	fs.writeFileSync(envLocalPath, `DATABASE_URL="${databaseUrl}"\n`);
	console.log(`📝 Wrote DATABASE_URL to ${envLocalPath}`);

	// Step 3: Start dev server with the correct DATABASE_URL
	// This ensures the app connects to the same database where test data exists
	const testEnv = getTestEnvironment(databaseUrl);
	await startDevServer({
		env: testEnv,
		port: 3000,
		timeout: 120000, // 2 minutes for cold start
	});

	// Step 4: Run database migrations
	console.log("📦 Running database schema push...");
	const pool = createPool({ uri: databaseUrl });

	try {
		await execAsync(
			`DATABASE_URL="${databaseUrl}" npx drizzle-kit push --config=drizzle.config.ts`,
		);
		console.log("✅ Schema pushed to database");
	} catch (error) {
		console.error("❌ Schema push failed:", error);
		throw error;
	} finally {
		await pool.end();
	}

	// Step 5: Create .auth directory if it doesn't exist
	const authDir = path.resolve(__dirname, "../.auth");
	if (!fs.existsSync(authDir)) {
		fs.mkdirSync(authDir, { recursive: true });
	}

	// Step 6: Set up authentication state
	const setupAuth = (await import("../fixtures/auth.setup")).default;
	await setupAuth({
		projects: [
			{
				use: {
					baseURL: "http://localhost:3000",
				},
			},
		],
	} as any);

	console.log("\n✅ Global setup complete\n");
}

/**
 * Build environment variables for the test server.
 * Uses test-safe placeholder values for services we don't exercise in E2E tests.
 */
function getTestEnvironment(databaseUrl: string): Record<string, string> {
	return {
		// Core
		NODE_ENV: "test",
		DATABASE_URL: databaseUrl,

		// Better Auth
		BETTER_AUTH_SECRET: "test-secret-at-least-32-characters-long",
		BETTER_AUTH_URL: "http://localhost:3000",

		// SMTP (placeholder - we don't send real emails in tests)
		SMTP_HOST: "localhost",
		SMTP_PORT: "1025",
		SMTP_USER: "test",
		SMTP_PASS: "test",
		SMTP_FROM: "test@example.com",
		SMTP_SECURE: "false",

		// Web Push (placeholder - we don't send real push notifications in tests)
		WEB_PUSH_PUBLIC_KEY: "test-public-key",
		WEB_PUSH_PRIVATE_KEY: "test-private-key",
		WEB_PUSH_SUBJECT: "mailto:test@example.com",
		NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY: "test-public-key",

		// Stripe (placeholder - we don't charge real cards in tests)
		STRIPE_SECRET_KEY: "sk_test_placeholder",
		STRIPE_WEBHOOK_SECRET: "whsec_test_placeholder",
		NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_placeholder",
	};
}

export default globalSetup;
