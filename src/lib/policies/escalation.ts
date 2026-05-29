/**
 * Escalation Execution Engine
 *
 * Routes alerts through policy escalation steps, resolving targets and scheduling notifications.
 * Uses BullMQ delayed jobs for step timeouts.
 */

import type { PolicyEscalationStep } from "@prisma/client";
import { resolveNotificationChannel } from "@/lib/preferences";
import { getCurrentOnCallTeam } from "@/lib/schedules";
import type {
	EscalationJobData,
	ReEscalationJobData,
} from "@/lib/schemas/jobs";
import {
	discordConfigSchema,
	emailConfigSchema,
	pushoverConfigSchema,
	slackConfigSchema,
	webhookConfigSchema,
	webpushConfigSchema,
} from "@/lib/schemas/targets";
import { db } from "@/server/db";
import { escalationQueue, notificationQueue } from "@/server/queue/queues";
import type { MatchedPolicy } from "./match";

// ============================================================================
// Constants
// ============================================================================

const DEFAULT_RE_ESCALATION_TIMEOUT_MINUTES = 30;
const DEFAULT_MAX_RE_ESCALATION_CYCLES = 3;

// ============================================================================
// Helpers
// ============================================================================

async function markEscalationExhausted(escalationId: string) {
	await db.alertEscalation.update({
		where: { id: escalationId },
		data: { escalationStatus: "exhausted" },
	});
}

// ============================================================================
// Types
// ============================================================================

// Re-export job data types from shared schemas
export type {
	EscalationJobData,
	ReEscalationJobData,
} from "@/lib/schemas/jobs";

export interface NotificationTarget {
	userId: string;
	channel: string;
	destination: string;
	usedFallback: boolean;
	fallbackReason?: string;
}

// ============================================================================
// Public Functions
// ============================================================================

/**
 * Start escalation for a new alert.
 *
 * Creates escalation record, executes first step immediately,
 * and schedules next step if it exists.
 *
 * @param alertId - Alert to escalate
 * @param organizationId - Organization ID (for step execution)
 * @param policy - Matched policy with escalation steps
 * @returns Escalation ID
 */
export async function startEscalation(
	alertId: string,
	organizationId: string,
	policy: MatchedPolicy,
): Promise<string> {
	// Create escalation record
	const escalation = await db.alertEscalation.create({
		data: {
			alertId,
			policyId: policy.policy.id,
			currentStepNumber: 1,
			escalationStatus: "active",
			startedAt: new Date(),
		},
	});

	// Execute first step immediately
	await executeEscalationStep({
		alertId,
		escalationId: escalation.id,
		policyId: policy.policy.id,
		stepNumber: 1,
		organizationId,
	});

	return escalation.id;
}

/**
 * Execute a single escalation step.
 *
 * Algorithm:
 * 1. Check escalation status (race condition defense)
 * 2. Load step from policy
 * 3. If step doesn't exist, mark escalation as exhausted
 * 4. Resolve targets (team/schedule/user)
 * 5. Add notification jobs for each target
 * 6. Update escalation record
 * 7. Schedule next step if exists, else mark exhausted
 *
 * @param data - Job data with alert, escalation, and step info
 */
