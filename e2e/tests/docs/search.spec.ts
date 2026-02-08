/**
 * Documentation Search Tests (MKT-07 - search part)
 *
 * Tests that documentation search dialog opens, accepts input,
 * and returns results for known content.
 *
 * Fumadocs provides built-in search using Orama via /api/search route.
 */
import { test, expect } from "../../fixtures/base";

test.describe("Documentation Search", () => {
	test("search trigger is visible in navigation", async ({ page }) => {
		await page.goto("/docs");

		// Fumadocs provides a search button with a search icon
		const searchTrigger = page.locator('button[aria-label*="Search" i], button[title*="Search" i]').first();

		await expect(searchTrigger).toBeVisible();
	});

	test("search dialog opens and accepts input", async ({ page }) => {
		await page.goto("/docs");

		// Click the search button
		const searchButton = page.locator('button[aria-label*="Search" i], button[title*="Search" i]').first();
		await searchButton.click();

		// Wait for search dialog to animate in
		await page.waitForTimeout(500);

		// Fumadocs search renders a dialog with an input
		const searchInput = page.locator('input, [role="searchbox"]').filter({ hasText: "" }).first();

		await expect(searchInput).toBeVisible();

		// Type a search query
		await searchInput.fill("alerts");
	});

	test("search returns results for known content", async ({ page }) => {
		await page.goto("/docs");

		// Click search button
		const searchButton = page.locator('button[aria-label*="Search" i], button[title*="Search" i]').first();
		await searchButton.click();
		await page.waitForTimeout(500);

		// Find search input
		const searchInput = page.locator('input, [role="searchbox"]').filter({ hasText: "" }).first();
		await expect(searchInput).toBeVisible();

		// Type search query - "alerts" should match content/docs/features/alerts.mdx
		await searchInput.fill("alerts");

		// Wait for search results to appear
		await page.waitForTimeout(1000);

		// Check for search results - Fumadocs renders results as links or items
		const results = page.locator('[role="option"], a[href^="/docs"]').filter({ hasText: /alert/i });

		await expect(results.first()).toBeVisible({ timeout: 3000 });
	});
});
