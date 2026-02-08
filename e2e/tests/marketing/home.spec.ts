import { expect, test } from "../../fixtures/base";

test.describe("Home Page", () => {
	test("displays hero heading and value proposition", async ({ page }) => {
		await page.goto("/");

		// Assert hero heading is visible
		await expect(
			page.getByRole("heading", { name: /on-call shouldn.*complicated/i }),
		).toBeVisible();

		// Assert value proposition text is visible
		await expect(
			page.getByText("Simple, reliable alert routing"),
		).toBeVisible();
	});

	test("displays CTA buttons", async ({ page }) => {
		await page.goto("/");

		// Assert "Get started free" link is visible
		await expect(
			page.getByRole("link", { name: /get started free/i }).first(),
		).toBeVisible();

		// Assert "See how it works" link is visible
		await expect(
			page.getByRole("link", { name: /see how it works/i }),
		).toBeVisible();
	});

	test("displays feature cards", async ({ page }) => {
		await page.goto("/");

		// Assert feature titles are visible
		await expect(page.getByText("Instant Alerts")).toBeVisible();
		await expect(page.getByText("Team Routing")).toBeVisible();
		await expect(page.getByText("Smart Schedules")).toBeVisible();
	});

	test("displays integration logos", async ({ page }) => {
		await page.goto("/");

		// Assert integration labels are visible
		await expect(page.getByText("Grafana")).toBeVisible();
		await expect(page.getByText("Prometheus")).toBeVisible();
		await expect(page.getByText("Custom webhooks")).toBeVisible();
	});
});
