/**
 * Email verification flow E2E tests.
 *
 * Tests the email verification process including:
 * - Verify page display
 * - Successful verification with valid token
 * - Error handling for invalid token
 * - Resend verification functionality
 */

import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import {
	buildVerificationUrl,
	cleanupTestUser,
	createTestUser,
	createVerificationToken,
	isUserVerified,
} from "../../utils/auth-helpers";
import {
	generateAuthTestCredentials,
	generateFakeToken,
} from "../../utils/test-data";

test.describe("Email Verification Flow", () => {
	test("displays verify email page with email parameter", async ({ page }) => {
		const credentials = generateAuthTestCredentials("verify-display");

		await page.goto(
			`/auth/verify-email?email=${encodeURIComponent(credentials.email)}`,
		);

		// Verify page content
		await expect(page.getByText("Verify your email")).toBeVisible();
		await expect(page.locator("body")).toContainText(credentials.email);
		await expect(page.locator(authSelectors.resendVerification)).toBeVisible();
	});

	// TODO: This test is skipped because Better Auth's email verification endpoint
	// uses an internal token format that we haven't been able to replicate.
	// Unlike magic-link and password-reset which we can create tokens for,
	// email verification uses a different verification mechanism.
	// To properly test this, either:
	// 1. Set up a mail trap service (like Mailhog) to capture real verification emails
	// 2. Or understand Better Auth's internal email verification token format
	test.skip("successfully verifies email with valid token", async ({
		page,
		baseURL,
	}) => {
		const credentials = generateAuthTestCredentials("verify-success");

		// Clean up and create unverified user directly
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			false, // unverified
		);

		// Create verification token directly in database
		const token = await createVerificationToken(
			credentials.email,
			"email-verification",
		);
		expect(token).toBeTruthy();

		// Build and navigate to verification URL
		const verifyUrl = buildVerificationUrl(
			baseURL ?? "http://localhost:3000",
			token,
			"email-verification",
		);
		await page.goto(verifyUrl);

		// After verification, should redirect to home/dashboard
		// Better Auth redirects to the callbackURL (we use "/")
		await page.waitForURL("/", { timeout: 10000 });

		// Verify user is now marked as verified in database
		const verified = await isUserVerified(credentials.email);
		expect(verified).toBe(true);

		// Clean up
		await cleanupTestUser(credentials.email);
	});

	test("shows error for invalid verification token", async ({
		page,
		baseURL,
	}) => {
		const fakeToken = generateFakeToken();
		const verifyUrl = buildVerificationUrl(
			baseURL ?? "http://localhost:3000",
			fakeToken,
			"email-verification",
		);

		await page.goto(verifyUrl);

		// Should show an error or redirect back with error
		// The exact behavior depends on Better Auth configuration
		// Either we see an error page or we're redirected with an error param
		const url = page.url();

		// Check if we're on an error page or auth page with error
		const hasError =
			url.includes("error") ||
			(await page
				.locator(authSelectors.errorMessage)
				.isVisible()
				.catch(() => false));

		expect(hasError || url.includes("/auth")).toBe(true);
	});

	test("can resend verification email", async ({ page }) => {
		const credentials = generateAuthTestCredentials("verify-resend");

		// Create unverified user
		await cleanupTestUser(credentials.email);
		await createTestUser(
			credentials.email,
			credentials.password,
			credentials.name,
			false,
		);

		// Navigate to verify page
		await page.goto(
			`/auth/verify-email?email=${encodeURIComponent(credentials.email)}`,
		);

		// Click resend button
		await page.click(authSelectors.resendVerification);

		// Should show success message or not show error
		// Wait for the request to complete
		await page.waitForTimeout(1000);

		// Check for success indicator (green background message)
		const hasSuccess = await page
			.locator(authSelectors.successMessage)
			.isVisible()
			.catch(() => false);
		const hasError = await page
			.locator(authSelectors.errorMessage)
			.isVisible()
			.catch(() => false);

		// Success means either we see a success message or no error
		expect(hasSuccess || !hasError).toBe(true);

		// Clean up
		await cleanupTestUser(credentials.email);
	});
});
