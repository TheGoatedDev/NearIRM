/**
 * Policy Utilities - Public API
 *
 * Barrel export for policy matching, suppression checking, and escalation execution.
 */

export type { EscalationJobData, NotificationTarget } from "./escalation";
export {
	executeEscalationStep,
	resolveEscalationTarget,
	startEscalation,
	stopEscalation,
} from "./escalation";
export type { AlertForMatching, MatchedPolicy } from "./match";
export { evaluateMatchingRules, findMatchingPolicy } from "./match";
export { getActiveSuppressionWindows, isAlertSuppressed } from "./suppression";
