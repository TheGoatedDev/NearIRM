/**
 * Password hashing utilities using argon2id.
 *
 * Uses hash-wasm for a pure WebAssembly implementation that works
 * in both Node.js and edge environments.
 */

import { argon2id, argon2Verify } from "hash-wasm";

// Argon2id parameters (OWASP recommended)
// See: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
const ARGON2_CONFIG = {
	parallelism: 1,
	iterations: 2,
	memorySize: 19456, // 19 MiB
	hashLength: 32,
	outputType: "encoded" as const,
};

/**
 * Hash a password using argon2id.
 */
export async function hashPassword(password: string): Promise<string> {
	const salt = new Uint8Array(32);
	crypto.getRandomValues(salt);

	return argon2id({
		password,
		salt,
		...ARGON2_CONFIG,
	});
}

/**
 * Verify a password against an argon2id hash.
 */
export async function verifyPassword(
	password: string,
	hash: string,
): Promise<boolean> {
	return argon2Verify({
		password,
		hash,
	});
}
