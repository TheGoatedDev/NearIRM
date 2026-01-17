import { test as base, type Page } from "@playwright/test";

/**
 * Custom test fixtures for E2E tests
 * Extends Playwright's base test with additional helper functions
 */

type TestFixtures = {
	// Add custom fixtures here as needed
	authenticatedPage: Page;
};

export const test = base.extend<TestFixtures>({
	authenticatedPage: async ({ page }, use) => {
		// Page already has auth state from storageState config
		await use(page);
	},
});

export { expect } from "@playwright/test";
