import { expect, test } from "../../fixtures/base";

test.describe("Why NearIRM Page", () => {
	test("displays hero heading", async ({ page }) => {
		await page.goto("/why-nearirm");

		// Assert hero heading is visible
		await expect(
			page.getByRole("heading", {
				name: /shouldn.*need a certification.*on-call/i,
			}),
		).toBeVisible();
	});

	test("displays pain points", async ({ page }) => {
		await page.goto("/why-nearirm");

		// Assert pain point titles are visible
		await expect(page.getByText("Pricing complexity")).toBeVisible();
		await expect(page.getByText("Setup overhead")).toBeVisible();
		await expect(page.getByText("Feature bloat")).toBeVisible();
		await expect(page.getByText("Enterprise sales")).toBeVisible();
	});

	test("displays comparison table", async ({ page }) => {
		await page.goto("/why-nearirm");

		// Assert table is visible
		await expect(page.getByRole("table")).toBeVisible();

		// Assert column headers exist
		await expect(
			page.getByRole("columnheader", { name: "NearIRM" }),
		).toBeVisible();
		await expect(
			page.getByRole("columnheader", { name: "Traditional Tools" }),
		).toBeVisible();
	});

	test("displays benefits section", async ({ page }) => {
		await page.goto("/why-nearirm");

		// Assert benefit titles are visible
		await expect(page.getByText("Setup in minutes")).toBeVisible();
		await expect(page.getByText("$29/mo for everyone")).toBeVisible();
		await expect(page.getByText("Alerts that arrive")).toBeVisible();
	});

	test("displays CTA", async ({ page }) => {
		await page.goto("/why-nearirm");

		// Assert "Try NearIRM free" link is visible
		await expect(
			page.getByRole("link", { name: /try nearirm free/i }),
		).toBeVisible();
	});
});
