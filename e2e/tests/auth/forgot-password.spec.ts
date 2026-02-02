/**
 * Forgot password flow E2E tests.
 *
 * Tests the password reset request process including:
 * - Form display
 * - Successful reset email request
 * - Non-existent email handling (security: same success message)
 * - Send another link functionality
 */

import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import { cleanupTestUser, createTestUser } from "../../utils/auth-helpers";
import {
	generateAuthTestCredentials,
	generateTestEmail,
} from "../../utils/test-data";

test.describe("Forgot Password Flow", () => {
	test("displays forgot password form", async ({ page }) => {
		await page.goto("/auth/forgot-password");

		// Verify form elements
		await expect(page.locator("[class*='font-semibold'], h2")).toContainText(
			"Forgot password",
		);
		await expect(page.locator(authSelectors.emailInput)).toBeVisible();
		await expect(page.locator(authSelectors.submitButton)).toBeVisible();
		await expect(page.locator(authSelectors.submitButton)).toContainText(
			"Send reset link",
		);
	});

	test("sends reset email for existing user", async ({ page }) => {
		const credentials = generateAuthTestCredentials("forgot-success");

		// Create verified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		await page.goto("/auth/forgot-password");

		// Fill email
		await page.fill(authSelectors.emailInput, credentials.email);

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should show success message
		await expect(page.locator("[class*='font-semibold'], h2")).toContainText(
			"Check your email",
		);
		await expect(page.locator("body")).toContainText(credentials.email);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("shows success for non-existent email (security)", async ({ page }) => {
		// Security best practice: Don't reveal whether email exists
		const nonExistentEmail = generateTestEmail("nonexistent");

		await page.goto("/auth/forgot-password");

		// Fill non-existent email
		await page.fill(authSelectors.emailInput, nonExistentEmail);

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should still show success message (for security)
		// This prevents email enumeration attacks
		await expect(page.locator("[class*='font-semibold'], h2")).toContainText(
			"Check your email",
		);
	});

	test("can send another reset link", async ({ page }) => {
		const credentials = generateAuthTestCredentials("forgot-another");

		// Create verified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		await page.goto("/auth/forgot-password");

		// First request
		await page.fill(authSelectors.emailInput, credentials.email);
		await page.click(authSelectors.submitButton);

		// Wait for success screen
		await expect(page.locator("[class*='font-semibold'], h2")).toContainText(
			"Check your email",
		);

		// Click "Send another link"
		await page.click(authSelectors.sendAnotherLink);

		// Should return to the form
		await expect(page.locator("[class*='font-semibold'], h2")).toContainText(
			"Forgot password",
		);
		await expect(page.locator(authSelectors.emailInput)).toBeVisible();

		// Email field should be empty after reset
		const emailValue = await page
			.locator(authSelectors.emailInput)
			.inputValue();
		expect(emailValue).toBe("");

		// Clean up
		await cleanupTestUser(credentials.email);
	});
});
