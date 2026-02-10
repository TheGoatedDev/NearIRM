import type { Page } from "@playwright/test";
import { expect, test } from "../../../fixtures/org-context";
import {
	clearTrpcMocks,
	mockCustomerPortal,
	setupTrpcMocks,
} from "../../../utils/route-helpers";
import {
	createSubscriptionUpdatedEvent,
	replayPolarWebhook,
} from "../../../utils/webhook-replay";

/**
 * Helper function to set up active billing mocks for all tests.
 * Returns period end date for use in assertions.
 */
async function setupActiveBillingMocks(page: Page) {
	const periodEnd = new Date(
		Date.now() + 23 * 24 * 60 * 60 * 1000,
	).toISOString();
	const periodStart = new Date(
		Date.now() - 7 * 24 * 60 * 60 * 1000,
	).toISOString();

	await setupTrpcMocks(page, {
		"billing.getStatus": {
			hasAccess: true,
			isTrialing: false,
			daysLeftInTrial: null,
			requiresUpgrade: false,
			planName: "NearIRM Pro",
			status: "active",
			periodEnd,
		},
		"billing.getOwnerStatus": {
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
		"billing.syncSubscription": {
			success: true,
			status: "active",
			plan: "monthly",
			message: "Subscription synced",
		},
	});

	await mockCustomerPortal(page, "http://localhost:3001/portal/mock-session");

	return { periodEnd };
}

test.describe("Plan Change & Cancellation", () => {
	test("plan change dialog shows prorated pricing for monthly to yearly", async ({
		page,
		orgContext,
	}) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings/billing");

		// Wait for billing page to load
		await page.getByRole("button", { name: /switch to yearly/i }).waitFor({
			timeout: 10000,
		});

		// Click the "Switch to Yearly" button
		await page.getByRole("button", { name: /switch to yearly/i }).click();

		// Assert: dialog is visible with correct title
		await expect(page.getByText("Change Billing Interval")).toBeVisible();

		// Assert: prorated pricing text is visible (mentions monthly $29 and yearly $290)
		await expect(page.getByText(/monthly.*\$29.*yearly.*\$290/i)).toBeVisible();

		// Assert: cancel button is visible
		await expect(
			page.getByRole("button", { name: /keep current plan/i }),
		).toBeVisible();

		// Assert: action button is visible
		await expect(
			page.getByRole("button", { name: /confirm change/i }),
		).toBeVisible();
	});

	test("plan change Confirm Change opens billing portal", async ({
		page,
		orgContext: _org,
	}) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings/billing");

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

	test("plan change Keep Current Plan closes dialog", async ({
		page,
		orgContext: _org,
	}) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings/billing");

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
		orgContext: _org,
	}) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings/billing");

		// Click the "Cancel subscription" link
		await page
			.locator("button")
			.filter({ hasText: /^cancel subscription$/i })
			.click();

		// Assert: dialog is visible with correct title
		await expect(page.getByText("Cancel Subscription").first()).toBeVisible();

		// Assert: warning text is visible
		await expect(
			page.getByText(/are you sure you want to cancel/i),
		).toBeVisible();

		// Assert: period end retention text is visible
		await expect(page.getByText(/retain full access until/i)).toBeVisible();

		// Assert: read-only mode warning is visible (use .first() for strict mode compliance)
		await expect(page.getByText(/read-only mode/i).first()).toBeVisible();

		// Assert: cancel button is visible
		await expect(
			page.getByRole("button", { name: /keep subscription/i }),
		).toBeVisible();

		// Assert: action button is visible (destructive cancel button)
		await expect(
			page.getByRole("button", { name: /cancel subscription/i }).last(),
		).toBeVisible();
	});

	test("cancel subscription dialog opens billing portal", async ({
		page,
		orgContext: _org,
	}) => {
		await setupActiveBillingMocks(page);
		await page.goto("/dashboard/settings/billing");

		// Click the cancel subscription link in PlanSelectionCard
		await page
			.locator("button")
			.filter({ hasText: /^cancel subscription$/i })
			.click();

		// Wait for dialog to appear
		await page.getByText("Cancel Subscription").first().waitFor();

		// Set up popup listener before clicking
		const popupPromise = page.waitForEvent("popup");

		// Click the dialog's Cancel Subscription action button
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
		await page.goto("/dashboard/settings/billing");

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

		// Replace monthly mocks with yearly active subscription mocks
		// (BYPASS_SUBSCRIPTION_CHECK in test env prevents real DB queries from reflecting webhook data)
		await clearTrpcMocks(page);
		await page.unroute("**/api/auth/customer/portal*");

		const yearlyPeriodEnd = new Date(
			Date.now() + 365 * 24 * 60 * 60 * 1000,
		).toISOString();
		const yearlyPeriodStart = new Date().toISOString();
		await setupTrpcMocks(page, {
			"billing.getStatus": {
				hasAccess: true,
				isTrialing: false,
				daysLeftInTrial: null,
				requiresUpgrade: false,
				planName: "NearIRM Pro",
				status: "active",
				periodEnd: yearlyPeriodEnd,
			},
			"billing.getOwnerStatus": {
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
					plan: "yearly",
					periodEnd: yearlyPeriodEnd,
					periodStart: yearlyPeriodStart,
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
			"billing.syncSubscription": null,
		});

		// Reload page to fetch subscription status
		await page.reload();

		// Wait for page to settle
		await page.waitForLoadState("networkidle");

		// Assert yearly plan is now active (price shows "/year")
		await expect(page.getByText(/\/year/)).toBeVisible();

		// Assert "Switch to Monthly" button is now visible
		await expect(
			page.getByRole("button", { name: /switch to monthly/i }),
		).toBeVisible();
	});
});
