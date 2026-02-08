/**
 * Session persistence E2E tests.
 *
 * Tests that authenticated users maintain their session across page navigations
 * and page reloads (AUTH-07).
 *
 * Uses the authenticated fixture which provides worker-scoped storageState with
 * an active session cookie from Better Auth. The fixture handles login automatically,
 * so no manual login is needed in test bodies.
 */

import { expect, test } from "../../fixtures/authenticated";

test.describe("Session Persistence", () => {
	test("session persists across dashboard page navigations", async ({
		page,
	}) => {
		// Navigate to dashboard
		await page.goto("/dashboard");

		// Should not redirect to login
		await expect(page).toHaveURL(/\/dashboard/);

		// Navigate to settings
		await page.goto("/dashboard/settings");

		// Should not redirect to login
		await expect(page).toHaveURL(/\/dashboard\/settings/);

		// Navigate to teams
		await page.goto("/dashboard/teams");

		// Should not redirect to login
		await expect(page).toHaveURL(/\/dashboard\/teams/);

		// All navigations succeeded without redirect, proving session persisted
	});

	test("session persists after page reload", async ({ page }) => {
		// Navigate to dashboard
		await page.goto("/dashboard");

		// Should not redirect to login
		await expect(page).toHaveURL(/\/dashboard/);

		// Reload the page
		await page.reload();

		// Should still be on dashboard (not redirected to login)
		await expect(page).toHaveURL(/\/dashboard/);
	});

	test("authenticated user sees dashboard content", async ({ page }) => {
		// Navigate to dashboard
		await page.goto("/dashboard");

		// Should see the authenticated layout navigation
		// The dashboard layout renders AuthenticatedLayoutClient which includes navigation
		await expect(page.getByRole("navigation")).toBeVisible();

		// Should not see login page elements
		await expect(page.getByText("Sign in")).not.toBeVisible();
	});
});