export async function executeEscalationStep(
	data: EscalationJobData,
): Promise<void> {
	const { alertId, escalationId, policyId, stepNumber, organizationId } = data;

	// 1. Check escalation status - return early if not active
	const escalation = await db.alertEscalation.findFirst({
		where: { id: escalationId },
	});

	if (!escalation || escalation.escalationStatus !== "active") {
		// Alert acknowledged or suppressed - stop escalation
		return;
	}

	// 2. Load current step
	const step = await db.policyEscalationStep.findFirst({
		where: {
			policyId,
			stepNumber,
		},
	});

	// 3. If step doesn't exist, mark as exhausted
	if (!step) {
		await markEscalationExhausted(escalationId);
		return;
	}

	// 4. Resolve targets
	const targets = await resolveEscalationTarget(step, organizationId);

	// 5. Add notification jobs for each target
	for (const target of targets) {
		await notificationQueue.add("send-notification", {
			userId: target.userId,
			alertId,
			tier: step.notificationTier,
			channel: target.channel,
			destination: target.destination,
			escalationId,
		});
	}

	// 6. Update escalation record
	await db.alertEscalation.update({
		where: { id: escalationId },
		data: {
			currentStepNumber: stepNumber,
			lastEscalatedAt: new Date(),
		},
	});

	// 7. Check if next step exists
	const nextStep = await db.policyEscalationStep.findFirst({
		where: {
			policyId,
			stepNumber: stepNumber + 1,
		},
	});

	if (nextStep) {
		// Schedule delayed job for next step
		const delayMs = step.timeoutMinutes * 60 * 1000;
		await escalationQueue.add(
			"escalation-timeout",
			{
				alertId,
				escalationId,
				policyId,
				stepNumber: stepNumber + 1,
				organizationId,
			},
			{
				delay: delayMs,
				jobId: `${escalationId}_step_${stepNumber + 1}`,
			},
		);
	} else {
		// No more steps — check if repeat is configured
		const policy = await db.notificationPolicy.findFirst({
			where: { id: policyId },
			select: { repeatIntervalMinutes: true },
		});

		if (policy?.repeatIntervalMinutes) {
			// Schedule repeat of the last step until acknowledged
			const delayMs = policy.repeatIntervalMinutes * 60 * 1000;
			await Promise.all([
				escalationQueue.add(
					"escalation-timeout",
					{
						alertId,
						escalationId,
						policyId,
						stepNumber,
						organizationId,
					},
					{
						delay: delayMs,
						jobId: `${escalationId}_repeat`,
					},
				),
				db.alertAuditLog.create({
					data: {
						alertId,
						action: "escalation_repeat_scheduled",
						actorId: null,
						metadata: JSON.stringify({
							stepNumber,
							repeatIntervalMinutes: policy.repeatIntervalMinutes,
						}),
					},
				}),
			]);
		} else {
			await markEscalationExhausted(escalationId);
		}
	}
}

/**
 * Resolve escalation target to list of notification targets.
 *
 * Handles four target types:
 * - user: Direct user notification
 * - team: All team members
 * - schedule: Current on-call team (dynamic resolution)
 * - target: Direct notification target (email, slack, webhook, webpush)
 *
 * @param step - Escalation step with target info
 * @param organizationId - Organization ID for preference lookup
 * @returns Array of notification targets with channels and destinations
 */
