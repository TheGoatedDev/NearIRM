/**
 * Alert detail E2E tests.
 *
 * Tests alert detail page display, timeline, and acknowledge/resolve actions (CRUD-11).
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

test.describe("Alert Detail", () => {
	test("alert detail page shows alert information", async ({
		page,
		alertData,
	}) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Click "All" tab to show all alerts
		await page.getByRole("tab", { name: /^all$/i }).click();

		// Click on the firing alert to navigate to detail
		await page.getByText(alertData.alerts[0].alertname).click();

		// Wait for URL pattern
		await page.waitForURL(/\/dashboard\/alerts\/[a-z0-9]+/);

		// Verify alert name is visible on detail page (heading + breadcrumb both show it)
		await expect(
			page.getByText(alertData.alerts[0].alertname).first(),
		).toBeVisible();

		// Verify severity badge is shown (critical severity)
		await expect(page.getByText(/critical/i).first()).toBeVisible();

		// Verify state is shown (firing status)
		await expect(page.getByText(/firing/i).first()).toBeVisible();
	});

	test("alert detail page shows timeline", async ({ page, alertData }) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Click "All" tab
		await page.getByRole("tab", { name: /^all$/i }).click();

		// Click on an alert to navigate to detail
		await page.getByText(alertData.alerts[0].alertname).click();

		// Wait for page load
		await page.waitForURL(/\/dashboard\/alerts\/[a-z0-9]+/);

		// Verify timeline section exists
		await expect(page.getByText(/timeline/i).first()).toBeVisible();

		// Verify at least one timeline event (the "Alert Fired" event)
		await expect(page.getByText(/alert fired/i)).toBeVisible();
	});

	test("user can acknowledge a firing alert", async ({ page, alertData }) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Click "All" tab
		await page.getByRole("tab", { name: /^all$/i }).click();

		// Click on the firing alert
		await page.getByText(alertData.alerts[0].alertname).click();

		// Wait for page load
		await page.waitForURL(/\/dashboard\/alerts\/[a-z0-9]+/);

		// Verify current state shows "firing"
		await expect(page.getByText(/firing/i).first()).toBeVisible();

		// Click "Acknowledge" button
		await page.getByRole("button", { name: /acknowledge/i }).click();

		// Verify state changes to "acknowledged"
		await expect(page.getByText(/acknowledged/i).first()).toBeVisible();
	});

	test("user can resolve an acknowledged alert", async ({
		page,
		alertData,
	}) => {
		// Navigate to alerts page
		await page.goto("/dashboard/alerts");

		// Click "All" tab
		await page.getByRole("tab", { name: /^all$/i }).click();

		// Click on the firing alert
		await page.getByText(alertData.alerts[0].alertname).click();

		// Wait for page load
		await page.waitForURL(/\/dashboard\/alerts\/[a-z0-9]+/);

		// First acknowledge it
		await page.getByRole("button", { name: /acknowledge/i }).click();

		// Wait for state change
		await expect(page.getByText(/acknowledged/i).first()).toBeVisible();

		// Click "Resolve" button
		await page.getByRole("button", { name: /^resolve$/i }).click();

		// Check if resolve dialog appears (it does based on resolve-dialog.tsx import)
		// The dialog should have a confirm button
		const dialogResolveButton = page
			.getByRole("button", { name: /resolve/i })
			.last();

		// If dialog is visible, click the confirm button
		if (
			await dialogResolveButton.isVisible({ timeout: 1000 }).catch(() => false)
		) {
			await dialogResolveButton.click();
		}

		// Verify state changes to "resolved"
		await expect(page.getByText(/resolved/i).first()).toBeVisible();
	});
});
