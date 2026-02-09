import { test, expect } from "../../../fixtures/org-context";
import { mockSubscriptionCheckout } from "../../../utils/route-helpers";
import {
	replayPolarWebhook,
	createSubscriptionCreatedEvent,
} from "../../../utils/webhook-replay";

test.describe("Checkout Flow", () => {
	test("owner can initiate monthly checkout", async ({ page, orgContext }) => {
		// Mock billing.getOwnerStatus as trialing (shows Subscribe Now button)
		await page.route("**/api/trpc/billing.getOwnerStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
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
									trialEnd: new Date(
										Date.now() + 14 * 24 * 60 * 60 * 1000,
									).toISOString(),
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

		// Mock billing.getStatus
		await page.route("**/api/trpc/billing.getStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
								hasAccess: true,
								isTrialing: true,
								daysLeftInTrial: 14,
								requiresUpgrade: false,
							},
						},
					},
				]),
			});
		});

		// Mock billing.syncSubscription
		await page.route("**/api/trpc/billing.syncSubscription*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([{ result: { data: null } }]),
			});
		});

		// Mock checkout response
		await mockSubscriptionCheckout(
			page,
			"http://localhost:3001/checkout/mock-session",
		);

		await page.goto("/dashboard/settings");

		// Click Subscribe Now button
		await page.getByRole("button", { name: /subscribe now/i }).first().click();

		// Wait for redirect to checkout URL
		await page.waitForURL("**/checkout/mock-session**", { timeout: 10000 });

		// Assert URL contains checkout session
		expect(page.url()).toContain("checkout/mock-session");
	});

	test("owner can initiate yearly checkout", async ({ page, orgContext }) => {
		// Mock billing.getOwnerStatus as trialing
		await page.route("**/api/trpc/billing.getOwnerStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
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
									trialEnd: new Date(
										Date.now() + 14 * 24 * 60 * 60 * 1000,
									).toISOString(),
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

		// Mock billing.getStatus
		await page.route("**/api/trpc/billing.getStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
								hasAccess: true,
								isTrialing: true,
								daysLeftInTrial: 14,
								requiresUpgrade: false,
							},
						},
					},
				]),
			});
		});

		// Mock billing.syncSubscription
		await page.route("**/api/trpc/billing.syncSubscription*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([{ result: { data: null } }]),
			});
		});

		// Mock checkout response
		await mockSubscriptionCheckout(
			page,
			"http://localhost:3001/checkout/mock-session",
		);

		await page.goto("/dashboard/settings");

		// Toggle to yearly
		await page
			.getByRole("switch", { name: /toggle billing period/i })
			.first()
			.click();

		// Click Subscribe Now button
		await page.getByRole("button", { name: /subscribe now/i }).first().click();

		// Wait for redirect to checkout URL
		await page.waitForURL("**/checkout/mock-session**", { timeout: 10000 });

		// Assert URL contains checkout session
		expect(page.url()).toContain("checkout/mock-session");
	});

	test("checkout button shows loading state", async ({ page, orgContext }) => {
		// Mock billing.getOwnerStatus as trialing
		await page.route("**/api/trpc/billing.getOwnerStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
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
									trialEnd: new Date(
										Date.now() + 14 * 24 * 60 * 60 * 1000,
									).toISOString(),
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

		// Mock billing.getStatus
		await page.route("**/api/trpc/billing.getStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
								hasAccess: true,
								isTrialing: true,
								daysLeftInTrial: 14,
								requiresUpgrade: false,
							},
						},
					},
				]),
			});
		});

		// Mock billing.syncSubscription
		await page.route("**/api/trpc/billing.syncSubscription*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([{ result: { data: null } }]),
			});
		});

		// Set up checkout mock with delay
		await page.route("**/api/auth/polar/checkout*", async (route) => {
			await new Promise((resolve) => setTimeout(resolve, 2000));
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify({
					url: "http://localhost:3001/checkout/mock-session",
				}),
			});
		});

		await page.goto("/dashboard/settings");

		// Click Subscribe Now button
		await page.getByRole("button", { name: /subscribe now/i }).first().click();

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
		// Mock billing.getOwnerStatus as trialing (shows Subscribe Now button)
		await page.route("**/api/trpc/billing.getOwnerStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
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
									trialEnd: new Date(
										Date.now() + 14 * 24 * 60 * 60 * 1000,
									).toISOString(),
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

		// Mock billing.getStatus
		await page.route("**/api/trpc/billing.getStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
								hasAccess: true,
								isTrialing: true,
								daysLeftInTrial: 14,
								requiresUpgrade: false,
							},
						},
					},
				]),
			});
		});

		// Mock billing.syncSubscription
		await page.route("**/api/trpc/billing.syncSubscription*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([{ result: { data: null } }]),
			});
		});

		// Mock checkout response
		await mockSubscriptionCheckout(
			page,
			"http://localhost:3001/checkout/mock-session",
		);

		await page.goto("/dashboard/settings");

		// Click Subscribe Now button
		await page.getByRole("button", { name: /subscribe now/i }).first().click();

		// Wait for redirect to checkout URL
		await page.waitForURL("**/checkout/mock-session**", { timeout: 10000 });

		// Assert URL contains checkout session
		expect(page.url()).toContain("checkout/mock-session");

		// Phase 2: Webhook confirmation and status verification
		// Navigate back to settings (simulating user returning from checkout)
		await page.goto("/dashboard/settings");

		// Replay subscription.created webhook
		const customerId = `cust_${Date.now()}`;
		const productId = `prod_${Date.now()}`;
		const webhookResponse = await replayPolarWebhook(
			createSubscriptionCreatedEvent(customerId, productId, orgContext.orgId),
		);

		// Assert webhook was accepted
		expect(webhookResponse.status).toBe(200);

		// Remove mocked routes to allow real tRPC queries
		await page.unroute("**/api/trpc/billing.getOwnerStatus*");
		await page.unroute("**/api/trpc/billing.getStatus*");
		await page.unroute("**/api/trpc/billing.syncSubscription*");

		// Reload page to fetch real subscription status
		await page.reload();

		// Wait for page to settle
		await page.waitForLoadState("networkidle");

		// Assert active subscription status is visible
		// Look for "Current Plan" badge or similar indicator showing active status
		await expect(page.getByText(/current plan/i)).toBeVisible();
	});
});
