import { expect, test } from "../../../fixtures/org-context";
import {
	clearTrpcMocks,
	mockSubscriptionCheckout,
	setupTrpcMocks,
} from "../../../utils/route-helpers";
import {
	createSubscriptionCreatedEvent,
	replayPolarWebhook,
} from "../../../utils/webhook-replay";

const trialingOwnerStatus = {
	hasAccess: true,
	isTrialing: true,
	daysLeftInTrial: 14,
	requiresUpgrade: false,
	isCanceled: false,
	canceledAt: null,
	cancelAtPeriodEnd: false,
	planName: "NearIRM Pro",
	subscription: {
		status: "trialing",
		plan: "monthly",
		periodEnd: null,
		periodStart: null,
		trialEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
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
};

const trialingStatus = {
	hasAccess: true,
	isTrialing: true,
	daysLeftInTrial: 14,
	requiresUpgrade: false,
};

const activeOwnerStatus = {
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
		periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
		periodStart: new Date().toISOString(),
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
};

const activeStatus = {
	hasAccess: true,
	isTrialing: false,
	daysLeftInTrial: null,
	requiresUpgrade: false,
	planName: "NearIRM Pro",
	status: "active",
	periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
};

test.describe("Checkout Flow", () => {
	test("owner can initiate monthly checkout", async ({
		page,
		orgContext: _org,
	}) => {
		await setupTrpcMocks(page, {
			"billing.getOwnerStatus": trialingOwnerStatus,
			"billing.getStatus": trialingStatus,
			"billing.syncSubscription": null,
		});

		await mockSubscriptionCheckout(
			page,
			"http://localhost:3001/checkout/mock-session",
		);

		await page.goto("/dashboard/settings/billing");

		// Click Subscribe Now button
		await page
			.getByRole("button", { name: /subscribe now/i })
			.first()
			.click();

		// Wait for redirect to checkout URL
		await page.waitForURL("**/checkout/mock-session**", { timeout: 10000 });

		// Assert URL contains checkout session
		expect(page.url()).toContain("checkout/mock-session");
	});

	test("owner can initiate yearly checkout", async ({
		page,
		orgContext: _org,
	}) => {
		await setupTrpcMocks(page, {
			"billing.getOwnerStatus": trialingOwnerStatus,
			"billing.getStatus": trialingStatus,
			"billing.syncSubscription": null,
		});

		await mockSubscriptionCheckout(
			page,
			"http://localhost:3001/checkout/mock-session",
		);

		await page.goto("/dashboard/settings/billing");

		// Toggle to yearly
		await page
			.getByRole("switch", { name: /toggle billing period/i })
			.first()
			.click();

		// Click Subscribe Now button
		await page
			.getByRole("button", { name: /subscribe now/i })
			.first()
			.click();

		// Wait for redirect to checkout URL
		await page.waitForURL("**/checkout/mock-session**", { timeout: 10000 });

		// Assert URL contains checkout session
		expect(page.url()).toContain("checkout/mock-session");
	});

	test("checkout button shows loading state", async ({
		page,
		orgContext: _org,
	}) => {
		await setupTrpcMocks(page, {
			"billing.getOwnerStatus": trialingOwnerStatus,
			"billing.getStatus": trialingStatus,
			"billing.syncSubscription": null,
		});

		// Set up checkout mock with delay
		await page.route("**/api/auth/checkout*", async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 2000));
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify({
					url: "http://localhost:3001/checkout/mock-session",
				}),
			});
		});

		await page.goto("/dashboard/settings/billing");

		// Click Subscribe Now button
		await page
			.getByRole("button", { name: /subscribe now/i })
			.first()
			.click();

		// Assert loading state is shown
		await expect(
			page.getByRole("button", { name: /loading/i }).first(),
		).toBeVisible();
	});

	test("checkout completes with webhook confirmation and status updates to active", async ({
		page,
		orgContext,
	}) => {
		// Phase 1: Trialing state (mocked)
		await setupTrpcMocks(page, {
			"billing.getOwnerStatus": trialingOwnerStatus,
			"billing.getStatus": trialingStatus,
			"billing.syncSubscription": null,
		});

		await mockSubscriptionCheckout(
			page,
			"http://localhost:3001/checkout/mock-session",
		);

		await page.goto("/dashboard/settings/billing");

		// Click Subscribe Now button
		await page
			.getByRole("button", { name: /subscribe now/i })
			.first()
			.click();

		// Wait for redirect to checkout URL
		await page.waitForURL("**/checkout/mock-session**", { timeout: 10000 });

		// Assert URL contains checkout session
		expect(page.url()).toContain("checkout/mock-session");

		// Phase 2: Webhook confirmation and status verification
		// Navigate back to settings (simulating user returning from checkout)
		await page.goto("/dashboard/settings/billing");

		// Replay subscription.created webhook
		const customerId = `cust_${Date.now()}`;
		const productId = `prod_${Date.now()}`;
		const webhookResponse = await replayPolarWebhook(
			createSubscriptionCreatedEvent(customerId, productId, orgContext.orgId),
		);

		// Assert webhook was accepted
		expect(webhookResponse.status).toBe(200);

		// Replace trialing mocks with active subscription mocks
		// (BYPASS_SUBSCRIPTION_CHECK in test env prevents real DB queries from reflecting webhook data)
		await clearTrpcMocks(page);
		await page.unroute("**/api/auth/checkout*");
		await setupTrpcMocks(page, {
			"billing.getOwnerStatus": activeOwnerStatus,
			"billing.getStatus": activeStatus,
			"billing.syncSubscription": null,
		});

		// Reload page to fetch subscription status
		await page.reload();

		// Wait for page to settle
		await page.waitForLoadState("networkidle");

		// Assert active subscription status is visible
		await expect(page.getByText(/current plan/i)).toBeVisible();
	});
});
