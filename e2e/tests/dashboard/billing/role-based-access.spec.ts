import { and, eq } from "drizzle-orm";
import { member as memberTable } from "../../../../src/server/db/schema/better-auth";
import { expect, test } from "../../../fixtures/org-context";
import { getTestDb } from "../../../utils/db-helpers";
import { setupTrpcMocks } from "../../../utils/route-helpers";

test.describe("Role-based Billing Access", () => {
	// Change user role to "member" before each test to simulate non-owner view
	test.beforeEach(async ({ orgContext }) => {
		const db = await getTestDb();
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
				plan: null,
				message: "Subscription synced",
			},
		});

		await page.goto("/dashboard/settings/billing");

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

		await page.goto("/dashboard/settings/billing");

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

		await page.goto("/dashboard/settings/billing");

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
