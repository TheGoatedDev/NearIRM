import { stopMySqlContainer } from "../utils/container";

/**
 * Global teardown runs after all tests
 * - Stops MySQL Testcontainer
 * - Cleans up temporary files
 */
async function globalTeardown() {
	console.log("\n🧹 Running global teardown...\n");

	// Stop MySQL container
	await stopMySqlContainer();

	console.log("\n✅ Global teardown complete\n");
}

export default globalTeardown;
