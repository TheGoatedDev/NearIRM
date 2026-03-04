/**
 * Signin flow E2E tests.
 *
 * Tests the email/password signin process including:
 * - Form display
 * - Successful signin with verified user
 * - Invalid credentials handling
 * - Unverified user redirect
 * - Forgot password link
 */

import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import { cleanupTestUser, createTestUser } from "../../utils/auth-helpers";
import { generateAuthTestCredentials } from "../../utils/test-data";

test.describe("Signin Flow", () => {
	test("displays signin form on login page", async ({ page }) => {
		await page.goto("/login");

		// Verify signin form elements are visible (default mode)
		await expect(page.locator(authSelectors.emailInput)).toBeVisible();
		await expect(page.locator(authSelectors.passwordInput)).toBeVisible();
		await expect(page.locator(authSelectors.submitButton)).toBeVisible();

		// Name and confirm password should NOT be visible in signin mode
		await expect(page.locator(authSelectors.nameInput)).not.toBeVisible();
		await expect(
			page.locator(authSelectors.confirmPasswordInput),
		).not.toBeVisible();

		// Verify the card title shows "Sign in"
		await expect(page.getByText("Sign in").first()).toBeVisible();
	});

	test("successful signin redirects to dashboard", async ({ page }) => {
		const credentials = generateAuthTestCredentials("signin-success");

		// Create verified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		await page.goto("/login");

		// Fill signin form
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, credentials.password);

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should redirect to dashboard
		await page.waitForURL("**/dashboard**", { timeout: 10000 });
		await expect(page).toHaveURL(/\/dashboard/);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("shows error for invalid credentials", async ({ page }) => {
		const credentials = generateAuthTestCredentials("signin-invalid");

		// Create verified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		await page.goto("/login");

		// Fill form with wrong password
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, "WrongPassword123!");

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should show error message
		await expect(page.locator(authSelectors.errorMessage)).toBeVisible();

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("redirects unverified user to verify-email page", async ({ page }) => {
		const credentials = generateAuthTestCredentials("signin-unverified");

		// Create unverified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			false,
		);

		await page.goto("/login");

		// Fill signin form
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, credentials.password);

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should redirect to verify-email page or show error about verification
		// Better Auth either redirects or shows an error message
		// Wait for either redirect or error to appear
		await Promise.race([
			page
				.waitForURL("**/auth/verify-email**", { timeout: 5000 })
				.catch(() => null),
			page
				.waitForSelector(authSelectors.errorMessage, { timeout: 5000 })
				.catch(() => null),
		]);

		const url = page.url();
		const hasVerifyRedirect = url.includes("/auth/verify-email");

		// Check for error message containing verify-related text
		let hasVerifyError = false;
		const errorElement = page.locator(authSelectors.errorMessage);
		if (await errorElement.isVisible().catch(() => false)) {
			const errorText = (await errorElement.textContent()) ?? "";
			hasVerifyError =
				errorText.toLowerCase().includes("verify") ||
				errorText.toLowerCase().includes("verified") ||
				errorText.toLowerCase().includes("email not verified");
		}

		expect(hasVerifyRedirect || hasVerifyError).toBe(true);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("forgot password link is visible and navigates correctly", async ({
		page,
	}) => {
		await page.goto("/login");

		// Verify forgot password link is visible
		await expect(page.locator(authSelectors.forgotPasswordLink)).toBeVisible();

		// Click the link
		await page.click(authSelectors.forgotPasswordLink);

		// Should navigate to forgot-password page
		await expect(page).toHaveURL("/auth/forgot-password");
		await expect(page.getByText("Forgot password?")).toBeVisible();
	});
});
