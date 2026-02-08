/**
 * Unauthenticated test fixture.
 *
 * Extends the base test fixture with an empty storage state,
 * ensuring no authentication cookies are present. Use this for
 * testing login, signup, and other public auth flows.
 *
 * Inherits auto-cleanup from base fixture.
 */

import { test as base, expect } from "./base";

/**
 * Test fixture with no authentication state.
 * Use this for testing auth flows like login, signup, forgot password, etc.
 */
export const test = base.extend({
	// Override storageState to use empty state (no cookies/localStorage)
	// biome-ignore lint/correctness/noEmptyPattern: Playwright fixture API requires this pattern
	storageState: async ({}, use) => {
		// Use an empty storage state object
		await use({ cookies: [], origins: [] });
	},
});

export { expect };

/**
 * Selectors for common auth form elements.
 * These match the login-form.tsx and signup-form.tsx component structure.
 */
export const authSelectors = {
	// Form fields
	nameInput: "#name",
	emailInput: "#email",
	passwordInput: "#password",
	confirmPasswordInput: "#confirmPassword",

	// Buttons
	submitButton: 'button[type="submit"]',
	signUpLink: 'a[href="/signup"]',
	signInLink: 'a[href="/login"]',
	magicLinkButton: 'button:has-text("Use magic link instead")',
	passwordButton: 'button:has-text("Use password instead")',
	forgotPasswordLink: 'a[href="/auth/forgot-password"]',
	sendAnotherLink: 'button:has-text("Send another link")',
	resendVerification: 'button:has-text("Resend verification email")',

	// Status messages
	errorMessage: ".bg-destructive\\/10",
	successMessage: ".bg-green-100, .bg-green-900\\/20",

	// Cards and titles
	cardTitle: "[class*='CardTitle']",
};
