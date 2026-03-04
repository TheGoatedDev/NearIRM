import { expect, test } from "../../../fixtures/org-context";
import { setupTrpcMocks } from "../../../utils/route-helpers";

test.describe("Subscription Banner", () => {
	test("trial banner displays on all dashboard pages", async ({
		page,
		orgContext: _org,
	}) => {
		await setupTrpcMocks(page, {
			"billing.getStatus": {
				hasAccess: true,
				isTrialing: true,
				daysLeftInTrial: 10,
				requiresUpgrade: false,
				planName: "NearIRM Pro",
				status: "trialing",
				periodEnd: null,
			},
			"billing.syncSubscription": {
				success: true,
				status: "trialing",
				plan: "monthly",
				message: "Subscription synced",
			},
		});

		const dashboardPages = [
			"/dashboard",
			"/dashboard/alerts",
			"/dashboard/policies",
			"/dashboard/schedules",
			"/dashboard/teams",
			"/dashboard/settings",
		];

		for (const pageUrl of dashboardPages) {
			await page.goto(pageUrl);
			await page.waitForLoadState("networkidle");

			// Assert trial banner is visible with days remaining
			await expect(page.getByText(/trial.*\d+.*day/i).first()).toBeVisible({
				timeout: 10000,
			});
		}
	});

	test("active subscription hides banner on dashboard", async ({
		page,
		orgContext: _org,
	}) => {
		await setupTrpcMocks(page, {
			"billing.getStatus": {
				hasAccess: true,
				isTrialing: false,
				daysLeftInTrial: null,
				requiresUpgrade: false,
				planName: "NearIRM Pro",
				status: "active",
				periodEnd: new Date(
					Date.now() + 23 * 24 * 60 * 60 * 1000,
				).toISOString(),
			},
			"billing.syncSubscription": {
				success: true,
				status: "active",
				plan: "monthly",
				message: "Subscription synced",
			},
		});

		await page.goto("/dashboard");

		// Assert banner is NOT visible (active subscriptions don't show banner)
		await expect(page.getByText(/trial.*day/i)).not.toBeVisible();

		// Assert no read-only mode text
		await expect(page.getByText(/read-only mode/i)).not.toBeVisible();
	});

	test("canceled subscription shows ending date banner on dashboard", async ({
		page,
		orgContext: _org,
	}) => {
		await setupTrpcMocks(page, {
			"billing.getStatus": {
				hasAccess: true,
				isTrialing: false,
				daysLeftInTrial: null,
				requiresUpgrade: false,
				planName: "NearIRM Pro",
				status: "canceled",
				periodEnd: new Date(
					Date.now() + 15 * 24 * 60 * 60 * 1000,
				).toISOString(),
			},
			"billing.syncSubscription": {
				success: true,
				status: "canceled",
				plan: "monthly",
				message: "Subscription synced",
			},
		});

		await page.goto("/dashboard");

		// Assert canceled banner is visible with ending date
		await expect(page.getByText(/subscription ending/i).first()).toBeVisible();
	});

	test("expired subscription shows read-only mode banner", async ({
		page,
		orgContext: _org,
	}) => {
		await setupTrpcMocks(page, {
			"billing.getStatus": {
				hasAccess: false,
				isTrialing: false,
				daysLeftInTrial: null,
				requiresUpgrade: true,
				planName: "NearIRM Pro",
				status: null,
				periodEnd: null,
			},
			"billing.syncSubscription": {
				success: true,
				status: null,
				plan: null,
				message: "Subscription synced",
			},
		});

		await page.goto("/dashboard");

		// Assert read-only mode banner is visible
		await expect(page.getByText(/read-only mode/i).first()).toBeVisible();
	});
});
