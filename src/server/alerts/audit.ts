import { createId } from "@paralleldrive/cuid2";
import { db } from "@/server/db";
import { alertAuditLog } from "@/server/db/schema/alerts";

type TransactionClient = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Alert audit actions
 */
export type AlertAuditAction =
	| "alert_created"
	| "alert_deduplicated"
	| "alert_acknowledged"
	| "alert_resolved"
	| "alert_state_changed"
	| "alert_severity_changed"
	| "alert_auto_resolved";

/**
 * Create an audit log entry for alert state changes.
 * Follows the pattern from teams.ts createAuditEntry.
 *
 * @param tx - Database transaction client
 * @param alertId - ID of the alert being logged
 * @param action - Type of action being performed
 * @param metadata - Additional context for the action (will be JSON stringified)
 * @param actorId - User ID if user-initiated, undefined/null for system actions
 */
export async function createAlertAuditEntry(
	tx: TransactionClient,
	alertId: string,
	action: AlertAuditAction,
	metadata?: Record<string, unknown>,
	actorId?: string | null,
): Promise<void> {
	await tx.insert(alertAuditLog).values({
		id: createId(),
		alertId,
		action,
		actorId: actorId ?? null,
		metadata: metadata ? JSON.stringify(metadata) : null,
	});
}

/**
 * Create audit entry outside of transaction (for standalone operations)
 */
export async function logAlertAudit(
	alertId: string,
	action: AlertAuditAction,
	metadata?: Record<string, unknown>,
	actorId?: string | null,
): Promise<void> {
	await db.insert(alertAuditLog).values({
		id: createId(),
		alertId,
		action,
		actorId: actorId ?? null,
		metadata: metadata ? JSON.stringify(metadata) : null,
	});
}
