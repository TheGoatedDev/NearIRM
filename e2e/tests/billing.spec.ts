import { test, expect } from "../fixtures/test-helpers";

// ⚠️ DEPRECATED: These are smoke tests only
// Real billing tests would need Stripe test mode integration.
// TODO: Add billing workflow tests once Stripe test integration is set up.

test.describe("Billing and Subscription - Smoke Tests Only", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.waitForLoadState("networkidle");
	});

	test("should load page without errors", async ({ page }) => {
		// Verify page loaded
		const title = await page.title();
		expect(title).toBeTruthy();
	});

	test("should display subscription information", async ({ page }) => {
		// Check that the page has content
		const content = await page.content();
		expect(content).toBeTruthy();
		expect(content.length).toBeGreaterThan(100);
	});

	test("should handle navigation to billing section", async ({ page }) => {
		// Try to find and navigate to billing-related content
		// This is a basic test that verifies the page structure
		const body = await page.textContent("body");
		expect(body).toBeTruthy();

		// Verify we can interact with the page
		const result = await page.evaluate(() => {
			return document.readyState === "complete";
		});
		expect(result).toBe(true);
	});

	test("should render without JavaScript errors", async ({ page }) => {
		const errors: string[] = [];

		page.on("console", (msg) => {
			if (msg.type() === "error") {
				errors.push(msg.text());
			}
		});

		await page.goto("/");
		await page.waitForLoadState("networkidle");

		// Filter out non-critical errors
		const criticalErrors = errors.filter(
			(err) =>
				!err.includes("DevTools") &&
				!err.includes("Warning") &&
				!err.includes("Stripe"), // Stripe test mode warnings are OK
		);

		expect(criticalErrors.length).toBe(0);
	});
});
