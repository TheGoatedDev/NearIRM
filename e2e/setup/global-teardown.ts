import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stopMySqlContainer } from "../utils/container";
import { stopDevServer } from "../utils/server";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "../..");

/**
 * Global teardown runs after all tests.
 *
 * Cleanup order:
 * 1. Stop the dev server
 * 2. Stop MySQL Testcontainer
 * 3. Clean up temporary files
 */
async function globalTeardown() {
	console.log("\n🧹 Running global teardown...\n");

	// Stop dev server first
	await stopDevServer();

	// Stop MySQL container
	await stopMySqlContainer();

	// Clean up .env.local (contains Testcontainer DATABASE_URL)
	const envLocalPath = path.join(projectRoot, ".env.local");
	if (fs.existsSync(envLocalPath)) {
		fs.unlinkSync(envLocalPath);
		console.log(`🗑️  Cleaned up ${envLocalPath}`);
	}

	console.log("\n✅ Global teardown complete\n");
}

export default globalTeardown;
