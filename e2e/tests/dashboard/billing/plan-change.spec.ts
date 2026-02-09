import type { Page } from "@playwright/test";
import { test, expect } from "../../../fixtures/org-context";
import {
	replayPolarWebhook,
	createSubscriptionUpdatedEvent,
} from "../../../utils/webhook-replay";

/**
 * Helper function to set up active billing mocks for all tests.
 * Returns period end date for use in assertions.
 */
async function setupActiveBillingMocks(page: Page) {
	const periodEnd = new Date(Date.now() + 23 * 24 * 60 * 60 * 1000).toISOString();
	const periodStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

	await page.route("**/api/trpc/billing.getStatus*", async (route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([
				{
					result: {
						data: {
							hasAccess: true,
							isTrialing: false,
							daysLeftInTrial: null,
							requiresUpgrade: false,
							planName: "NearIRM Pro",
							status: "active",
							periodEnd,
						},
					},
				},
			]),
		});
	});

	await page.route("**/api/trpc/billing.getOwnerStatus*", async (route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([
				{
					result: {
						data: {
							hasAccess: true,
							isTrialing: false,
							daysLeftInTrial: null,
							requiresUpgrade: false,
							isCanceled: false,
							canceledAt: null,
							cancelAtPeriodEnd: false,
							planName: "NearIRM Pro",
							subscription: {
								status: "active",
								plan: "monthly",
								periodEnd,
								periodStart,
								trialEnd: null,
								cancelAtPeriodEnd: false,
								canceledAt: null,
								endedAt: null,
							},
							config: {
								trialDays: 14,
								planName: "NearIRM Pro",
								intervals: {
									monthly: { slug: "monthly", label: "Monthly" },
									yearly: { slug: "yearly", label: "Yearly" },
								},
							},
						},
					},
				},
			]),
		});
	});

	await page.route("**/api/trpc/billing.syncSubscription*", async (route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([
				{
					result: {
						data: {
							success: true,
							status: "active",
							plan: "monthly",
							message: "Subscription synced",
						},
					},
				},
			]),
		});
	});

	// Mock portal endpoint
	await page.route("**/api/auth/polar/customer/portal*", async (route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({ url: "http://localhost:3001/portal/mock-session" }),
		});
	});

	return { periodEnd };
}

