import { and, eq } from "drizzle-orm";
import { test, expect } from "../../../fixtures/org-context";
import { member as memberTable } from "../../../../src/server/db/schema/better-auth";
import { getTestDb } from "../../../utils/db-helpers";

test.describe("Role-based Billing Access", () => {
	// Change user role to "member" before each test to simulate non-owner view
	test.beforeEach(async ({ orgContext }) => {
		const db = await getTestDb();
		// Change the user's role from owner to member for non-owner tests
		await db
			.update(memberTable)
			.set({ role: "member" })
			.where(
				and(
					eq(memberTable.organizationId, orgContext.orgId),
					eq(memberTable.userId, orgContext.userId),
				),
			);
	});

	// Restore owner role after each test for cleanup
	test.afterEach(async ({ orgContext }) => {
		const db = await getTestDb();
		// Restore owner role for cleanup
		await db
			.update(memberTable)
			.set({ role: "owner" })
			.where(
				and(
					eq(memberTable.organizationId, orgContext.orgId),
					eq(memberTable.userId, orgContext.userId),
				),
			);
	});

	test("non-owner sees plan name and trial status", async ({ page }) => {
		// Mock billing.getStatus for non-owner with trialing data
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

		// Mock syncSubscription to prevent errors
		await page.route("**/api/trpc/billing.syncSubscription*", async (route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([
					{
						result: {
							data: {
								success: true,
								status: "trialing",
								plan: null,
								message: "Subscription synced",
							},
						},
					},
				]),
			});
		});

		// Navigate to settings page
		await page.goto("/dashboard/settings");

		// Assert: plan name is visible in simple status card
		await expect(page.getByText("NearIRM Pro").first()).toBeVisible();

		// Assert: trial days display is visible
		await expect(page.getByText(/trial.*10.*day/i).first()).toBeVisible();

		// Assert: admin prompt is visible
		await expect(
			page.getByText(/ask your organisation admin to subscribe/i).first(),
		).toBeVisible();
	});

	test("non-owner sees active status without management buttons", async ({
		page,
	}) => {
		// Mock billing.getStatus for non-owner with active data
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

		// Navigate to settings page
		await page.goto("/dashboard/settings");

		// Assert: plan name is visible
		await expect(page.getByText("NearIRM Pro").first()).toBeVisible();

		// Assert: Active status is visible in simple card
		await expect(page.getByText("Active").first()).toBeVisible();

		// Assert: management buttons are NOT visible (non-owner doesn't see these)
		await expect(
			page.getByRole("button", { name: /subscribe now/i }),
		).not.toBeVisible();
		await expect(
			page.getByRole("button", { name: /manage billing/i }),
		).not.toBeVisible();
		await expect(
			page.getByRole("button", { name: /cancel subscription/i }),
		).not.toBeVisible();
		await expect(
			page.getByRole("button", { name: /switch to yearly/i }),
		).not.toBeVisible();
	});

	test("non-owner sees expired status with admin prompt", async ({ page }) => {
		// Mock billing.getStatus for non-owner with expired/requiresUpgrade data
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
		await page.route("**/api/trpc/billing.syncSubscription*", async (route) => {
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
		});

		// Navigate to settings page
		await page.goto("/dashboard/settings");

		// Assert: plan name is visible
		await expect(page.getByText("NearIRM Pro").first()).toBeVisible();

		// Assert: Expired status is visible
		await expect(page.getByText("Expired").first()).toBeVisible();

		// Assert: admin prompt is visible for expired state
		await expect(
			page.getByText(/ask your organisation admin to subscribe/i).first(),
		).toBeVisible();
	});
});
