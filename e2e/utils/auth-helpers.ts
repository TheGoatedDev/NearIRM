/**
 * Authentication helpers for E2E tests.
 *
 * These utilities bypass email delivery by querying the verification
 * table directly to extract tokens. This is the recommended pattern
 * for testing auth flows without actual email infrastructure.
 */

import { and, desc, eq, gt, or } from "drizzle-orm";
import { alertAuditLog } from "../../src/server/db/schema/alerts";
import {
	account,
	member,
	session,
	user,
	verification,
} from "../../src/server/db/schema/better-auth";
import { notificationDeliveries } from "../../src/server/db/schema/notifications";
import { suppressionWindows } from "../../src/server/db/schema/policies";
import { scheduleOverrides } from "../../src/server/db/schema/schedules";
import { teamAuditLog, teamMembers } from "../../src/server/db/schema/teams";
import { getTestDb } from "./db-helpers";

/**
 * Token types stored in the verification table.
 * Better Auth stores the email in the `value` field.
 */
export type TokenType = "email-verification" | "password-reset" | "magic-link";

/**
 * Get the most recent verification token for an email.
 *
 * @param email - The email address to look up
 * @param type - The type of token (used for filtering if multiple exist)
 * @returns The token string or null if not found
 */
export async function getVerificationToken(
	email: string,
	type?: TokenType,
): Promise<string | null> {
	const db = await getTestDb();

	// Different token types have different storage patterns
	// - email-verification: identifier = "email-verification:" + email, value = token
	// - password-reset: identifier = "reset-password:" + token, value = userId
	// - magic-link: identifier = token, value = JSON with email

	let records: { identifier: string; value: string }[];

	switch (type) {
		case "email-verification":
			// Email verification: identifier = "email-verification:" + token, value = email
			// Search by value (email) and extract token from identifier
			records = await db
				.select({
					identifier: verification.identifier,
					value: verification.value,
				})
				.from(verification)
				.where(
					and(
						eq(verification.value, email),
						gt(verification.expiresAt, new Date()),
					),
				)
				.orderBy(desc(verification.createdAt))
				.limit(1);
			// Token is in identifier field after "email-verification:" prefix
			if (records.length === 0) return null;
			return records[0].identifier.replace("email-verification:", "");

		case "password-reset": {
			// Password reset: identifier starts with "reset-password:", value is user ID
			// We need to find by userId which matches email
			const users = await db
				.select({ id: user.id })
				.from(user)
				.where(eq(user.email, email))
				.limit(1);

			if (users.length === 0) return null;

			records = await db
				.select({
					identifier: verification.identifier,
					value: verification.value,
				})
				.from(verification)
				.where(
					and(
						eq(verification.value, users[0].id),
						gt(verification.expiresAt, new Date()),
					),
				)
				.orderBy(desc(verification.createdAt))
				.limit(1);
			// Token is in identifier field after "reset-password:" prefix
			if (records.length === 0) return null;
			return records[0].identifier.replace("reset-password:", "");
		}

		case "magic-link": {
			// Magic link: identifier is the token, value is JSON with email
			// We need to find records where value contains the email
			const allRecords = await db
				.select({
					identifier: verification.identifier,
					value: verification.value,
				})
				.from(verification)
				.where(gt(verification.expiresAt, new Date()))
				.orderBy(desc(verification.createdAt))
				.limit(50);

			// Find record where value JSON contains this email
			for (const record of allRecords) {
				try {
					const parsed = JSON.parse(record.value);
					if (parsed.email === email) {
						return record.identifier; // Token is the identifier
					}
				} catch {
					// Not JSON, skip
				}
			}
			return null;
		}

		default:
			// Fallback: try value = email pattern
			records = await db
				.select({
					identifier: verification.identifier,
					value: verification.value,
				})
				.from(verification)
				.where(
					and(
						eq(verification.value, email),
						gt(verification.expiresAt, new Date()),
					),
				)
				.limit(1);
			if (records.length > 0) {
				// Extract token from identifier (remove prefix if present)
				const id = records[0].identifier;
				if (id.includes(":")) {
					return id.split(":")[1];
				}
				return id;
			}
			return null;
	}
}

/**
 * Wait for a verification token to appear in the database.
 * Useful when there's async processing between signup and token creation.
 *
 * @param email - The email to look up
 * @param type - The type of token
 * @param timeout - Max time to wait in ms (default 5000)
 * @param interval - Polling interval in ms (default 200)
 */
