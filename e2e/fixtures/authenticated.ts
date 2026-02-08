import { test as base, expect } from "./base";
import fs from "node:fs";
import path from "node:path";
import { createTestUser } from "../utils/auth-helpers";
import { generateUserData } from "../factories";

export const test = base.extend<{}, { workerStorageState: string }>({
	storageState: ({ workerStorageState }, use) => use(workerStorageState),

	workerStorageState: [
		async ({ browser }, use) => {
			// Get unique worker ID for parallel test execution
			const id = test.info().parallelIndex;

			// Build path to worker-specific storage state file
			const fileName = path.resolve(
				test.info().project.outputDir,
				`.auth/worker-${id}.json`,
			);

			// If storage state already exists from previous test in this worker, reuse it
			if (fs.existsSync(fileName)) {
				await use(fileName);
				return;
			}

			// Generate deterministic user data for this worker
			const userData = generateUserData(id);

			// Create user in database (verified = true to skip email verification)
			await createTestUser(userData.email, userData.password, userData.name, true);

			// Create new page with no inherited auth state
			const page = await browser.newPage({ storageState: undefined });

			// Navigate to login page
			await page.goto("/auth");

			// Fill login form
			await page.fill("#email", userData.email);
			await page.fill("#password", userData.password);

			// Submit login form
			await page.click('button[type="submit"]');

			// Wait for successful redirect to dashboard
			await page.waitForURL("**/dashboard**", { timeout: 15000 });

			// Ensure auth directory exists
			fs.mkdirSync(path.dirname(fileName), { recursive: true });

			// Save authenticated storage state for this worker
			await page.context().storageState({ path: fileName });

			// Clean up the page
			await page.close();

			// Pass the storage state file path to tests
			await use(fileName);
		},
		{ scope: "worker" },
	],
});

export { expect };
