import { expect, test } from "../../fixtures/base";

test.describe("Features Page", () => {
	test("displays hero heading", async ({ page }) => {
		await page.goto("/features");

		// Assert hero heading is visible
		await expect(
			page.getByRole("heading", {
				name: /everything you need for reliable on-call/i,
			}),
		).toBeVisible();
	});

	test("renders feature capability grid", async ({ page }) => {
		await page.goto("/features");

		// Assert 6 feature titles are visible
		await expect(
			page.getByRole("heading", { name: "Instant Notifications" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Team Routing" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Smart Schedules" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Escalation Policies" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Flexible Integrations" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Incident History" }),
		).toBeVisible();
	});

	test("renders comparison table", async ({ page }) => {
		await page.goto("/features");

		// Assert table is visible
		await expect(page.getByRole("table")).toBeVisible();

		// Assert column headers exist
		await expect(
			page.getByRole("columnheader", { name: "NearIRM" }),
		).toBeVisible();
		await expect(
			page.getByRole("columnheader", { name: "Traditional Tools" }),
		).toBeVisible();

		// Assert at least one row data is visible
		await expect(page.getByText("Setup time")).toBeVisible();
	});

	test("displays integration section", async ({ page }) => {
		await page.goto("/features");

		// Assert integration names are visible (within the integrations section)
		await expect(page.getByRole("heading", { name: "Grafana" })).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Prometheus" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Custom Webhooks" }),
		).toBeVisible();

		// Assert "available" badges visible
		await expect(page.getByText("available").first()).toBeVisible();
	});
});