export async function resolveEscalationTarget(
	step: PolicyEscalationStep,
	organizationId: string,
): Promise<NotificationTarget[]> {
	const targets: NotificationTarget[] = [];

	if (step.escalationTargetType === "user") {
		// Direct user targeting
		if (!step.targetUserId) {
			throw new Error(
				`Step ${step.id} has targetType "user" but no targetUserId`,
			);
		}

		const resolution = await resolveNotificationChannel(
			step.targetUserId,
			organizationId,
			step.notificationTier as "standard" | "important" | "critical",
		);

		return [
			{
				userId: step.targetUserId,
				channel: resolution.channel,
				destination: resolution.destination,
				usedFallback: resolution.usedFallback,
				fallbackReason: resolution.fallbackReason,
			},
		];
	}

	if (step.escalationTargetType === "team") {
		// Get all team members
		if (!step.targetTeamId) {
			throw new Error(
				`Step ${step.id} has targetType "team" but no targetTeamId`,
			);
		}

		const members = await db.teamMember.findMany({
			where: { teamId: step.targetTeamId },
		});

		// Resolve preferences for each member
		for (const member of members) {
			const resolution = await resolveNotificationChannel(
				member.userId,
				organizationId,
				step.notificationTier as "standard" | "important" | "critical",
			);

			targets.push({
				userId: member.userId,
				channel: resolution.channel,
				destination: resolution.destination,
				usedFallback: resolution.usedFallback,
				fallbackReason: resolution.fallbackReason,
			});
		}

		return targets;
	}

	if (step.escalationTargetType === "schedule") {
		// Resolve current on-call team from schedule
		if (!step.targetScheduleId) {
			throw new Error(
				`Step ${step.id} has targetType "schedule" but no targetScheduleId`,
			);
		}

		const onCallTeamId = await getCurrentOnCallTeam(step.targetScheduleId);

		if (!onCallTeamId) {
			// Schedule not active or invalid - return empty array
			return [];
		}

		// Get team members from resolved team
		const members = await db.teamMember.findMany({
			where: { teamId: onCallTeamId },
		});

		// Resolve preferences for each member
		for (const member of members) {
			const resolution = await resolveNotificationChannel(
				member.userId,
				organizationId,
				step.notificationTier as "standard" | "important" | "critical",
			);

			targets.push({
				userId: member.userId,
				channel: resolution.channel,
				destination: resolution.destination,
				usedFallback: resolution.usedFallback,
				fallbackReason: resolution.fallbackReason,
			});
		}

		return targets;
	}

	if (step.escalationTargetType === "target") {
		// Direct notification target
		if (!step.targetNotificationTargetId) {
			throw new Error(
				`Step ${step.id} has targetType "target" but no targetNotificationTargetId`,
			);
		}

		const target = await db.notificationTarget.findFirst({
			where: { id: step.targetNotificationTargetId },
		});

		if (!target || !target.enabled) {
			// Target deleted or disabled - skip silently
			return [];
		}

		// Map notification target type to channel and destination
		let channel: string;
		let destination: string;

		switch (target.type) {
			case "email": {
				const config = emailConfigSchema.parse(target.config);
				channel = "email";
				destination = config.email;
				break;
			}
			case "slack": {
				const config = slackConfigSchema.parse(target.config);
				channel = "slack";
				destination = config.webhookUrl;
				break;
			}
			case "webhook": {
				const config = webhookConfigSchema.parse(target.config);
				channel = "webhook";
				destination = config.url;
				break;
			}
			case "webpush": {
				const config = webpushConfigSchema.parse(target.config);
				channel = "push";
				destination = JSON.stringify({
					endpoint: config.endpoint,
					keys: config.keys,
				});
				break;
			}
			case "discord": {
				const config = discordConfigSchema.parse(target.config);
				channel = "discord";
				destination = config.webhookUrl;
				break;
			}
			case "pushover": {
				const config = pushoverConfigSchema.parse(target.config);
				channel = "pushover";
				destination = JSON.stringify(config);
				break;
			}
			default:
				throw new Error(`Unknown notification target type: ${target.type}`);
		}

		// For notification targets, we don't have a specific user.
		// Use the target's createdById as the "user" for delivery tracking.
		// This is a reasonable default since notification targets are org-level resources.
		return [
			{
				userId: target.createdById,
				channel,
				destination,
				usedFallback: false,
			},
		];
	}

	// Should never reach here - TypeScript exhaustiveness check
	throw new Error(`Unknown targetType: ${step.escalationTargetType}`);
}

/**
 * Stop escalation by removing all pending delayed jobs.
 * Called when alert is acknowledged or resolved.
 *
 * @param escalationId - Escalation to stop
 */
export async function stopEscalation(escalationId: string): Promise<void> {
	// Get escalation to find current step
	const escalation = await db.alertEscalation.findFirst({
		where: { id: escalationId },
	});

	if (!escalation) return;

	// Remove all future step jobs (jobId pattern: {escalationId}_step_{stepNumber})
	const currentStep = escalation.currentStepNumber;
	const maxSteps = 20; // Reasonable upper bound (most policies have < 10 steps)

	for (let step = currentStep + 1; step <= maxSteps; step++) {
		const jobId = `${escalationId}_step_${step}`;
		const job = await escalationQueue.getJob(jobId);

		if (job) {
			await job.remove();
		} else {
			// No more jobs exist beyond this step
			break;
		}
	}

	// Remove repeat job if exists
	const repeatJob = await escalationQueue.getJob(`${escalationId}_repeat`);
	if (repeatJob) {
		await repeatJob.remove();
	}
}

