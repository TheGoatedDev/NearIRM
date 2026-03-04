import { expect, test } from "../../fixtures/base";

test.describe("Home Page", () => {
	test("displays hero heading and value proposition", async ({ page }) => {
		await page.goto("/");

		// Assert hero heading is visible
		await expect(
			page.getByRole("heading", {
				name: /on-call that doesn.*wake the wrong person/i,
			}),
		).toBeVisible();

		// Assert value proposition text is visible
		await expect(
			page.getByText("Route alerts to whoever", { exact: false }),
		).toBeVisible();
	});

	test("displays CTA buttons", async ({ page }) => {
		await page.goto("/");

		// Assert "Start your free trial" link is visible
		await expect(
			page.getByRole("link", { name: /start your free trial/i }).first(),
		).toBeVisible();

		// Assert "See how it works" link is visible
		await expect(
			page.getByRole("link", { name: /see how it works/i }),
		).toBeVisible();
	});

	test("displays feature cards", async ({ page }) => {
		await page.goto("/");

		// Assert "How It Works" step titles are visible
		await expect(page.getByText("Connect your monitoring")).toBeVisible();
		await expect(page.getByText("Build your schedule")).toBeVisible();
		await expect(page.getByText("Alerts route automatically")).toBeVisible();
	});

	test("displays integration logos", async ({ page }) => {
		await page.goto("/");

		// Assert integration labels are visible
		await expect(page.getByText("Grafana").first()).toBeVisible();
		await expect(page.getByText("Prometheus").first()).toBeVisible();
		await expect(page.getByText("Custom webhooks").first()).toBeVisible();
	});
});