test.describe("Plan Change & Cancellation", () => {
	test("plan change dialog shows prorated pricing for monthly to yearly", async ({
		page,
		orgContext,
	}) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings");

		// Wait for organization to load
		await page.waitForSelector(`text=${orgContext.orgName}`, { timeout: 10000 });

		// Click the "Switch to Yearly" button
		await page.getByRole("button", { name: /switch to yearly/i }).click();

		// Assert: dialog is visible with correct title
		await expect(page.getByText("Change Billing Interval")).toBeVisible();

		// Assert: prorated pricing text is visible (mentions monthly $29 and yearly $290)
		await expect(
			page.getByText(/monthly.*\$29.*yearly.*\$290/i),
		).toBeVisible();

		// Assert: cancel button is visible
		await expect(
			page.getByRole("button", { name: /keep current plan/i }),
		).toBeVisible();

		// Assert: action button is visible
		await expect(
			page.getByRole("button", { name: /confirm change/i }),
		).toBeVisible();
	});

	test("plan change Confirm Change opens billing portal", async ({ page }) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings");

		// Click the "Switch to Yearly" button
		await page.getByRole("button", { name: /switch to yearly/i }).click();

		// Wait for dialog to appear
		await page.getByText("Change Billing Interval").waitFor();

		// Set up popup listener before clicking
		const popupPromise = page.waitForEvent("popup");

		// Click Confirm Change
		await page.getByRole("button", { name: /confirm change/i }).click();

		// Wait for popup and verify URL
		const popup = await popupPromise;
		expect(popup.url()).toContain("portal/mock-session");

		// Close popup
		await popup.close();
	});

	test("plan change Keep Current Plan closes dialog", async ({ page }) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings");

		// Click the "Switch to Yearly" button
		await page.getByRole("button", { name: /switch to yearly/i }).click();

		// Wait for dialog to be visible
		await page.getByText("Change Billing Interval").waitFor();

		// Click Keep Current Plan
		await page.getByRole("button", { name: /keep current plan/i }).click();

		// Assert: dialog is no longer visible
		await expect(page.getByText("Change Billing Interval")).not.toBeVisible();
	});

	test("cancel subscription dialog shows period end date and warning", async ({
		page,
	}) => {
		const { periodEnd } = await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings");

		// Click the "Cancel subscription" link (small button at bottom of PlanSelectionCard)
		await page
			.locator("button")
			.filter({ hasText: /^cancel subscription$/i })
			.click();

		// Assert: dialog is visible with correct title (use .first() as button also has this text)
		await expect(page.getByText("Cancel Subscription").first()).toBeVisible();

		// Assert: warning text is visible
		await expect(
			page.getByText(/are you sure you want to cancel/i),
		).toBeVisible();

		// Assert: period end retention text is visible
		await expect(page.getByText(/retain full access until/i)).toBeVisible();

		// Assert: read-only mode warning is visible
		await expect(page.getByText(/read-only mode/i)).toBeVisible();

		// Assert: cancel button is visible
		await expect(
			page.getByRole("button", { name: /keep subscription/i }),
		).toBeVisible();

		// Assert: action button is visible (destructive cancel button)
		await expect(
			page.getByRole("button", { name: /cancel subscription/i }).last(),
		).toBeVisible();
	});

	test("cancel subscription dialog opens billing portal", async ({ page }) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings");

		// Click the cancel subscription link in PlanSelectionCard
		await page
			.locator("button")
			.filter({ hasText: /^cancel subscription$/i })
			.click();

		// Wait for dialog to appear
		await page.getByText("Cancel Subscription").first().waitFor();

		// Set up popup listener before clicking
		const popupPromise = page.waitForEvent("popup");

		// Click the dialog's Cancel Subscription action button (last one, or target by destructive styling)
		await page
			.getByRole("button", { name: /cancel subscription/i })
			.last()
			.click();

		// Wait for popup and verify URL
		const popup = await popupPromise;
		expect(popup.url()).toContain("portal/mock-session");

		// Close popup
		await popup.close();
	});

	test("plan change from monthly to yearly completes with webhook confirmation", async ({
		page,
		orgContext,
	}) => {
		// Phase 1: Active monthly state (mocked)
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings");

		// Click the "Switch to Yearly" button
		await page.getByRole("button", { name: /switch to yearly/i }).click();

		// Wait for "Change Billing Interval" dialog
		await page.getByText("Change Billing Interval").waitFor();

		// Set up popup listener before clicking
		const popupPromise = page.waitForEvent("popup");

		// Click Confirm Change button
		await page.getByRole("button", { name: /confirm change/i }).click();

		// Wait for popup and verify URL
		const popup = await popupPromise;
		expect(popup.url()).toContain("portal/mock-session");

		// Close popup
		await popup.close();

		// Phase 2: Webhook confirmation and plan change verification
		// Replay subscription.updated webhook with yearly interval
		const subscriptionId = `sub_${Date.now()}`;
		const customerId = `cust_${Date.now()}`;
		const webhookResponse = await replayPolarWebhook(
			createSubscriptionUpdatedEvent(
				subscriptionId,
				customerId,
				orgContext.orgId,
				"active",
				"year",
			),
		);

		// Assert webhook was accepted
		expect(webhookResponse.status).toBe(200);

		// Remove mocked routes to allow real tRPC queries
		await page.unroute("**/api/trpc/billing.getOwnerStatus*");
		await page.unroute("**/api/trpc/billing.getStatus*");
		await page.unroute("**/api/trpc/billing.syncSubscription*");
		await page.unroute("**/api/auth/polar/customer/portal*");

		// Reload page to fetch real subscription status
		await page.reload();

		// Wait for page to settle
		await page.waitForLoadState("networkidle");

		// Assert yearly plan is now active
		// Look for "Yearly" or yearly pricing indicators
		await expect(page.getByText(/yearly/i)).toBeVisible();

		// Assert "Switch to Monthly" button is now visible (instead of "Switch to Yearly")
		await expect(
			page.getByRole("button", { name: /switch to monthly/i }),
		).toBeVisible();
	});
});
