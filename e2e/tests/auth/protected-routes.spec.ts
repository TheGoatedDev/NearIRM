/**
 * Protected route redirect E2E tests.
 *
 * Tests that unauthenticated users are correctly redirected to the login page
 * when attempting to access protected routes (AUTH-06).
 *
 * Uses the unauthenticated fixture which provides empty storageState with no
 * session cookies. The redirect logic is handled by the dashboard layout server
 * component which calls getSession() and redirect('/login') when no session exists.
 */

import { expect, test } from "../../fixtures/unauthenticated";

test.describe("Protected Route Redirects", () => {
	test("unauthenticated user redirects from /dashboard to /login", async ({
		page,
	}) => {
		// Navigate to protected dashboard route
		await page.goto("/dashboard");

		// Should redirect to login page
		await expect(page).toHaveURL(/\/login/);

		// Verify login form is visible (email input confirms login page loaded)
		await expect(page.getByLabel("Email")).toBeVisible();
	});

	test("unauthenticated user redirects from /dashboard/settings to /login", async ({
		page,
	}) => {
		// Navigate to nested protected route
		await page.goto("/dashboard/settings");

		// Should redirect to login page
		await expect(page).toHaveURL(/\/login/);

		// Verify login form is visible
		await expect(page.getByLabel("Email")).toBeVisible();
	});

	test("unauthenticated user redirects from /dashboard/teams to /login", async ({
		page,
	}) => {
		// Navigate to another nested protected route
		await page.goto("/dashboard/teams");

		// Should redirect to login page
		await expect(page).toHaveURL(/\/login/);

		// Verify login form is visible
		await expect(page.getByLabel("Email")).toBeVisible();
	});

	test("unauthenticated user can access public marketing pages", async ({
		page,
	}) => {
		// Navigate to public marketing page
		await page.goto("/features");

		// Should NOT redirect to login
		await expect(page).not.toHaveURL(/\/login/);

		// Verify features page content is visible
		await expect(
			page.getByRole("heading", {
				name: "Everything you need for reliable on-call",
			}),
		).toBeVisible();
	});
});