/**
 * Execute re-escalation check after acknowledgment timeout.
 * If alert is still acknowledged (not resolved), notify original acknowledger
 * and schedule next cycle if under max.
 *
 * Algorithm:
 * 1. Check alert is still in acknowledged state
 * 2. Notify original acknowledger first (important tier)
 * 3. Schedule next cycle if under max
 * 4. Mark exhausted when max cycles reached
 *
 * @param data - Re-escalation job data
 */
export async function executeReEscalation(
	data: ReEscalationJobData,
): Promise<void> {
	const { alertId, escalationId, acknowledgedBy, policyId, cycle } = data;

	// 1. Check alert is still acknowledged
	const alert = await db.alert.findFirst({
		where: { id: alertId },
	});

	if (!alert || alert.state !== "acknowledged") {
		// Alert resolved or no longer exists - stop re-escalation
		return;
	}

	const escalation = await db.alertEscalation.findFirst({
		where: { id: escalationId },
	});

	if (!escalation || escalation.escalationStatus !== "acknowledged") {
		// Escalation no longer in acknowledged state
		return;
	}

	// 2. Notify original acknowledger first (if known)
	if (acknowledgedBy) {
		const resolution = await resolveNotificationChannel(
			acknowledgedBy,
			alert.organizationId,
			"important", // Re-escalation is important tier
		);

		await notificationQueue.add("send-notification", {
			userId: acknowledgedBy,
			alertId,
			tier: "important",
			channel: resolution.channel,
			destination: resolution.destination,
			escalationId,
		});

		// Log re-escalation notification
		await db.alertAuditLog.create({
			data: {
				alertId,
				action: "re_escalation_notified",
				actorId: null,
				metadata: JSON.stringify({
					cycle,
					notifiedUser: acknowledgedBy,
				}),
			},
		});
	}

	// 3. Check if we should schedule next cycle
	if (cycle < DEFAULT_MAX_RE_ESCALATION_CYCLES) {
		// Schedule next cycle
		let timeoutMinutes = DEFAULT_RE_ESCALATION_TIMEOUT_MINUTES;

		if (policyId) {
			const policy = await db.notificationPolicy.findFirst({
				where: { id: policyId },
			});

			if (policy?.autoResolveTimeoutMinutes) {
				timeoutMinutes = policy.autoResolveTimeoutMinutes;
			}
		}

		const delayMs = timeoutMinutes * 60 * 1000;
		const nextCycle = cycle + 1;

		await escalationQueue.add(
			"re-escalation-check",
			{
				alertId,
				escalationId,
				acknowledgedBy,
				policyId,
				cycle: nextCycle,
			},
			{
				delay: delayMs,
				jobId: `re_escalation_${alertId}_cycle_${nextCycle}`,
			},
		);

		// Log cycle schedule
		await db.alertAuditLog.create({
			data: {
				alertId,
				action: "re_escalation_scheduled",
				actorId: null,
				metadata: JSON.stringify({
					nextCycle,
					timeoutMinutes,
				}),
			},
		});
	} else {
		// 4. Max cycles reached - mark escalation as exhausted
		await markEscalationExhausted(escalationId);

		// Log exhaustion
		await db.alertAuditLog.create({
			data: {
				alertId,
				action: "re_escalation_exhausted",
				actorId: null,
				metadata: JSON.stringify({
					maxCycles: DEFAULT_MAX_RE_ESCALATION_CYCLES,
				}),
			},
		});
	}
}
