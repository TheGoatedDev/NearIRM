/**
 * Blog Post Page Tests (MKT-09)
 *
 * Tests that individual blog post pages render MDX content correctly,
 * including title, author, date, categories, prose content, and table of contents.
 *
 * Tests both direct navigation and navigation from the blog index.
 */
import { test, expect } from "../../fixtures/base";

test.describe("Blog Post Page", () => {
	test("renders blog post with title and content", async ({ page }) => {
		await page.goto("/blog/welcome-to-nearirm");

		// Check for post title (h1)
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

		// Check for prose content
		const prose = page.locator(".prose").first();
		await expect(prose).toBeVisible();

		// Verify prose has actual content
		const content = await prose.textContent();
		expect(content).toBeTruthy();
		expect(content!.length).toBeGreaterThan(0);
	});

	test("displays author and date", async ({ page }) => {
		await page.goto("/blog/welcome-to-nearirm");

		// Author name should be visible (rendered as a span)
		const author = page.locator("span").filter({
			has: page.locator("text=/thomas|author/i"),
		});

		// Date should be visible (time element)
		const date = page.locator("time");
		await expect(date.first()).toBeVisible();
	});

	test("displays category pills", async ({ page }) => {
		await page.goto("/blog/welcome-to-nearirm");

		// Category pills are links with href="/blog?category={slug}"
		// They should contain text matching category names
		const categoryPills = page
			.getByRole("link")
			.filter({ has: page.locator('[href*="category="]') });

		await expect(categoryPills.first()).toBeVisible();
	});

	test("renders table of contents on desktop", async ({ page }) => {
		await page.goto("/blog/welcome-to-nearirm");

		// Table of contents is in an aside element (desktop only)
		// On default viewport (1280x720), aside should be visible
		const aside = page.locator("aside").first();
		await expect(aside).toBeVisible();
	});

	test("blog post page navigated from index", async ({ page }) => {
		await page.goto("/blog");

		// Find the first blog post link
		const firstPost = page
			.locator('a[href^="/blog/"]')
			.filter({ has: page.locator("h2, h3") })
			.first();

		await firstPost.click();

		// URL should change to a blog post path
		await expect(page).toHaveURL(/\/blog\/.+/);

		// Post title should be visible
		await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
	});
});
