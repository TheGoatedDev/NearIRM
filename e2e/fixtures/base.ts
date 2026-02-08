/**
 * Base test fixture with automatic database cleanup.
 *
 * Extends Playwright's base test to automatically clean up test data
 * after each test completes. All test files should import from this
 * fixture (or from fixtures that extend it) instead of @playwright/test.
 *
 * Features:
 * - Automatic cleanup after each test via auto-fixture
 * - testId for unique identification and data isolation
 * - Cleanup errors are logged but don't fail tests
 */
import { test as base, expect } from "@playwright/test";
import { cleanupTestData } from "../utils/cleanup";

/**
 * Test ID type for tracking test-created data.
 */
interface TestContext {
	/**
	 * Unique prefix for this test run (e.g., 'e2e-abc123').
	 * Use this to create unique test data that can be easily identified.
	 */
	testId: string;
}

/**
 * Base fixture providing:
 * - testId: unique identifier for test data isolation
 * - Automatic cleanup after each test via auto-fixture
 */
export const test = base.extend<TestContext & { _autoCleanup: void }>({
	/**
	 * Generate a unique test ID for data isolation.
	 * Format: e2e-{timestamp}-{random}
	 */
	testId: async ({}, use) => {
		const id = `e2e-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
		await use(id);
	},

	/**
	 * Auto-fixture: runs for every test automatically.
	 * Cleans up all test data matching the @e2e-test.local email pattern.
	 */
	_autoCleanup: [
		async ({}, use) => {
			// Setup: nothing needed before test
			await use();

			// Teardown: clean up all test data
			try {
				await cleanupTestData("%@e2e-test.local");
			} catch (error) {
				console.error("Auto-cleanup failed:", error);
				// Don't throw -- cleanup failures shouldn't fail the test
				// The next test will still get a fresh cleanup attempt
			}
		},
		{ auto: true },
	],
});

export { expect };
