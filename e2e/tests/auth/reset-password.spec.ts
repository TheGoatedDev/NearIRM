/**
 * Reset password flow E2E tests.
 *
 * Tests the password reset completion process including:
 * - Missing token handling
 * - Form display with valid token
 * - Password mismatch validation
 * - Password length validation
 * - Successful password reset
 */

import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import {
	cleanupTestUser,
	createTestUser,
	createVerificationToken,
} from "../../utils/auth-helpers";
import {
	generateAuthTestCredentials,
	generateWeakPassword,
} from "../../utils/test-data";

test.describe("Reset Password Flow", () => {
	test("shows invalid link message when token is missing", async ({ page }) => {
		await page.goto("/auth/reset-password");

		// Should show "Invalid link" message
		await expect(page.getByText("Invalid link")).toBeVisible();
		await expect(page.locator("body")).toContainText("invalid or has expired");

		// Should have link to request new reset
		await expect(page.locator('a[href="/auth/forgot-password"]')).toBeVisible();
	});

	test("displays reset form with valid token", async ({ page }) => {
		const credentials = generateAuthTestCredentials("reset-form");

		// Create verified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		// Create password reset token directly in database
		const token = await createVerificationToken(
			credentials.email,
			"password-reset",
		);
		expect(token).toBeTruthy();

		// Navigate to reset page with token
		await page.goto(`/auth/reset-password?token=${encodeURIComponent(token)}`);

		// Verify form elements
		await expect(page.getByText("Reset your password")).toBeVisible();
		await expect(page.locator(authSelectors.passwordInput)).toBeVisible();
		await expect(
			page.locator(authSelectors.confirmPasswordInput),
		).toBeVisible();
		await expect(page.locator(authSelectors.submitButton)).toContainText(
			"Reset password",
		);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("shows error when passwords do not match", async ({ page }) => {
		const credentials = generateAuthTestCredentials("reset-mismatch");

		// Create user and get reset token
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		// Create password reset token directly
		const token = await createVerificationToken(
			credentials.email,
			"password-reset",
		);
		await page.goto(`/auth/reset-password?token=${encodeURIComponent(token)}`);

		// Fill mismatched passwords
		await page.fill(authSelectors.passwordInput, "NewPassword123!");
		await page.fill(
			authSelectors.confirmPasswordInput,
			"DifferentPassword123!",
		);

		// Submit
		await page.click(authSelectors.submitButton);

		// Should show error
		await expect(page.locator(authSelectors.errorMessage)).toContainText(
			"Passwords do not match",
		);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("shows error when password is too short", async ({ page }) => {
		const credentials = generateAuthTestCredentials("reset-short");

		// Create user and get reset token
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		// Create password reset token directly
		const token = await createVerificationToken(
			credentials.email,
			"password-reset",
		);
		await page.goto(`/auth/reset-password?token=${encodeURIComponent(token)}`);

		// Fill short password
		const weakPassword = generateWeakPassword();
		await page.fill(authSelectors.passwordInput, weakPassword);
		await page.fill(authSelectors.confirmPasswordInput, weakPassword);

		// Submit
		await page.click(authSelectors.submitButton);

		// Should show error
		await expect(page.locator(authSelectors.errorMessage)).toContainText(
			"at least 8 characters",
		);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("successfully resets password and can sign in", async ({ page }) => {
		const credentials = generateAuthTestCredentials("reset-success");
		const newPassword = "NewSecurePassword123!";

		// Create user and get reset token
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		// Create password reset token directly
		const token = await createVerificationToken(
			credentials.email,
			"password-reset",
		);
		await page.goto(`/auth/reset-password?token=${encodeURIComponent(token)}`);

		// Fill new password
		await page.fill(authSelectors.passwordInput, newPassword);
		await page.fill(authSelectors.confirmPasswordInput, newPassword);

		// Submit
		await page.click(authSelectors.submitButton);

		// Should show success message
		await expect(page.getByText("Password reset")).toBeVisible();
		await expect(page.locator(authSelectors.successMessage)).toBeVisible();

		// Click sign in button
		await page.click('button:has-text("Sign in")');

		// Should be on login page
		await expect(page).toHaveURL("/login");

		// Sign in with new password
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, newPassword);
		await page.click(authSelectors.submitButton);

		// Should redirect to dashboard
		await page.waitForURL("**/dashboard**", { timeout: 10000 });

		// Clean up
		await cleanupTestUser(credentials.email);
	});
});
