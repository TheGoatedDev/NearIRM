/**
 * Acknowledgment Token Utilities
 *
 * Generates cryptographically secure tokens for alert acknowledgment deep links.
 * Tokens are hashed using HMAC-SHA256 before storage to prevent theft from database breaches.
 * Uses timing-safe comparison to prevent timing attacks per RESEARCH.md Pitfall 2.
 */

import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db";
import { acknowledgmentTokens } from "@/server/db/schema/tokens";

// ============================================================================
// Types
// ============================================================================

export interface GeneratedToken {
	token: string; // Plaintext token (returned to caller, NOT stored)
	tokenHash: string; // Hashed token (stored in database)
	expiresAt: Date; // 24 hours from now per CONTEXT.md
}

// ============================================================================
// Public Functions
// ============================================================================

/**
 * Hash token using HMAC-SHA256.
 * Used for storing tokens securely and verifying provided tokens.
 *
 * @param token - Plaintext token
 * @returns HMAC-SHA256 hash as hex string (64 characters)
 */
export function hashToken(token: string): string {
	const secret = env.BETTER_AUTH_SECRET;
	if (!secret) {
		throw new Error(
			"BETTER_AUTH_SECRET is required for token hashing. Set it in your environment variables.",
		);
	}
	return createHmac("sha256", secret).update(token).digest("hex");
}

/**
 * Generate cryptographically secure acknowledgment token.
 * Creates 32-byte random token, hashes it, and stores in database.
 *
 * @param alertId - Alert ID this token acknowledges
 * @returns Token (plaintext for URL), hash, and expiry
 */
export async function generateAckToken(
	alertId: string,
): Promise<GeneratedToken> {
	// Generate 32 bytes = 64-character hex string
	const token = randomBytes(32).toString("hex");
	const tokenHash = hashToken(token);
	const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

	// Store hash in database
	await db.insert(acknowledgmentTokens).values({
		alertId,
		tokenHash,
		expiresAt,
	});

	return { token, tokenHash, expiresAt };
}

/**
 * Validate acknowledgment token for alert.
 * Uses timing-safe comparison to prevent timing attacks.
 * Only validates unexpired, unused tokens.
 *
 * @param alertId - Alert ID token should acknowledge
 * @param providedToken - Token from URL parameter
 * @returns Validation result with token ID if valid
 */
export async function validateAckToken(
	alertId: string,
	providedToken: string,
): Promise<{ valid: boolean; tokenId?: string }> {
	// Find unexpired, unused token for this alert
	const record = await db.query.acknowledgmentTokens.findFirst({
		where: and(
			eq(acknowledgmentTokens.alertId, alertId),
			isNull(acknowledgmentTokens.usedAt),
			gt(acknowledgmentTokens.expiresAt, new Date()),
		),
	});

	if (!record) {
		return { valid: false };
	}

	// Timing-safe comparison (prevents timing attacks)
	const providedHash = hashToken(providedToken);
	const providedBuffer = Buffer.from(providedHash, "hex");
	const storedBuffer = Buffer.from(record.tokenHash, "hex");

	if (
		providedBuffer.length !== storedBuffer.length ||
		!timingSafeEqual(providedBuffer, storedBuffer)
	) {
		return { valid: false };
	}

	return { valid: true, tokenId: record.id };
}

/**
 * Mark token as consumed to prevent reuse.
 * Sets usedAt timestamp, making token invalid for future use.
 *
 * @param tokenId - Token ID to mark as consumed
 */
export async function consumeAckToken(tokenId: string): Promise<void> {
	await db
		.update(acknowledgmentTokens)
		.set({ usedAt: new Date() })
		.where(eq(acknowledgmentTokens.id, tokenId));
}
