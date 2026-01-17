import { startMySqlContainer, getDatabaseUrl } from "../utils/container";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Global setup runs before all tests
 * - Starts MySQL Testcontainer
 * - Runs Drizzle migrations
 * - Creates initial test user and stores auth state
 */
async function globalSetup() {
	console.log("\n🚀 Running global setup...\n");

	// Start MySQL container
	const container = await startMySqlContainer();
	const databaseUrl = getDatabaseUrl();

	// Store database URL in process.env for tests
	process.env.DATABASE_URL = databaseUrl;

	// Run migrations
	console.log("📦 Running database schema push...");
	const pool = createPool({ uri: databaseUrl });
	const db = drizzle(pool);

	try {
		// Import and execute schema directly using db:push approach
		const { exec } = await import("node:child_process");
		const { promisify } = await import("node:util");
		const execAsync = promisify(exec);

		// Use drizzle-kit push to create tables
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

	// Create .auth directory if it doesn't exist
	const authDir = path.resolve(__dirname, "../.auth");
	if (!fs.existsSync(authDir)) {
		fs.mkdirSync(authDir, { recursive: true });
	}

	// Set up authentication state
	const setupAuth = (await import("../fixtures/auth.setup")).default;
	await setupAuth({
		projects: [
			{
				use: {
					baseURL: process.env.BASE_URL || "http://localhost:3000",
				},
			},
		],
	} as any);

	console.log("\n✅ Global setup complete\n");
}

export default globalSetup;