export async function waitForVerificationToken(
	email: string,
	type?: TokenType,
	timeout = 5000,
	interval = 200,
): Promise<string> {
	const startTime = Date.now();

	while (Date.now() - startTime < timeout) {
		const token = await getVerificationToken(email, type);
		if (token) {
			return token;
		}
		await new Promise((resolve) => setTimeout(resolve, interval));
	}

	throw new Error(
		`Verification token not found for ${email} within ${timeout}ms`,
	);
}

/**
 * Build the verification URL for a given token and type.
 *
 * @param baseUrl - The base URL of the application
 * @param token - The verification token
 * @param type - The type of verification
 */
export function buildVerificationUrl(
	baseUrl: string,
	token: string,
	type: TokenType,
): string {
	switch (type) {
		case "email-verification":
			// Better Auth uses /api/auth/verify-email endpoint
			return `${baseUrl}/api/auth/verify-email?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent("/")}`;

		case "password-reset":
			// Password reset redirects to the reset page with token
			return `${baseUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;

		case "magic-link":
			// Better Auth uses /api/auth/magic-link/verify endpoint
			return `${baseUrl}/api/auth/magic-link/verify?token=${encodeURIComponent(token)}&callbackURL=${encodeURIComponent("/dashboard")}`;

		default:
			throw new Error(`Unknown token type: ${type}`);
	}
}

/**
 * Create a test user directly in the database.
 * Bypasses the signup flow for faster test setup.
 *
 * @param email - User email
 * @param password - Plain text password (will be hashed)
 * @param name - User name
 * @param verified - Whether the email should be marked as verified
 */
export async function createTestUser(
	email: string,
	password: string,
	name: string,
	verified = false,
): Promise<{ userId: string }> {
	const db = await getTestDb();

	// Generate user ID
	const userId = `test-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

	// Clean up any stale user with same email from a previous test run
	const existingUsers = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email));
	if (existingUsers.length > 0) {
		for (const existing of existingUsers) {
			// Delete non-cascade FK references (leaves first)
			await db
				.delete(notificationDeliveries)
				.where(eq(notificationDeliveries.userId, existing.id));
			await db
				.delete(alertAuditLog)
				.where(eq(alertAuditLog.actorId, existing.id));
			await db
				.delete(teamAuditLog)
				.where(
					or(
						eq(teamAuditLog.actorId, existing.id),
						eq(teamAuditLog.targetUserId, existing.id),
					),
				);
			await db
				.delete(scheduleOverrides)
				.where(eq(scheduleOverrides.requestedBy, existing.id));
			await db
				.delete(suppressionWindows)
				.where(eq(suppressionWindows.createdBy, existing.id));

			// Delete team_member records that reference this user (userId or addedBy)
			await db
				.delete(teamMembers)
				.where(
					or(
						eq(teamMembers.userId, existing.id),
						eq(teamMembers.addedBy, existing.id),
					),
				);

			// Delete organization member records
			await db.delete(member).where(eq(member.userId, existing.id));

			// Delete auth records
			await db.delete(account).where(eq(account.userId, existing.id));
			await db.delete(session).where(eq(session.userId, existing.id));

			// Delete verification tokens
			await db.delete(verification).where(eq(verification.value, email));
			await db.delete(verification).where(eq(verification.value, existing.id));
		}
		// Finally delete user
		await db.delete(user).where(eq(user.email, email));
	}

	// Create user record
	await db.insert(user).values({
		id: userId,
		email,
		name,
		emailVerified: verified,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	// Create credential account with hashed password
	// Better Auth stores password in the account table with providerId: "credential"
	const accountId = `acc-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

	// Hash password using Better Auth's bcrypt format
	// We need to import bcrypt or use a simple hash for tests
	const { hashPassword } = await import("./password-utils");
	const hashedPassword = await hashPassword(password);

	await db.insert(account).values({
		id: accountId,
		userId,
		accountId: userId, // Same as user ID for credential accounts
		providerId: "credential",
		password: hashedPassword,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	return { userId };
}

/**
 * Mark a user's email as verified directly in the database.
 *
 * @param email - The email address to verify
 */
export async function verifyUserEmail(email: string): Promise<void> {
	const db = await getTestDb();

	await db
		.update(user)
		.set({ emailVerified: true, updatedAt: new Date() })
		.where(eq(user.email, email));
}

/**
 * Delete a test user and all associated data.
 * Use for cleanup after tests.
 *
 * @param email - The email of the user to delete
 */
export async function cleanupTestUser(email: string): Promise<void> {
	const db = await getTestDb();

	// Find the user first
	const users = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email))
		.limit(1);

	if (users.length === 0) {
		return; // User doesn't exist, nothing to clean up
	}

	const userId = users[0].id;

	// Delete in order respecting foreign key constraints
	// Non-cascade FK references (leaves first)
	await db
		.delete(notificationDeliveries)
		.where(eq(notificationDeliveries.userId, userId));
	await db
		.delete(alertAuditLog)
		.where(eq(alertAuditLog.actorId, userId));
	await db
		.delete(teamAuditLog)
		.where(
			or(
				eq(teamAuditLog.actorId, userId),
				eq(teamAuditLog.targetUserId, userId),
			),
		);
	await db
		.delete(scheduleOverrides)
		.where(eq(scheduleOverrides.requestedBy, userId));
	await db
		.delete(suppressionWindows)
		.where(eq(suppressionWindows.createdBy, userId));

	// Delete team members referencing this user
	await db
		.delete(teamMembers)
		.where(
			or(
				eq(teamMembers.userId, userId),
				eq(teamMembers.addedBy, userId),
			),
		);

	// Delete organization member records
	await db.delete(member).where(eq(member.userId, userId));

	// Delete sessions
	await db.delete(session).where(eq(session.userId, userId));

	// Accounts have FK to user
	await db.delete(account).where(eq(account.userId, userId));

	// Delete verification tokens for this email
	// Handle different storage patterns:
	// - email-verification: value = email
	// - magic-link: value contains JSON with email (handled by like pattern)
	// - password-reset: value = userId
	await db.delete(verification).where(eq(verification.value, email));
	await db.delete(verification).where(eq(verification.value, userId));

	// Finally delete the user
	await db.delete(user).where(eq(user.id, userId));
}

/**
 * Check if a user exists and is verified.
 *
 * @param email - The email to check
 */
export async function isUserVerified(email: string): Promise<boolean> {
	const db = await getTestDb();

	const users = await db
		.select({ emailVerified: user.emailVerified })
		.from(user)
		.where(eq(user.email, email))
		.limit(1);

	return users.length > 0 && users[0].emailVerified;
}

/**
 * Create a verification token directly in the database.
 * Use this for testing verification flows without relying on email sending.
 *
 * Better Auth token storage patterns (based on observed data):
 * - Magic link: identifier = random token, value = JSON with email
 * - Password reset: identifier = "reset-password:" + token, value = user ID
 * - Email verification: identifier = "email-verification:" + email, value = token
 *
 * @param email - The email address for the token
 * @param type - The type of token
 * @param expiresInSeconds - Token expiry time (default 10 minutes)
 */
export async function createVerificationToken(
	email: string,
	type: TokenType,
	expiresInSeconds = 600,
): Promise<string> {
	const db = await getTestDb();

	// Generate a random token
	const token = `test-token-${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
	const tokenId = `tok-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;

	const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

	// Get user ID if needed
	let userId: string | undefined;
	if (type === "password-reset") {
		const users = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(user.email, email))
			.limit(1);
		userId = users[0]?.id;
	}

	// Different storage patterns for different token types
	let identifier: string;
	let value: string;

	switch (type) {
		case "email-verification":
			// Better Auth email verification: identifier = "email-verification:" + token, value = email
			// Similar pattern to password-reset: prefix + token in identifier
			identifier = `email-verification:${token}`;
			value = email;
			break;

		case "password-reset":
			// Better Auth password reset: identifier = "reset-password:" + token, value = userId
			identifier = `reset-password:${token}`;
			value = userId ?? email;
			break;

		case "magic-link":
			// Better Auth magic link: identifier = token, value = JSON with email
			identifier = token;
			value = JSON.stringify({ email });
			break;

		default:
			throw new Error(`Unknown token type: ${type}`);
	}

	await db.insert(verification).values({
		id: tokenId,
		identifier,
		value,
		expiresAt,
		createdAt: new Date(),
		updatedAt: new Date(),
	});

	return token;
}
