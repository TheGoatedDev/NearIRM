import { expect, test } from "../../../fixtures/org-context";

test.describe("Subscription Banner", () => {
	test("trial banner displays on all dashboard pages", async ({ page }) => {
		// Mock billing status as trialing (set route once, persists across navigations)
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
								daysLeftInTrial: 10,
								requiresUpgrade: false,
								planName: "NearIRM Pro",
								status: "trialing",
								periodEnd: null,
							},
						},
					},
				]),
			});
		});

		// Mock syncSubscription mutation to prevent real Polar API calls
		await page.route(
			"**/api/trpc/billing.syncSubscription*",
			async (route) => {
				await route.fulfill({
					status: 200,
					contentType: "application/json",
					body: JSON.stringify([
						{
							result: {
								data: {
									success: true,
									status: "trialing",
									plan: "monthly",
									message: "Subscription synced",
								},
							},
						},
					]),
				});
			},
		);

		// Test banner visibility on all dashboard pages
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

			// Assert trial banner is visible with days remaining
			await expect(
				page.getByText(/trial.*\d+.*day/i).first(),
			).toBeVisible();
		}
	});

	test("active subscription hides banner on dashboard", async ({ page }) => {
		// Mock billing status as active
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
								periodEnd: new Date(
									Date.now() + 23 * 24 * 60 * 60 * 1000,
								).toISOString(),
							},
						},
					},
				]),
			});
		});

		// Mock syncSubscription
		await page.route(
			"**/api/trpc/billing.syncSubscription*",
			async (route) => {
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
			},
		);

		// Navigate to dashboard
		await page.goto("/dashboard");

		// Assert banner is NOT visible (active subscriptions don't show banner)
		await expect(page.getByText(/trial.*day/i)).not.toBeVisible();

		// Assert no read-only mode text
		await expect(page.getByText(/read-only mode/i)).not.toBeVisible();
	});

	test("canceled subscription shows ending date banner on dashboard", async ({
		page,
	}) => {
		// Mock billing status as canceled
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
								status: "canceled",
								periodEnd: new Date(
									Date.now() + 15 * 24 * 60 * 60 * 1000,
								).toISOString(),
							},
						},
					},
				]),
			});
		});

		// Mock syncSubscription
		await page.route(
			"**/api/trpc/billing.syncSubscription*",
			async (route) => {
				await route.fulfill({
					status: 200,
					contentType: "application/json",
					body: JSON.stringify([
						{
							result: {
								data: {
									success: true,
									status: "canceled",
									plan: "monthly",
									message: "Subscription synced",
								},
							},
						},
					]),
				});
			},
		);

		// Navigate to dashboard
		await page.goto("/dashboard");

		// Assert canceled banner is visible with ending date
		await expect(page.getByText(/subscription ending/i).first()).toBeVisible();
	});

	test("expired subscription shows read-only mode banner", async ({
		page,
	}) => {
		// Mock billing status as expired (no access, requires upgrade)
		await page.route("**/api/trpc/billing.getStatus*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
								hasAccess: false,
								isTrialing: false,
								daysLeftInTrial: null,
								requiresUpgrade: true,
								planName: "NearIRM Pro",
								status: null,
								periodEnd: null,
							},
						},
					},
				]),
			});
		});

		// Mock syncSubscription
		await page.route(
			"**/api/trpc/billing.syncSubscription*",
			async (route) => {
				await route.fulfill({
					status: 200,
					contentType: "application/json",
					body: JSON.stringify([
						{
							result: {
								data: {
									success: true,
									status: null,
									plan: null,
									message: "Subscription synced",
								},
							},
						},
					]),
				});
			},
		);

		// Navigate to dashboard
		await page.goto("/dashboard");

		// Assert read-only mode banner is visible
		await expect(page.getByText(/read-only mode/i).first()).toBeVisible();
	});
});
