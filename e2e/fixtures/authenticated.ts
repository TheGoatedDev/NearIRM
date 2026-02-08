import fs from "node:fs";
import path from "node:path";
import { createTestUser } from "../utils/auth-helpers";
import { test as base, expect } from "./base";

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

			// Use @e2e-auth.local domain to avoid being deleted by the
			// auto-cleanup which targets %@e2e-test.local users
			const userData = {
				email: `worker${id}@e2e-auth.local`,
				password: "TestPassword123!",
				name: `Test Worker ${id}`,
			};

			// Create user in database (verified = true to skip email verification)
			await createTestUser(
				userData.email,
				userData.password,
				userData.name,
				true,
			);

			// Create new page with no inherited auth state
			// Must pass baseURL explicitly since browser.newPage() doesn't inherit project config
			const page = await browser.newPage({
				storageState: undefined,
				baseURL: "http://localhost:3000",
			});

			// Navigate to login page
			await page.goto("/login");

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
