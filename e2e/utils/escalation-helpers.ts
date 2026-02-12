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
import { getTestPrisma } from "./db-helpers";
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
	const prisma = await getTestPrisma();
	const policyId = createId();

	// Create the notification policy with position 0 to ensure it matches first
	await prisma.notificationPolicy.create({
		data: {
			id: policyId,
			organizationId: orgId,
			name: `E2E Escalation Policy ${Date.now()}`,
			description: null,
			position: 0,
			matchingRules: { severity: ["critical"] },
			isActive: true,
			isDefault: false,
		},
	});

	// Create escalation steps
	for (const step of steps) {
		await prisma.policyEscalationStep.create({
			data: {
				id: createId(),
				policyId,
				stepNumber: step.stepNumber,
				escalationTargetType: "team",
				targetTeamId: teamId,
				timeoutMinutes: step.timeoutMinutes,
				notificationTier: step.notificationTier,
			},
		});
	}

	// Verify policy was created with steps
	const verifyPolicy = await prisma.notificationPolicy.findFirst({
		where: { id: policyId },
	});

	if (!verifyPolicy) {
		throw new Error(`Failed to create escalation policy ${policyId}`);
	}

	const verifySteps = await prisma.policyEscalationStep.findMany({
		where: { policyId },
	});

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
) {
	const prisma = await getTestPrisma();

	return pollDatabase(
		async () => {
			const escalation = await prisma.alertEscalation.findFirst({
				where: { alertId },
			});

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
) {
	const prisma = await getTestPrisma();

	return pollDatabase(
		async () => {
			const escalation = await prisma.alertEscalation.findFirst({
				where: { alertId },
			});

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
	const prisma = await getTestPrisma();

	return await prisma.notificationDelivery.count({
		where: { alertId },
	});
}
