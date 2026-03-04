import { expect, test } from "../../fixtures/base";

test.describe("Pricing Page", () => {
	test("displays pricing hero", async ({ page }) => {
		await page.goto("/pricing");

		// Assert hero heading is visible
		await expect(
			page.getByRole("heading", { name: /one plan.*\$29.*your whole team/i }),
		).toBeVisible();
	});

	test("displays price amount", async ({ page }) => {
		await page.goto("/pricing");

		// Assert monthly price is visible
		await expect(page.getByText(/\$\d+/).first()).toBeVisible();
		await expect(page.getByText("/month").first()).toBeVisible();

		// Assert annual pricing text is visible
		await expect(page.getByText(/\/year/).first()).toBeVisible();
	});

	test("displays feature list", async ({ page }) => {
		await page.goto("/pricing");

		// Assert feature list items are visible
		await expect(page.getByText("Unlimited users")).toBeVisible();
		await expect(page.getByText("Unlimited alerts")).toBeVisible();
		await expect(page.getByText("Escalation policies")).toBeVisible();
	});

	test("displays FAQ section", async ({ page }) => {
		await page.goto("/pricing");

		// Assert FAQ heading is visible
		await expect(
			page.getByRole("heading", { name: /frequently asked questions/i }),
		).toBeVisible();

		// Assert FAQ items are visible
		await expect(page.getByText("When does billing start?")).toBeVisible();
		await expect(page.getByText("Can I cancel anytime?")).toBeVisible();
	});

	test("displays cost comparison", async ({ page }) => {
		await page.goto("/pricing");

		// Assert cost comparison heading is visible
		await expect(
			page.getByRole("heading", { name: /the math on per-user pricing/i }),
		).toBeVisible();

		// Assert comparison labels are visible
		await expect(
			page.getByText("NearIRM", { exact: false }).first(),
		).toBeVisible();
		await expect(page.getByText("Per-user pricing")).toBeVisible();
	});
});
