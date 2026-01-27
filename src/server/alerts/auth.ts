import { createHmac, timingSafeEqual, randomBytes } from 'crypto';
import { eq, and } from 'drizzle-orm';
import { db } from '@/server/db';
import { integrations } from '@/server/db/schema/integrations';
import { env } from '@/env';

/**
 * Hash API key for secure storage.
 * Uses HMAC-SHA256 with a server secret to prevent rainbow table attacks.
 *
 * @param apiKey - Plain text API key
 * @returns SHA-256 hex hash (64 characters)
 */
export function hashApiKey(apiKey: string): string {
  // Use a dedicated secret or fall back to BETTER_AUTH_SECRET
  const secret = env.API_KEY_SECRET ?? env.BETTER_AUTH_SECRET;
  if (!secret) {
    throw new Error('API_KEY_SECRET or BETTER_AUTH_SECRET must be set');
  }
  return createHmac('sha256', secret)
    .update(apiKey)
    .digest('hex');
}

/**
 * Generate a new API key.
 * Creates a cryptographically secure random key.
 *
 * @returns Object with plaintext key (show once) and hash (store)
 */
export function generateApiKey(): { key: string; hash: string; prefix: string } {
  // Generate 32 bytes = 64 hex characters
  const key = randomBytes(32).toString('hex');
  const hash = hashApiKey(key);
  // Prefix for identification (first 8 chars)
  const prefix = key.substring(0, 8);

  return { key, hash, prefix };
}

/**
 * Verify API key with timing-safe comparison.
 * Prevents timing attacks that could reveal valid keys.
 *
 * @param integrationId - Integration ID from URL path
 * @param providedKey - API key from X-API-Key header
 * @returns Integration object if valid, null otherwise
 */
export async function verifyApiKey(
  integrationId: string,
  providedKey: string | null,
): Promise<typeof integrations.$inferSelect | null> {
  if (!providedKey) return null;

  // Fetch integration
  const integration = await db.query.integrations.findFirst({
    where: and(
      eq(integrations.id, integrationId),
      eq(integrations.isEnabled, true),
    ),
  });

  if (!integration || !integration.apiKeyHash) return null;

  // Hash the provided key
  const providedHash = hashApiKey(providedKey);
  const storedHash = integration.apiKeyHash;

  // Timing-safe comparison
  // Both are 64-char hex strings, so lengths should match
  const providedBuffer = Buffer.from(providedHash, 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');

  // Length check first (will be same for valid SHA-256 hashes)
  if (providedBuffer.length !== storedBuffer.length) {
    return null;
  }

  // Timing-safe comparison prevents timing attacks
  if (!timingSafeEqual(providedBuffer, storedBuffer)) {
    return null;
  }

  return integration;
}

/**
 * Log failed authentication attempt (for security audit)
 */
export async function logFailedAuth(
  integrationId: string,
  reason: string,
  metadata?: Record<string, unknown>,
): Promise<void> {
  // Log to console for now - could be extended to security audit table
  console.warn(`[AUTH FAILED] Integration: ${integrationId}, Reason: ${reason}`, metadata);
}
