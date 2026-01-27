import { xxhash64 } from 'hash-wasm';

interface AlertIdentity {
  alertname: string;
  labels: Record<string, string>;
}

/**
 * Compute deterministic incident key from alertname and labels.
 * Uses xxHash64 for fast, non-cryptographic hashing.
 *
 * Key properties:
 * - Same alertname + labels = same incident key (deterministic)
 * - Labels are sorted before hashing (order-independent)
 * - Returns 64-bit hex string (16 characters)
 *
 * @param identity Alert identity containing alertname and labels
 * @returns Promise resolving to 16-character hex incident key
 */
export async function computeIncidentKey(identity: AlertIdentity): Promise<string> {
  // Sort labels by key for deterministic ordering
  const sortedLabels = Object.keys(identity.labels)
    .sort()
    .reduce<Record<string, string>>((acc, key) => {
      const value = identity.labels[key];
      if (value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {});

  // Create canonical JSON representation
  const canonical = JSON.stringify({
    alertname: identity.alertname,
    labels: sortedLabels,
  });

  // xxHash64 is ~15x faster than SHA-256 for non-crypto use
  return xxhash64(canonical);
}
