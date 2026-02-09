import { expect, test } from "../../../fixtures/org-context";
import { mockBillingStatus } from "../../../utils/route-helpers";

test.describe("Trial Flow", () => {
	test("settings page shows trial status banner for trialing org", async ({
		page,
	}) => {
		// Mock billing status as trialing BEFORE navigation
		await mockBillingStatus(page, {
			hasAccess: true,
			isTrialing: true,
			daysLeftInTrial: 12,
			requiresUpgrade: false,
			planName: "NearIRM Pro",
			status: "trialing",
			periodEnd: null,
		});

		// Mock owner-specific status with fuller response
		await page.route(
			"**/api/trpc/billing.getOwnerStatus*",
			async (route) => {
				await route.fulfill({
					status: 200,
					contentType: "application/json",
					body: JSON.stringify([
						{
							result: {
								data: {
									hasAccess: true,
									isTrialing: true,
									daysLeftInTrial: 12,
									requiresUpgrade: false,
									isCanceled: false,
									canceledAt: null,
									cancelAtPeriodEnd: false,
									planName: "NearIRM Pro",
									subscription: {
										status: "trialing",
										plan: "monthly",
										trialEnd: new Date(
											Date.now() + 12 * 24 * 60 * 60 * 1000,
										).toISOString(),
										periodEnd: null,
										periodStart: null,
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
			},
		);

		// Navigate to settings page
		await page.goto("/dashboard/settings");

		// Assert trial status banner is visible (from SubscriptionStatusBanner)
		await expect(page.getByText("Free Trial").first()).toBeVisible();

		// Assert trial text is visible in banner
		await expect(page.getByText(/trial/i).first()).toBeVisible();

		// Assert plan name is visible (in PlanSelectionCard)
		await expect(page.getByText("NearIRM Pro").first()).toBeVisible();
	});

	test("settings page shows Subscribe Now button during trial", async ({
		page,
	}) => {
		// Mock billing status as trialing
		await mockBillingStatus(page, {
			hasAccess: true,
			isTrialing: true,
			daysLeftInTrial: 12,
			requiresUpgrade: false,
			planName: "NearIRM Pro",
			status: "trialing",
			periodEnd: null,
		});

		await page.route(
			"**/api/trpc/billing.getOwnerStatus*",
			async (route) => {
				await route.fulfill({
					status: 200,
					contentType: "application/json",
					body: JSON.stringify([
						{
							result: {
								data: {
									hasAccess: true,
									isTrialing: true,
									daysLeftInTrial: 12,
									requiresUpgrade: false,
									isCanceled: false,
									canceledAt: null,
									cancelAtPeriodEnd: false,
									planName: "NearIRM Pro",
									subscription: {
										status: "trialing",
										plan: "monthly",
										trialEnd: new Date(
											Date.now() + 12 * 24 * 60 * 60 * 1000,
										).toISOString(),
										periodEnd: null,
										periodStart: null,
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
			},
		);

		// Navigate to settings page
		await page.goto("/dashboard/settings");

		// Assert Subscribe Now button is visible
		await expect(
			page.getByRole("button", { name: /subscribe now/i }).first(),
		).toBeVisible();

		// Assert subscription call-to-action text is visible
		await expect(
			page.getByText(/subscribe to continue after trial/i).first(),
		).toBeVisible();
	});

	test("settings page shows active subscription status", async ({ page }) => {
		// Mock billing status as active
		const periodEndDate = new Date(Date.now() + 23 * 24 * 60 * 60 * 1000);
		await mockBillingStatus(page, {
			hasAccess: true,
			isTrialing: false,
			daysLeftInTrial: null,
			requiresUpgrade: false,
			planName: "NearIRM Pro",
			status: "active",
			periodEnd: periodEndDate.toISOString(),
		});

		// Mock owner status with active subscription
		await page.route(
			"**/api/trpc/billing.getOwnerStatus*",
			async (route) => {
				const periodStart = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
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
										periodEnd: periodEndDate.toISOString(),
										periodStart: periodStart.toISOString(),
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
			},
		);

		// Navigate to settings page
		await page.goto("/dashboard/settings");

		// Assert Active Subscription banner is visible
		await expect(page.getByText("Active Subscription").first()).toBeVisible();

		// Assert "current plan" badge or text is visible
		await expect(page.getByText(/current plan/i).first()).toBeVisible();
	});
});
