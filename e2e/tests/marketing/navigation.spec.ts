import { expect, test } from "../../fixtures/unauthenticated";

test.describe("Marketing Navigation", () => {
	test("header displays navigation links", async ({ page }) => {
		await page.goto("/");

		// Assert navigation links are visible
		const nav = page.getByRole("navigation");
		await expect(nav.getByRole("link", { name: "Features" })).toBeVisible();
		await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
		await expect(nav.getByRole("link", { name: "Docs" })).toBeVisible();
		await expect(nav.getByRole("link", { name: "Blog" })).toBeVisible();
	});

	test("Features link navigates correctly", async ({ page }) => {
		await page.goto("/");

		// Click Features link in navigation
		await page
			.getByRole("navigation")
			.getByRole("link", { name: "Features" })
			.click();

		// Assert URL is correct
		await expect(page).toHaveURL("/features");

		// Assert features page loaded
		await expect(
			page.getByRole("heading", {
				name: /what nearirm actually does/i,
			}),
		).toBeVisible();
	});

	test("Pricing link navigates correctly", async ({ page }) => {
		await page.goto("/");

		// Click Pricing link in navigation
		await page
			.getByRole("navigation")
			.getByRole("link", { name: "Pricing" })
			.click();

		// Assert URL is correct
		await expect(page).toHaveURL("/pricing");

		// Assert pricing page loaded
		await expect(
			page.getByRole("heading", { name: /one plan.*\$29.*your whole team/i }),
		).toBeVisible();
	});

	test("logo navigates to home", async ({ page }) => {
		await page.goto("/features");

		// Click logo link
		await page
			.getByRole("link", { name: "NearIRM", exact: true })
			.first()
			.click();

		// Assert URL is home page
		await expect(page).toHaveURL("/");

		// Assert home page loaded
		await expect(
			page.getByRole("heading", {
				name: /on-call that doesn.*wake the wrong person/i,
			}),
		).toBeVisible();
	});

	test("Login and Sign Up buttons visible for unauthenticated users", async ({
		page,
	}) => {
		await page.goto("/");

		// Assert Login and Sign Up buttons are visible
		await expect(page.getByRole("link", { name: "Login" })).toBeVisible();
		await expect(page.getByRole("link", { name: "Sign Up" })).toBeVisible();
	});
});
