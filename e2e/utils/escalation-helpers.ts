/**
 * Escalation testing utilities for E2E tests.
 *
 * Provides helpers for:
 * - Creating test escalation policies with steps
 * - Polling escalation progression
 * - Verifying escalation status changes
 * - Counting notification deliveries
 */

import { createId } from "@paralleldrive/cuid2";
import { eq } from "drizzle-orm";
import {
	alertEscalations,
	notificationPolicies,
	policyEscalationSteps,
} from "../../src/server/db/schema/policies";
import { notificationDeliveries } from "../../src/server/db/schema/notifications";
import { getTestDb } from "./db-helpers";
import { pollDatabase } from "./job-helpers";

interface EscalationStep {
	stepNumber: number;
	timeoutMinutes: number;
	notificationTier: "standard" | "important" | "critical";
}

/**
 * Create a test escalation policy with the specified steps.
 * Returns the policy ID for use in tests.
 */
export async function createEscalationPolicy(
	orgId: string,
	teamId: string,
	steps: EscalationStep[],
): Promise<string> {
	const db = await getTestDb();
	const policyId = createId();

	// Create the notification policy with position 0 to ensure it matches first
	await db.insert(notificationPolicies).values({
		id: policyId,
		organizationId: orgId,
		name: `E2E Escalation Policy ${Date.now()}`,
		description: null,
		position: 0,
		matchingRules: { severity: ["critical"] },
		isActive: true,
		isDefault: false,
	});

	// Create escalation steps
	for (const step of steps) {
		await db.insert(policyEscalationSteps).values({
			id: createId(),
			policyId,
			stepNumber: step.stepNumber,
			targetType: "team",
			targetTeamId: teamId,
			timeoutMinutes: step.timeoutMinutes,
			notificationTier: step.notificationTier,
		});
	}

	// Verify policy was created with steps
	const verifyPolicy = await db
		.select()
		.from(notificationPolicies)
		.where(eq(notificationPolicies.id, policyId))
		.limit(1);

	if (!verifyPolicy[0]) {
		throw new Error(`Failed to create escalation policy ${policyId}`);
	}

	const verifySteps = await db
		.select()
		.from(policyEscalationSteps)
		.where(eq(policyEscalationSteps.policyId, policyId));

	if (verifySteps.length !== steps.length) {
		throw new Error(
			`Expected ${steps.length} escalation steps, found ${verifySteps.length}`,
		);
	}

	return policyId;
}

/**
 * Poll the alertEscalations table until currentStepNumber matches expected value.
 * Default timeout: 30 seconds (escalation jobs use delayed scheduling with real timeouts).
 */
export async function waitForEscalationStep(
	alertId: string,
	expectedStepNumber: number,
	options?: { timeout?: number; interval?: number },
): Promise<typeof alertEscalations.$inferSelect> {
	const db = await getTestDb();

	return pollDatabase(
		async () => {
			const escalations = await db
				.select()
				.from(alertEscalations)
				.where(eq(alertEscalations.alertId, alertId))
				.limit(1);

			const escalation = escalations[0];
			if (!escalation) return null;

			if (escalation.currentStepNumber === expectedStepNumber) {
				return escalation;
			}

			return null;
		},
		{
			timeout: options?.timeout ?? 30000,
			interval: options?.interval ?? 200,
			label: `escalation step ${expectedStepNumber} for alert ${alertId}`,
		},
	);
}

/**
 * Poll until escalationStatus matches expected value.
 * Default timeout: 15 seconds.
 */
export async function waitForEscalationStatus(
	alertId: string,
	expectedStatus: "active" | "acknowledged" | "exhausted" | "suppressed",
	options?: { timeout?: number; interval?: number },
): Promise<typeof alertEscalations.$inferSelect> {
	const db = await getTestDb();

	return pollDatabase(
		async () => {
			const escalations = await db
				.select()
				.from(alertEscalations)
				.where(eq(alertEscalations.alertId, alertId))
				.limit(1);

			const escalation = escalations[0];
			if (!escalation) return null;

			if (escalation.escalationStatus === expectedStatus) {
				return escalation;
			}

			return null;
		},
		{
			timeout: options?.timeout ?? 15000,
			interval: options?.interval ?? 200,
			label: `escalation status '${expectedStatus}' for alert ${alertId}`,
		},
	);
}

/**
 * Count notification delivery records for an alert.
 * Returns the total count of deliveries.
 */
export async function countNotificationDeliveries(
	alertId: string,
): Promise<number> {
	const db = await getTestDb();

	const deliveries = await db
		.select()
		.from(notificationDeliveries)
		.where(eq(notificationDeliveries.alertId, alertId));

	return deliveries.length;
}
