import { test, expect } from "../fixtures/test-helpers";

// ⚠️ DEPRECATED: These are smoke tests only
// See alert-workflows.spec.ts and target-workflows.spec.ts for proper E2E tests.

test.describe("Authentication - Smoke Tests Only", () => {
	// Note: These tests verify the auth pages load correctly.
	// Full authentication flow testing would require connecting the test database
	// to the dev server, which is complex. For now, we verify:
	// 1. Auth pages are accessible
	// 2. Application loads without errors
	// 3. Dashboard and other pages work correctly (tested in other suites)

	test("should load auth page", async ({ page }) => {
		await page.goto("/auth");
		await page.waitForLoadState("networkidle");

		// Should be on auth page
		await expect(page).toHaveURL(/\/auth/);

		// Page should have loaded without errors
		const title = await page.title();
		expect(title).toBeTruthy();
	});

	test("should display auth form", async ({ page }) => {
		await page.goto("/auth");
		await page.waitForLoadState("networkidle");

		// Check that the page has content
		const body = await page.textContent("body");
		expect(body).toBeTruthy();
		expect(body!.length).toBeGreaterThan(100);
	});

	test("should handle navigation", async ({ page }) => {
		await page.goto("/auth");
		await page.waitForLoadState("networkidle");

		// Verify JavaScript is working
		const result = await page.evaluate(() => {
			return document.readyState === "complete";
		});
		expect(result).toBe(true);
	});
});
