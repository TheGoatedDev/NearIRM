import { test, expect } from "../fixtures/test-helpers";

// ⚠️ DEPRECATED: These are smoke tests only
// These tests verify pages load but don't test actual functionality.
// See alert-workflows.spec.ts, target-workflows.spec.ts, and dashboard-integration.spec.ts
// for proper E2E tests with real user workflows.

test.describe("Dashboard - Smoke Tests Only", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.waitForLoadState("networkidle");
	});

	test("should load dashboard page", async ({ page }) => {
		// Check that we're on a valid page
		const title = await page.title();
		expect(title).toBeTruthy();

		// Should see the main content area
		const body = await page.textContent("body");
		expect(body).toBeTruthy();
	});

	test("should display navigation elements", async ({ page }) => {
		// Check for common navigation patterns
		// This will vary based on your actual UI structure
		const content = await page.content();
		expect(content).toBeTruthy();
		expect(content.length).toBeGreaterThan(100);
	});

	test("should be able to navigate between sections", async ({ page }) => {
		// Get the current URL
		const initialUrl = page.url();
		expect(initialUrl).toBeTruthy();

		// Try to interact with the page
		await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

		// Page should still be responsive
		const finalUrl = page.url();
		expect(finalUrl).toBeTruthy();
	});

	test("should handle page interactions", async ({ page }) => {
		// Check that JavaScript is working
		const result = await page.evaluate(() => {
			return typeof document !== "undefined";
		});
		expect(result).toBe(true);
	});

	test("should load without console errors", async ({ page }) => {
		const errors: string[] = [];

		page.on("console", (msg) => {
			if (msg.type() === "error") {
				errors.push(msg.text());
			}
		});

		await page.goto("/");
		await page.waitForLoadState("networkidle");

		// Should not have critical console errors
		// Note: Some warnings are acceptable in development
		const criticalErrors = errors.filter(
			(err) => !err.includes("DevTools") && !err.includes("Warning"),
		);

		expect(criticalErrors.length).toBe(0);
	});
});
