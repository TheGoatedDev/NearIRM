/**
 * Alert list E2E tests.
 *
 * Tests alert list display with status filtering and severity filtering (CRUD-10).
 *
 * Uses org-context fixture extended with alert seeding to provide authenticated
 * dashboard access with test alert data.
 */

import { seedAlertTestData } from "../../../factories/alert-factory";
import { expect, test as orgTest } from "../../../fixtures/org-context";
import { invalidateByReload } from "../../../utils/cache-helpers";

const test = orgTest.extend<{
	alertData: Awaited<ReturnType<typeof seedAlertTestData>>;
}>({
	alertData: async ({ orgContext, page, testId }, use) => {
		const data = await seedAlertTestData(orgContext.orgId, testId);
		await invalidateByReload(page);
		await use(data);
	},
});

test.describe("Alert List", () => {
	test("displays alert list with seeded alerts", async ({
		page,
		alertData,
	}) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Should see filter tabs
		await expect(page.getByRole("tab", { name: /^all$/i })).toBeVisible();
		await expect(page.getByRole("tab", { name: /^firing$/i })).toBeVisible();
		await expect(
			page.getByRole("tab", { name: /^acknowledged$/i }),
		).toBeVisible();
		await expect(page.getByRole("tab", { name: /^resolved$/i })).toBeVisible();

		// Should see at least the firing alert (default filter is firing)
		await expect(page.getByText(alertData.alerts[0].alertname)).toBeVisible();
	});

	test("filters alerts by firing status", async ({ page, alertData }) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Default filter is "firing" (statusFilter defaults to "firing" in alerts-page-content.tsx)
		// Verify firing tab is selected
		await expect(page.getByRole("tab", { name: /^firing$/i })).toHaveAttribute(
			"data-state",
			"active",
		);

		// Verify the firing alert is visible
		await expect(page.getByText(alertData.alerts[0].alertname)).toBeVisible();

		// Verify the resolved alert is NOT visible (filtered out by default)
		await expect(
			page.getByText(alertData.alerts[2].alertname),
		).not.toBeVisible();
	});

	test("filters alerts by all status", async ({ page, alertData }) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Click "All" tab
		await page.getByRole("tab", { name: /^all$/i }).click();

		// Verify all three seeded alerts are visible
		await expect(page.getByText(alertData.alerts[0].alertname)).toBeVisible();
		await expect(page.getByText(alertData.alerts[1].alertname)).toBeVisible();
		await expect(page.getByText(alertData.alerts[2].alertname)).toBeVisible();
	});

	test("severity filter works", async ({ page, alertData }) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Click "All" status tab first to show all alerts
		await page.getByRole("tab", { name: /^all$/i }).click();

		// Verify all alerts initially visible
		await expect(page.getByText(alertData.alerts[0].alertname)).toBeVisible();

		// Open severity select
		await page.getByRole("combobox", { name: /severity/i }).click();

		// Select "Critical" option
		await page.getByRole("option", { name: /^critical$/i }).click();

		// Verify only the critical severity alert is visible (firing alert)
		await expect(page.getByText(alertData.alerts[0].alertname)).toBeVisible();

		// Verify the other alerts are NOT visible
		await expect(
			page.getByText(alertData.alerts[1].alertname),
		).not.toBeVisible();
		await expect(
			page.getByText(alertData.alerts[2].alertname),
		).not.toBeVisible();
	});
});
