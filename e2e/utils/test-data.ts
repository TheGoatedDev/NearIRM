/**
 * Test data generators for E2E tests.
 *
 * Provides functions to generate unique, predictable test data
 * for authentication flows and other test scenarios.
 */

/**
 * Generate unique test email with timestamp suffix.
 * Ensures no collisions across test runs.
 */
export function generateTestEmail(prefix = "test"): string {
	const timestamp = Date.now();
	const random = Math.random().toString(36).substring(2, 8);
	return `${prefix}+${timestamp}${random}@e2e-test.local`;
}

/**
 * Generate auth test credentials with unique email.
 */
export function generateAuthTestCredentials(prefix = "auth") {
	return {
		email: generateTestEmail(prefix),
		password: "TestPassword123!",
		name: `Test User ${Date.now()}`,
	};
}

/**
 * Generate weak password for validation tests.
 */
export function generateWeakPassword(): string {
	return "short";
}

/**
 * Generate a valid but fake verification token.
 */
export function generateFakeToken(): string {
	return `fake-token-${Math.random().toString(36).substring(2, 15)}`;
}

/**
 * Standard test user for authenticated tests.
 * Used in global setup to create a user for session storage.
 */
export const STANDARD_TEST_USER = {
	email: "e2e-standard@test.local",
	password: "E2ETestPassword123!",
	name: "E2E Standard User",
};
