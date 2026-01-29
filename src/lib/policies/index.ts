/**
 * Policy Utilities - Public API
 *
 * Barrel export for policy matching and suppression checking.
 */

export { findMatchingPolicy, evaluateMatchingRules } from "./match";
export type { AlertForMatching, MatchedPolicy } from "./match";

export { isAlertSuppressed, getActiveSuppressionWindows } from "./suppression";
