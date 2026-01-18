/**
 * Global teardown for E2E tests.
 *
 * Stops the dev server and cleans up resources.
 */

import fs from "node:fs";
import path from "node:path";

export default async function globalTeardown() {
	console.log("\n🧹 Cleaning up E2E test environment...\n");

	try {
		// Read server info
		const infoPath = path.join(process.cwd(), "e2e/.server-info.json");

		if (fs.existsSync(infoPath)) {
			const serverInfo = JSON.parse(fs.readFileSync(infoPath, "utf-8"));

			// Stop the dev server process
			if (serverInfo.serverPid) {
				console.log(
					`🌐 Stopping dev server (PID: ${serverInfo.serverPid})...`,
				);
				try {
					// Kill the process group (negative PID kills the group)
					process.kill(-serverInfo.serverPid, "SIGTERM");
					console.log("✅ Dev server stopped");
				} catch {
					// Process might already be stopped
					try {
						// Try killing just the process
						process.kill(serverInfo.serverPid, "SIGTERM");
						console.log("✅ Dev server stopped");
					} catch {
						console.log("⚠️ Dev server already stopped");
					}
				}
			}

			// Clean up the info file
			fs.unlinkSync(infoPath);
		}

		console.log("\n✨ Cleanup complete!\n");
	} catch (error) {
		console.error("⚠️ Error during cleanup:", error);
		// Don't throw - cleanup errors shouldn't fail the test run
	}
}
