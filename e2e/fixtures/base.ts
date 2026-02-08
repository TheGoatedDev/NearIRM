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
 *
 * Note: Cleanup is handled in global-setup (before all tests) and
 * global-teardown (after all tests) to avoid race conditions between
 * parallel workers. Per-test cleanup was removed because it would
 * delete ALL @e2e-test.local users across workers, causing FK
 * violations when one worker's cleanup deleted another worker's
 * in-flight user data.
 */
export const test = base.extend<TestContext>({
	/**
	 * Generate a unique test ID for data isolation.
	 * Format: e2e-{timestamp}-{random}
	 */
	testId: async ({}, use) => {
		const id = `e2e-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
		await use(id);
	},
});

export { expect };
