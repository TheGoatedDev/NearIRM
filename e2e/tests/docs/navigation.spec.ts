/**
 * Documentation Navigation Tests (MKT-07 - navigation part)
 *
 * Tests that documentation pages render with sidebar navigation
 * and that clicking sidebar links navigates to the correct pages.
 *
 * Uses Fumadocs DocsLayout which renders:
 * - Page tree sidebar with navigation links
 * - MDX content from content/docs/
 */
import { test, expect } from "../../fixtures/base";

test.describe("Documentation Navigation", () => {
	test("renders docs landing page with content", async ({ page }) => {
		await page.goto("/docs");

		// Page should load without error and display the docs index heading
		await expect(
			page.getByRole("heading", { level: 1 }),
		).toBeVisible();
	});

	test("renders sidebar with navigation links", async ({ page }) => {
		await page.goto("/docs");

		// Fumadocs DocsLayout renders a sidebar with the page tree
		// Check for known doc sections from content structure
		const sidebar = page.locator("#nd-sidebar");
		await expect(sidebar).toBeVisible();

		// Look for sidebar navigation links (within the sidebar to avoid duplicates in page content)
		// The content has: getting-started, features, api, migration
		const gettingStartedLink = sidebar.getByRole("link", {
			name: /getting started/i,
		}).first();
		await expect(gettingStartedLink).toBeVisible();
	});

	test("sidebar link navigates to documentation page", async ({ page }) => {
		await page.goto("/docs");

		// Click a sidebar link (Quick Start is in getting-started section)
		const quickStartLink = page.getByRole("link", { name: /quick start/i });
		await quickStartLink.click();

		// URL should change to the docs page
		await expect(page).toHaveURL(/\/docs\/.+/);

		// Target page should render a heading
		await expect(
			page.getByRole("heading", { level: 1 }),
		).toBeVisible();
	});

	test("docs page renders prose content", async ({ page }) => {
		await page.goto("/docs/getting-started/quick-start");

		// Page should have a heading
		await expect(
			page.getByRole("heading", { level: 1 }),
		).toBeVisible();

		// Prose content should be present and not empty
		const prose = page.locator(".prose").first();
		await expect(prose).toBeVisible();

		// Should contain some text content
		const content = await prose.textContent();
		expect(content).toBeTruthy();
		expect(content!.length).toBeGreaterThan(0);
	});
});
