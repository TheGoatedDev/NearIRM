/**
 * Global setup for E2E tests.
 *
 * Starts a MySQL container using Testcontainers, runs migrations,
 * and starts the Next.js dev server with the correct database URL.
 */

import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {
	MySqlContainer,
	type StartedMySqlContainer,
} from "@testcontainers/mysql";

// Store container reference for teardown
let mysqlContainer: StartedMySqlContainer | null = null;

/**
 * Wait for the dev server to be ready by polling the URL.
 */
async function waitForServer(
	url: string,
	timeout = 120000,
	interval = 1000,
): Promise<void> {
	const startTime = Date.now();

	while (Date.now() - startTime < timeout) {
		try {
			const response = await fetch(url, { method: "HEAD" });
			if (response.ok || response.status === 404) {
				// Server is responding (404 is fine - means server is up)
				return;
			}
		} catch {
			// Server not ready yet
		}
		await new Promise((resolve) => setTimeout(resolve, interval));
	}

	throw new Error(`Server at ${url} did not become ready within ${timeout}ms`);
}

/**
 * Get the test environment variables needed for the app to run.
 * These are used for both db:push and the dev server.
 */
function getTestEnv(databaseUrl: string): NodeJS.ProcessEnv {
	return {
		...process.env,
		DATABASE_URL: databaseUrl,
		NODE_ENV: "test",
		BETTER_AUTH_SECRET: "e2e-test-secret-at-least-32-chars-long",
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
		STRIPE_SECRET_KEY: "sk_test_placeholder",
		STRIPE_WEBHOOK_SECRET: "whsec_placeholder",
		NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "pk_test_placeholder",
	};
}

export default async function globalSetup() {
	console.log("\n🚀 Starting E2E test environment...\n");

	// Check if we should use external database (for CI or local override)
	if (process.env.E2E_SKIP_CONTAINER === "true") {
		console.log("📦 Using external database (E2E_SKIP_CONTAINER=true)");

		// Load DATABASE_URL from .env file for external database mode
		const envPath = path.join(process.cwd(), ".env");
		if (fs.existsSync(envPath)) {
			const envContent = fs.readFileSync(envPath, "utf-8");
			const dbUrlMatch = envContent.match(/DATABASE_URL="?([^"\n]+)"?/);
			if (dbUrlMatch?.[1]) {
				process.env.DATABASE_URL = dbUrlMatch[1];
				console.log("✅ Loaded DATABASE_URL from .env");
			}
		}

		return;
	}

	try {
		// Start MySQL container
		console.log("🐳 Starting MySQL container...");
		mysqlContainer = await new MySqlContainer("mysql:8.0")
			.withDatabase("near_irm_test")
			.withUsername("test")
			.withUserPassword("testpassword")
			.withRootPassword("rootpassword")
			.start();

		// Use the container's connection URI helper
		const databaseUrl = mysqlContainer.getConnectionUri();

		console.log(
			`✅ MySQL container started on port ${mysqlContainer.getPort()}`,
		);

		// Set environment variable for the test process
		process.env.DATABASE_URL = databaseUrl;

		// Get the full test environment (needed for db:push and dev server)
		const testEnv = getTestEnv(databaseUrl);

		// Run migrations on the test database using pnpm
		// Note: db:push loads Next.js env validation, so we need all env vars
		console.log("📊 Running database migrations...");
		execFileSync("pnpm", ["db:push"], {
			env: testEnv,
			stdio: "inherit",
		});
		console.log("✅ Database migrations complete");

		// Start the dev server with the test database URL
		console.log("🌐 Starting Next.js dev server...");
		const serverProcess = spawn("pnpm", ["dev"], {
			env: testEnv,
			stdio: ["ignore", "pipe", "pipe"],
			detached: true,
		});

		// Log server output for debugging
		serverProcess.stdout?.on("data", (data) => {
			const line = data.toString().trim();
			if (line) console.log(`[Server] ${line}`);
		});
		serverProcess.stderr?.on("data", (data) => {
			const line = data.toString().trim();
			if (line) console.log(`[Server] ${line}`);
		});

		// Store container and server info for teardown
		const containerInfo = {
			containerId: mysqlContainer.getId(),
			databaseUrl,
			serverPid: serverProcess.pid,
		};

		const infoPath = path.join(process.cwd(), "e2e/.container-info.json");
		fs.writeFileSync(infoPath, JSON.stringify(containerInfo, null, 2));

		// Wait for the server to be ready
		console.log("⏳ Waiting for server to be ready...");
		await waitForServer("http://localhost:3000", 120000);
		console.log("✅ Dev server is ready");

		console.log("\n✨ E2E environment ready!\n");
	} catch (error) {
		console.error("❌ Failed to start E2E environment:", error);
		throw error;
	}
}

export { mysqlContainer };
