/**
 * Policy Matching Algorithm
 *
 * Implements first-match-wins evaluation for notification policies.
 * Evaluates ordered policies and returns the first match, or falls back to default policy.
 */

import { and, asc, eq } from "drizzle-orm";
import type { MatchingRules } from "@/lib/schemas/policies";
import { matchingRulesSchema } from "@/lib/schemas/policies";
import { db } from "@/server/db";
import { notificationPolicies, policyEscalationSteps } from "@/server/db/schema/policies";

export interface AlertForMatching {
	severity: "critical" | "high" | "medium" | "low" | "info";
	source: string;
	labels: Record<string, string>;
}

export interface MatchedPolicy {
	policy: typeof notificationPolicies.$inferSelect;
	escalationSteps: Array<typeof policyEscalationSteps.$inferSelect>;
}

/**
 * Find the first matching policy for an alert.
 *
 * Algorithm:
 * 1. Query active, non-default policies ordered by position ASC
 * 2. Evaluate each policy's matching rules against the alert
 * 3. Return first match with escalation steps
 * 4. If no match, return default policy (if one exists)
 * 5. If no default, return null
 *
 * @param organizationId - Organization to search policies in
 * @param alert - Alert to match against policy rules
 * @returns First matching policy with steps, or default policy, or null
 */
export async function findMatchingPolicy(
	organizationId: string,
	alert: AlertForMatching,
): Promise<MatchedPolicy | null> {
	// Query active, non-default policies ordered by position
	const policies = await db.query.notificationPolicies.findMany({
		where: and(
			eq(notificationPolicies.organizationId, organizationId),
			eq(notificationPolicies.isActive, true),
			eq(notificationPolicies.isDefault, false), // Exclude default from ordered eval
		),
		orderBy: asc(notificationPolicies.position),
	});

	// Evaluate each policy in order
	for (const policy of policies) {
		const rules = matchingRulesSchema.nullable().parse(policy.matchingRules);

		if (evaluateMatchingRules(rules, alert)) {
			// Load escalation steps for matched policy
			const steps = await db.query.policyEscalationSteps.findMany({
				where: eq(policyEscalationSteps.policyId, policy.id),
				orderBy: asc(policyEscalationSteps.stepNumber),
			});

			return {
				policy,
				escalationSteps: steps,
			};
		}
	}

	// No match found - try default policy
	const defaultPolicy = await db.query.notificationPolicies.findFirst({
		where: and(
			eq(notificationPolicies.organizationId, organizationId),
			eq(notificationPolicies.isActive, true),
			eq(notificationPolicies.isDefault, true),
		),
	});

	if (!defaultPolicy) {
		return null;
	}

	// Load escalation steps for default policy
	const defaultSteps = await db.query.policyEscalationSteps.findMany({
		where: eq(policyEscalationSteps.policyId, defaultPolicy.id),
		orderBy: asc(policyEscalationSteps.stepNumber),
	});

	return {
		policy: defaultPolicy,
		escalationSteps: defaultSteps,
	};
}

/**
 * Evaluate matching rules against an alert.
 *
 * Rules are evaluated as follows:
 * - Null or empty rules match all alerts (catch-all)
 * - Severity: alert severity must be in list (OR within array)
 * - Sources: alert source must be in list (OR within array)
 * - Labels: ALL label matchers must pass (AND across matchers)
 *   - operator "equals": alert.labels[key] === value
 *   - operator "exists" or value "*": key exists in alert.labels
 * - All conditions (severity, sources, labels) are AND (all must pass)
 *
 * @param rules - Matching rules to evaluate (null = match all)
 * @param alert - Alert to evaluate against rules
 * @returns True if alert matches rules, false otherwise
 */
export function evaluateMatchingRules(
	rules: MatchingRules | null,
	alert: AlertForMatching,
): boolean {
	// Null or empty rules match all alerts (catch-all)
	if (!rules || Object.keys(rules).length === 0) {
		return true;
	}

	// Check severity (OR within array)
	if (rules.severity && rules.severity.length > 0) {
		if (!rules.severity.includes(alert.severity)) {
			return false;
		}
	}

	// Check sources (OR within array)
	if (rules.sources && rules.sources.length > 0) {
		if (!rules.sources.includes(alert.source)) {
			return false;
		}
	}

	// Check labels (AND across matchers)
	if (rules.labels && rules.labels.length > 0) {
		for (const matcher of rules.labels) {
			const alertValue = alert.labels[matcher.key];

			// Check if key exists
			if (alertValue === undefined) {
				return false; // Key doesn't exist - fail
			}

			// Check operator
			if (matcher.operator === "equals") {
				// Exact match required
				if (alertValue !== matcher.value) {
					return false;
				}
			} else if (matcher.operator === "exists") {
				// Key exists check - already verified above
				// If value is "*", also treat as key-exists
				if (matcher.value !== "*" && alertValue !== matcher.value) {
					return false;
				}
			}
		}
	}

	// All conditions passed
	return true;
}
