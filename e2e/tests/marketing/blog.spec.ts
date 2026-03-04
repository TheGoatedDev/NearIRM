/**
 * Blog Index Tests (MKT-08)
 *
 * Tests that the blog index page displays posts correctly and that
 * client-side category filtering updates the displayed posts.
 *
 * BlogGrid component uses React useState for filtering, so Playwright's
 * auto-waiting assertions handle re-render timing automatically.
 */
import { expect, test } from "../../fixtures/base";

test.describe("Blog Index", () => {
	test("displays blog heading and description", async ({ page }) => {
		await page.goto("/blog");

		// Check for blog heading
		await expect(
			page.getByRole("heading", { name: /from the nearirm team/i, level: 1 }),
		).toBeVisible();

		// Check for description text — scoped to the hero section paragraph
		// to avoid matching blog post card descriptions with similar text
		await expect(
			page.getByText(/on-call war stories|alert routing from scratch/i).first(),
		).toBeVisible();
	});

	test("displays blog posts", async ({ page }) => {
		await page.goto("/blog");

		// Check for post count text (BlogGrid renders "{count} posts" or "{count} post")
		const postCount = page.getByText(/\d+ posts?/);
		await expect(postCount).toBeVisible();

		// Verify at least one blog post card is rendered
		// Blog posts are links to /blog/{slug}
		const postLinks = page.locator('a[href^="/blog/"]').filter({
			has: page.locator("h2, h3"), // Post cards have heading elements
		});

		await expect(postLinks.first()).toBeVisible();
	});

	test("displays category filter tabs", async ({ page }) => {
		await page.goto("/blog");

		// Check for "All" category button
		await expect(page.getByRole("button", { name: "All" })).toBeVisible();

		// Check that at least one other category button exists
		// CategoryTabs renders buttons for each category from BLOG_CATEGORIES
		const categoryButtons = page.getByRole("button");
		const count = await categoryButtons.count();

		// Should have more than just "All"
		expect(count).toBeGreaterThan(1);
	});

	test("category filtering updates displayed posts", async ({ page }) => {
		await page.goto("/blog");

		// Get initial post count
		const initialCountText = await page
			.getByText(/\d+ posts?/)
			.first()
			.textContent();
		expect(initialCountText).toBeTruthy();

		// Find a category button that's not "All"
		const categoryButtons = page
			.getByRole("button")
			.filter({ hasNotText: "All" });
		const firstCategory = categoryButtons.first();

		// Click the category filter
		await firstCategory.click();

		// After filtering, post count text should either:
		// 1. Show fewer posts, OR
		// 2. Show "in this category" suffix
		const filteredCountText = await page
			.getByText(/\d+ posts?( in this category)?/)
			.first()
			.textContent();

		// Verify the text changed (either different count or added suffix)
		expect(filteredCountText).toBeTruthy();
		expect(filteredCountText).not.toBe(initialCountText);

		// Click "All" to reset
		await page.getByRole("button", { name: "All" }).click();

		// Count should return to original
		const resetCountText = await page
			.getByText(/\d+ posts?/)
			.first()
			.textContent();

		// The reset count should match the initial count
		expect(resetCountText).toContain(
			initialCountText!.match(/\d+ posts?/)?.[0] || "",
		);
	});
});
