import { db } from "@/server/db";

type TransactionClient = Omit<
	typeof db,
	"$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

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
	| "alert_auto_resolved"
	| "alert_reopened";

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
	await tx.alertAuditLog.create({
		data: {
			alertId,
			action,
			actorId: actorId ?? null,
			metadata: metadata ? JSON.stringify(metadata) : null,
		},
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
	await db.alertAuditLog.create({
		data: {
			alertId,
			action,
			actorId: actorId ?? null,
			metadata: metadata ? JSON.stringify(metadata) : null,
		},
	});
}
