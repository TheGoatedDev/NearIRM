/**
 * Magic link authentication flow E2E tests.
 *
 * Tests the passwordless magic link signin process including:
 * - Mode switching from password to magic link
 * - Sending magic link email
 * - Verifying magic link token
 * - Switching back to password mode
 */

import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import {
	buildVerificationUrl,
	cleanupTestUser,
	createTestUser,
	createVerificationToken,
} from "../../utils/auth-helpers";
import { generateAuthTestCredentials } from "../../utils/test-data";

test.describe("Magic Link Flow", () => {
	test("can switch to magic link mode", async ({ page }) => {
		await page.goto("/login");

		// Click to switch to magic link mode
		await page.click(authSelectors.magicLinkButton);

		// Verify magic link form elements
		await expect(page.getByText("Sign in with magic link")).toBeVisible();
		await expect(page.locator(authSelectors.emailInput)).toBeVisible();

		// Name field should be visible (optional for new users)
		await expect(page.locator(authSelectors.nameInput)).toBeVisible();

		// Password fields should NOT be visible
		await expect(page.locator(authSelectors.passwordInput)).not.toBeVisible();

		// Should have button to switch back to password
		await expect(page.locator(authSelectors.passwordButton)).toBeVisible();
	});

	test("sends magic link and shows check email screen", async ({ page }) => {
		const credentials = generateAuthTestCredentials("magic-send");

		// Create existing user (magic link works for existing users too)
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		await page.goto("/login");
		await page.click(authSelectors.magicLinkButton);

		// Fill email
		await page.fill(authSelectors.emailInput, credentials.email);

		// Submit form
		await page.click(authSelectors.submitButton);

		// Should show "Check your email" screen
		await expect(page.getByText("Check your email")).toBeVisible();
		await expect(page.locator("body")).toContainText(credentials.email);
		await expect(page.locator("body")).toContainText("magic link");

		// Should have "Send another link" button
		await expect(page.locator(authSelectors.sendAnotherLink)).toBeVisible();

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("successfully authenticates with magic link", async ({
		page,
		baseURL,
	}) => {
		const credentials = generateAuthTestCredentials("magic-verify");

		// Create existing verified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			true,
		);

		// Create magic link token directly in database
		const token = await createVerificationToken(
			credentials.email,
			"magic-link",
		);
		expect(token).toBeTruthy();

		// Build and navigate to magic link URL
		const magicUrl = buildVerificationUrl(
			baseURL ?? "http://localhost:3000",
			token,
			"magic-link",
		);
		await page.goto(magicUrl);

		// Should authenticate and redirect to dashboard
		await page.waitForURL("**/dashboard**", { timeout: 10000 });
		await expect(page).toHaveURL(/\/dashboard/);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("can switch back to password mode", async ({ page }) => {
		await page.goto("/login");

		// Switch to magic link mode
		await page.click(authSelectors.magicLinkButton);
		await expect(page.getByText("Sign in with magic link")).toBeVisible();

		// Switch back to password mode
		await page.click(authSelectors.passwordButton);

		// Verify we're back on password form
		await expect(page.getByText("Sign in").first()).toBeVisible();
		await expect(page.locator(authSelectors.passwordInput)).toBeVisible();
		await expect(page.locator(authSelectors.nameInput)).not.toBeVisible();
	});
});
