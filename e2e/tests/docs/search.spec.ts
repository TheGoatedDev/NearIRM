/**
 * Documentation Search Tests (MKT-07 - search part)
 *
 * Tests that documentation search dialog opens, accepts input,
 * and returns results for known content.
 *
 * Fumadocs provides built-in search via /api/search route, triggered
 * by the sidebar search input or Ctrl+K keyboard shortcut.
 */
import { test, expect } from "../../fixtures/base";

test.describe("Documentation Search", () => {
	test("search trigger is visible in sidebar", async ({ page }) => {
		await page.goto("/docs");

		// Fumadocs renders a search trigger in the sidebar showing "Search" text
		// and a "Ctrl K" keyboard shortcut badge
		await expect(page.getByText("Search")).toBeVisible();
	});

	test("search dialog opens and accepts input", async ({ page }) => {
		await page.goto("/docs");

		// Use Ctrl+K to open search dialog (cross-platform keyboard shortcut)
		await page.keyboard.press("Control+k");

		// Wait for search dialog to appear
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible({ timeout: 5000 });

		// Find the search input inside the dialog
		const searchInput = dialog.locator("input").first();
		await expect(searchInput).toBeVisible();

		// Type a search query
		await searchInput.fill("alerts");
	});

	test("search returns results for known content", async ({ page }) => {
		await page.goto("/docs");

		// Open search dialog via keyboard shortcut
		await page.keyboard.press("Control+k");

		// Wait for dialog
		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible({ timeout: 5000 });

		// Find and fill search input
		const searchInput = dialog.locator("input").first();
		await expect(searchInput).toBeVisible();
		await searchInput.fill("alerts");

		// Wait for search results — Fumadocs fetches from /api/search
		// Results include section headings and matching items with "alert" text
		await expect(
			dialog.getByText(/alert/i).first(),
		).toBeVisible({ timeout: 5000 });
	});
});
