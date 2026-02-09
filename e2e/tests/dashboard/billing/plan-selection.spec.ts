import { test, expect } from "../../../fixtures/org-context";

test.describe("Plan Selection", () => {
	test("displays monthly pricing by default", async ({ page, orgContext }) => {
		// Mock billing.getOwnerStatus with trialing subscription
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

		await page.goto("/dashboard/settings");

		// Assert monthly price is visible
		await expect(page.getByText("$29").first()).toBeVisible();

		// Assert billing period label
		await expect(page.getByText(/month/i).first()).toBeVisible();

		// Assert plan heading
		await expect(page.getByText("NearIRM Pro").first()).toBeVisible();
	});

	test("toggles to yearly pricing with savings badge", async ({
		page,
		orgContext,
	}) => {
		// Mock billing.getOwnerStatus with trialing subscription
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

		await page.goto("/dashboard/settings");

		// Find and click the billing period toggle
		await page
			.getByRole("switch", { name: /toggle billing period/i })
			.first()
			.click();

		// Assert yearly price is visible
		await expect(page.getByText("$290").first()).toBeVisible();

		// Assert year label
		await expect(page.getByText(/year/i).first()).toBeVisible();

		// Assert savings badge (17% savings)
		await expect(page.getByText(/save.*17%/i).first()).toBeVisible();
	});

	test("shows Current Plan badge for active subscription", async ({
		page,
		orgContext,
	}) => {
		// Mock billing.getOwnerStatus with active subscription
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
									periodEnd: new Date(
										Date.now() + 23 * 24 * 60 * 60 * 1000,
									).toISOString(),
									periodStart: new Date(
										Date.now() - 7 * 24 * 60 * 60 * 1000,
									).toISOString(),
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
								isTrialing: false,
								daysLeftInTrial: null,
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

		await page.goto("/dashboard/settings");

		// Assert Current Plan badge is visible
		await expect(page.getByText(/current plan/i).first()).toBeVisible();

		// Assert Switch to Yearly button is visible
		await expect(
			page.getByRole("button", { name: /switch to yearly/i }).first(),
		).toBeVisible();

		// Assert Manage Billing button is visible
		await expect(
			page.getByRole("button", { name: /manage billing/i }).first(),
		).toBeVisible();
	});

	test("shows Resubscribe button for canceled subscription", async ({
		page,
		orgContext,
	}) => {
		// Mock billing.getOwnerStatus with canceled subscription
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
								isCanceled: true,
								canceledAt: new Date().toISOString(),
								cancelAtPeriodEnd: true,
								planName: "NearIRM Pro",
								subscription: {
									status: "canceled",
									plan: "monthly",
									periodEnd: new Date(
										Date.now() + 15 * 24 * 60 * 60 * 1000,
									).toISOString(),
									periodStart: new Date(
										Date.now() - 15 * 24 * 60 * 60 * 1000,
									).toISOString(),
									trialEnd: null,
									cancelAtPeriodEnd: true,
									canceledAt: new Date().toISOString(),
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
								isTrialing: false,
								daysLeftInTrial: null,
								requiresUpgrade: false,
								isCanceled: true,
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

		await page.goto("/dashboard/settings");

		// Assert "subscription ending" warning is visible
		await expect(page.getByText(/subscription ending/i).first()).toBeVisible();

		// Assert Resubscribe button is visible
		await expect(
			page.getByRole("button", { name: /resubscribe/i }).first(),
		).toBeVisible();
	});
});
