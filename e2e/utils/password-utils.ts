/**
 * Password utilities for E2E tests.
 *
 * Re-exports from the shared server module to ensure consistency
 * between production and test password hashing.
 */

export { hashPassword, verifyPassword } from "../../src/server/utils/password";
