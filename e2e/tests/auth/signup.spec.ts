/**
 * Signup flow E2E tests.
 *
 * Tests the email/password signup process including:
 * - Form display and validation
 * - Password mismatch handling
 * - Password length validation
 * - Successful signup with redirect to verify-email
 * - Duplicate email handling
 */

import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import { cleanupTestUser, createTestUser } from "../../utils/auth-helpers";
import {
	generateAuthTestCredentials,
	generateWeakPassword,
} from "../../utils/test-data";

test.describe("Signup Flow", () => {
	test("displays signup form when clicking Sign up", async ({ page }) => {
		await page.goto("/auth");

		// Start on signin mode, click to switch to signup
		await page.click(authSelectors.signUpLink);

		// Verify signup form elements are visible
		await expect(page.locator(authSelectors.nameInput)).toBeVisible();
		await expect(page.locator(authSelectors.emailInput)).toBeVisible();
		await expect(page.locator(authSelectors.passwordInput)).toBeVisible();
		await expect(
			page.locator(authSelectors.confirmPasswordInput),
		).toBeVisible();
		await expect(page.locator(authSelectors.submitButton)).toBeVisible();

		// Verify the card title shows "Create an account"
		await expect(page.getByText("Create an account")).toBeVisible();
	});

	test("shows error when passwords do not match", async ({ page }) => {
		await page.goto("/auth");
		await page.click(authSelectors.signUpLink);

		// Fill form with mismatched passwords
		const credentials = generateAuthTestCredentials();
		await page.fill(authSelectors.nameInput, credentials.name);
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, credentials.password);
		await page.fill(
			authSelectors.confirmPasswordInput,
			"DifferentPassword123!",
		);

		// Submit and expect error
		await page.click(authSelectors.submitButton);

		// Check for error message
		await expect(page.locator(authSelectors.errorMessage)).toContainText(
			"Passwords do not match",
		);
	});

	test("shows error when password is too short", async ({ page }) => {
		await page.goto("/auth");
		await page.click(authSelectors.signUpLink);

		// Fill form with short password
		const credentials = generateAuthTestCredentials();
		const weakPassword = generateWeakPassword();

		await page.fill(authSelectors.nameInput, credentials.name);
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, weakPassword);
		await page.fill(authSelectors.confirmPasswordInput, weakPassword);

		// Submit and expect error
		await page.click(authSelectors.submitButton);

		// Check for error message about password length
		await expect(page.locator(authSelectors.errorMessage)).toContainText(
			"at least 8 characters",
		);
	});

	test("successful signup redirects to verify-email page", async ({ page }) => {
		const credentials = generateAuthTestCredentials("signup-test");

		// Clean up any existing user with this email
		await cleanupTestUser(credentials.email);

		await page.goto("/auth");
		await page.click(authSelectors.signUpLink);

		// Fill form with valid data
		await page.fill(authSelectors.nameInput, credentials.name);
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, credentials.password);
		await page.fill(authSelectors.confirmPasswordInput, credentials.password);

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should redirect to verify-email page
		await expect(page).toHaveURL(/\/auth\/verify-email/);

		// The email should be shown on the verify page
		await expect(page.locator("body")).toContainText(credentials.email);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("shows error when signing up with existing email", async ({ page }) => {
		const credentials = generateAuthTestCredentials("duplicate-test");

		// Create a verified user first
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		await page.goto("/auth");
		await page.click(authSelectors.signUpLink);

		// Try to sign up with the same email
		await page.fill(authSelectors.nameInput, credentials.name);
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.fill(authSelectors.passwordInput, credentials.password);
		await page.fill(authSelectors.confirmPasswordInput, credentials.password);

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should show an error about existing email
		// Better Auth typically returns "User already exists" or similar
		await expect(page.locator(authSelectors.errorMessage)).toBeVisible();

		// Clean up
		await cleanupTestUser(credentials.email);
	});
});
