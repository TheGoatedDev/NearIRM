/**
 * Alert Resolution Logic
 *
 * Handles resolving alerts from multiple sources:
 * - auto: System auto-resolve after timeout
 * - manual: User action from UI (requires comment)
 * - external: Resolved webhook from alerting source
 *
 * Uses idempotent pattern per RESEARCH.md Pitfall 5.
 */

import { db } from "@/server/db";
import { cancelAlertPushoverRetries } from "@/server/notifications/pushover";
import { sendResolveNotification } from "@/server/notifications/send";
import { resolutionQueue } from "@/server/queue/queues";

type ResolutionSource = "auto" | "manual" | "external";

interface ResolveResult {
	success: boolean;
	alreadyResolved?: boolean;
	error?: string;
}

/**
 * Resolve an alert with idempotent state change.
 *
 * Per CONTEXT.md:
 * - External 'resolved' always wins
 * - Manual resolution optionally includes comment
 * - Single 'resolved' status regardless of source (tracked in audit)
 *
 * @param alertId - Alert to resolve
 * @param source - Resolution source (auto, manual, external)
 * @param options - Additional options (userId, comment)
 */
export async function resolveAlert(
	alertId: string,
	source: ResolutionSource,
	options?: {
		userId?: string;
		comment?: string;
	},
): Promise<ResolveResult> {
	return db
		.$transaction(async (tx: typeof db) => {
			// Idempotent update - only if NOT already resolved (Pitfall 5)
			const result = await tx.alert.updateMany({
				where: {
					id: alertId,
					state: { not: "resolved" },
				},
				data: {
					state: "resolved",
					resolvedAt: new Date(),
				},
			});

			// Check if any rows were updated
			// Prisma updateMany returns { count: number } cleanly typed
			if (result.count === 0) {
				// Already resolved - return success but flag it
				return { success: true, alreadyResolved: true };
			}

			// Update any active escalation
			await tx.alertEscalation.updateMany({
				where: {
					alertId,
					escalationStatus: { not: "acknowledged" },
				},
				data: {
					escalationStatus: "acknowledged", // Resolved alerts are implicitly acknowledged
				},
			});

			// Audit log with source tracking
			await tx.alertAuditLog.create({
				data: {
					alertId,
					action: `resolved_${source}`,
					actorId: options?.userId ?? null, // null for auto/external
					metadata: JSON.stringify({
						source,
						...(options?.comment && { comment: options.comment }),
					}),
				},
			});

			return { success: true, alreadyResolved: false };
		})
		.then(async (result: ResolveResult) => {
			if (result.success && !result.alreadyResolved) {
				// Cancel any pending auto-resolution job (idempotent)
				await cancelAutoResolution(alertId);
				await cancelAlertPushoverRetries(alertId);
				// Notify everyone who was previously notified
				await sendResolveNotification({
					alertId,
					source,
					userId: options?.userId,
				});
			}
			return result;
		});
}

/**
 * Schedule auto-resolution after acknowledgment.
 * Called when alert is acknowledged.
 *
 * @param alertId - Alert to auto-resolve
 * @param policyId - Policy that determines timeout (nullable for suppressed)
 * @param organizationId - For org default lookup
 */
export async function scheduleAutoResolution(
	alertId: string,
	policyId: string | null,
	organizationId: string,
): Promise<void> {
	// Get timeout from policy or use org default
	let timeoutMinutes = 60; // Default: 1 hour per RESEARCH.md

	if (policyId) {
		const policy = await db.notificationPolicy.findFirst({
			where: { id: policyId },
		});

		if (policy?.autoResolveTimeoutMinutes) {
			timeoutMinutes = policy.autoResolveTimeoutMinutes;
		}
	}

	const delayMs = timeoutMinutes * 60 * 1000;

	await resolutionQueue.add(
		"auto-resolve",
		{ alertId, organizationId },
		{
			delay: delayMs,
			jobId: `auto_resolve_${alertId}`, // Deduplication
		},
	);
}

/**
 * Cancel pending auto-resolution job.
 * Called when alert is manually resolved or receives external resolution.
 *
 * @param alertId - Alert to cancel auto-resolution for
 */
export async function cancelAutoResolution(alertId: string): Promise<void> {
	const jobId = `auto_resolve_${alertId}`;
	const job = await resolutionQueue.getJob(jobId);

	if (job) {
		await job.remove();
	}
}
