import { expect, test } from "../../fixtures/base";

test.describe("Why NearIRM Page", () => {
	test("displays hero heading", async ({ page }) => {
		await page.goto("/why-nearirm");

		// Assert hero heading is visible
		await expect(
			page.getByRole("heading", {
				name: /on-call doesn.*have to be painful/i,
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
		await expect(page.getByText("Simple", { exact: true })).toBeVisible();
		await expect(page.getByText("Affordable", { exact: true })).toBeVisible();
		await expect(page.getByText("Reliable", { exact: true })).toBeVisible();
	});

	test("displays CTA", async ({ page }) => {
		await page.goto("/why-nearirm");

		// Assert "Get started free" link is visible
		await expect(
			page.getByRole("link", { name: /get started free/i }),
		).toBeVisible();
	});
});
