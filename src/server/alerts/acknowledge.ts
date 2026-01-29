/**
 * Alert Acknowledgment Logic
 *
 * Handles acknowledging alerts via user action or token validation.
 * Uses transactions for atomic state changes per RESEARCH.md Pitfall 3.
 */

import { eq, and, ne } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";
import { db } from "@/server/db";
import { alerts, alertAuditLog } from "@/server/db/schema/alerts";
import { alertEscalations } from "@/server/db/schema/policies";
import { validateAckToken, consumeAckToken } from "./tokens";
import { stopEscalation } from "@/lib/policies/escalation";

// ============================================================================
// Types
// ============================================================================

export interface AcknowledgeResult {
	success: boolean;
	error?: string;
}

// ============================================================================
// Internal Types for Transaction Results
// ============================================================================

interface TransactionResult {
	success: boolean;
	error?: string;
	escalationId?: string;
}

// ============================================================================
// Helper Function for Auto-Resolution Scheduling
// ============================================================================

/**
 * Schedule auto-resolution for acknowledged alert.
 * Deferred import to avoid circular dependency with resolve.ts (05-03 runs in parallel).
 */
async function scheduleAutoResolutionIfAvailable(
	alertId: string,
	policyId: string,
	organizationId: string,
): Promise<void> {
	try {
		// Dynamic import to avoid circular dependency
		const resolveModule = await import("./resolve");
		if (resolveModule.scheduleAutoResolution) {
			await resolveModule.scheduleAutoResolution(
				alertId,
				policyId,
				organizationId,
			);
		}
	} catch (error) {
		// resolve.ts not available yet (parallel plan 05-03)
		// This is expected during plan execution - auto-resolution will be added when 05-03 completes
		console.warn(
			`Auto-resolution scheduling not available (resolve.ts pending from 05-03): ${error}`,
		);
	}
}

// ============================================================================
// Public Functions
// ============================================================================

/**
 * Acknowledge alert by user action (authenticated user).
 *
 * @param alertId - Alert to acknowledge
 * @param userId - User performing acknowledgment
 * @returns Success/error result
 */
export async function acknowledgeAlert(
	alertId: string,
	userId: string,
): Promise<AcknowledgeResult> {
	return db
		.transaction(async (tx): Promise<TransactionResult> => {
			// Check alert exists and is not already resolved
			const alert = await tx.query.alerts.findFirst({
				where: eq(alerts.id, alertId),
			});

			if (!alert) {
				return { success: false, error: "Alert not found" };
			}

			if (alert.state === "resolved") {
				return { success: false, error: "Alert already resolved" };
			}

			if (alert.state === "acknowledged") {
				// Already acknowledged - idempotent success
				return { success: true };
			}

			// Update alert state
			await tx
				.update(alerts)
				.set({
					state: "acknowledged",
					acknowledgedAt: new Date(),
					acknowledgedBy: userId,
				})
				.where(eq(alerts.id, alertId));

			// Update escalation status
			const escalation = await tx.query.alertEscalations.findFirst({
				where: and(
					eq(alertEscalations.alertId, alertId),
					ne(alertEscalations.escalationStatus, "acknowledged"),
				),
			});

			if (escalation) {
				await tx
					.update(alertEscalations)
					.set({
						escalationStatus: "acknowledged",
						acknowledgedAt: new Date(),
						acknowledgedBy: userId,
					})
					.where(eq(alertEscalations.id, escalation.id));
			}

			// Audit log
			await tx.insert(alertAuditLog).values({
				id: createId(),
				alertId,
				action: "acknowledged",
				actorId: userId,
				metadata: JSON.stringify({ method: "user_action" }),
			});

			return { success: true, escalationId: escalation?.id };
		})
		.then(async (result) => {
			// Stop escalation AFTER transaction commits (per RESEARCH.md)
			if (result.success && result.escalationId) {
				await stopEscalation(result.escalationId);

				// Schedule auto-resolution (business logic belongs here, not in API layer)
				const escalation = await db.query.alertEscalations.findFirst({
					where: eq(alertEscalations.id, result.escalationId),
					with: { alert: true },
				});

				if (escalation?.policyId && escalation.alert) {
					await scheduleAutoResolutionIfAvailable(
						alertId,
						escalation.policyId,
						escalation.alert.organizationId,
					);
				}
			}
			return { success: result.success, error: result.error };
		});
}

/**
 * Acknowledge alert by token (from deep link in notification).
 *
 * @param alertId - Alert to acknowledge
 * @param token - Acknowledgment token from URL
 * @returns Success/error result
 */
export async function acknowledgeAlertByToken(
	alertId: string,
	token: string,
): Promise<AcknowledgeResult> {
	// Validate token first (outside transaction)
	const validation = await validateAckToken(alertId, token);

	if (!validation.valid || !validation.tokenId) {
		return { success: false, error: "Invalid or expired token" };
	}

	// Consume token to prevent reuse
	await consumeAckToken(validation.tokenId);

	// Get escalation to find policy context
	const escalation = await db.query.alertEscalations.findFirst({
		where: eq(alertEscalations.alertId, alertId),
		with: {
			alert: true,
		},
	});

	if (!escalation) {
		return { success: false, error: "No active escalation for alert" };
	}

	// Use transaction for state change
	return db
		.transaction(async (tx): Promise<TransactionResult> => {
			const alert = await tx.query.alerts.findFirst({
				where: eq(alerts.id, alertId),
			});

			if (!alert || alert.state === "resolved") {
				return {
					success: false,
					error: "Alert not found or already resolved",
				};
			}

			if (alert.state === "acknowledged") {
				return { success: true }; // Idempotent
			}

			// Update alert - no acknowledgedBy since token-based (could be any notified user)
			await tx
				.update(alerts)
				.set({
					state: "acknowledged",
					acknowledgedAt: new Date(),
				})
				.where(eq(alerts.id, alertId));

			// Update escalation
			await tx
				.update(alertEscalations)
				.set({
					escalationStatus: "acknowledged",
					acknowledgedAt: new Date(),
				})
				.where(eq(alertEscalations.id, escalation.id));

			// Audit log
			await tx.insert(alertAuditLog).values({
				id: createId(),
				alertId,
				action: "acknowledged",
				actorId: null, // Token-based acknowledgment (no user context)
				metadata: JSON.stringify({ method: "deep_link_token" }),
			});

			return { success: true, escalationId: escalation.id };
		})
		.then(async (result) => {
			if (result.success && result.escalationId) {
				await stopEscalation(result.escalationId);

				// Schedule auto-resolution (business logic belongs here, not in API layer)
				// Get alert for organizationId
				const alert = await db.query.alerts.findFirst({
					where: eq(alerts.id, alertId),
				});

				if (escalation?.policyId && alert) {
					await scheduleAutoResolutionIfAvailable(
						alertId,
						escalation.policyId,
						alert.organizationId,
					);
				}
			}
			return { success: result.success, error: result.error };
		});
}
