/**
 * Global teardown for E2E tests.
 *
 * Stops the dev server, MySQL container, and cleans up resources.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export default async function globalTeardown() {
	console.log("\n🧹 Cleaning up E2E test environment...\n");

	// Check if we're using external database
	if (process.env.E2E_SKIP_CONTAINER === "true") {
		console.log("📦 Using external database - no cleanup needed");
		return;
	}

	try {
		// Read container info
		const infoPath = path.join(process.cwd(), "e2e/.container-info.json");

		if (fs.existsSync(infoPath)) {
			const containerInfo = JSON.parse(fs.readFileSync(infoPath, "utf-8"));

			// Stop the dev server process
			if (containerInfo.serverPid) {
				console.log(`🌐 Stopping dev server (PID: ${containerInfo.serverPid})...`);
				try {
					// Kill the process group (negative PID kills the group)
					process.kill(-containerInfo.serverPid, "SIGTERM");
					console.log("✅ Dev server stopped");
				} catch {
					// Process might already be stopped
					try {
						// Try killing just the process
						process.kill(containerInfo.serverPid, "SIGTERM");
						console.log("✅ Dev server stopped");
					} catch {
						console.log("⚠️ Dev server already stopped");
					}
				}
			}

			// Stop the container by ID using docker CLI
			if (containerInfo.containerId) {
				console.log(
					`🐳 Stopping MySQL container ${containerInfo.containerId.slice(0, 12)}...`,
				);

				try {
					execFileSync("docker", ["stop", containerInfo.containerId], {
						stdio: "pipe",
					});
					execFileSync("docker", ["rm", containerInfo.containerId], {
						stdio: "pipe",
					});
					console.log("✅ Container stopped and removed");
				} catch {
					// Container might already be stopped
					console.log("⚠️ Container already stopped or removed");
				}
			}

			// Clean up the info file
			fs.unlinkSync(infoPath);
		}

		// Clean up .env.test (if it exists from old runs)
		const envTestPath = path.join(process.cwd(), ".env.test");
		if (fs.existsSync(envTestPath)) {
			fs.unlinkSync(envTestPath);
			console.log("✅ Removed .env.test");
		}

		console.log("\n✨ Cleanup complete!\n");
	} catch (error) {
		console.error("⚠️ Error during cleanup:", error);
		// Don't throw - cleanup errors shouldn't fail the test run
	}
}
