/**
 * Policy Utilities - Public API
 *
 * Barrel export for policy matching, suppression checking, and escalation execution.
 */

export { findMatchingPolicy, evaluateMatchingRules } from "./match";
export type { AlertForMatching, MatchedPolicy } from "./match";

export { isAlertSuppressed, getActiveSuppressionWindows } from "./suppression";

export {
	startEscalation,
	executeEscalationStep,
	resolveEscalationTarget,
	stopEscalation,
} from "./escalation";
export type { EscalationJobData, NotificationTarget } from "./escalation";
