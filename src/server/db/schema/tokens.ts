import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	index,
	mysqlTable,
	timestamp,
	varchar,
} from "drizzle-orm/mysql-core";
import { alerts } from "./alerts";

// ============================================================================
// Acknowledgment Token Tables
// ============================================================================

/**
 * Acknowledgment tokens for alert acknowledgment deep links.
 * Tokens are hashed before storage (never store plaintext).
 * Expire after 24 hours per Phase 5 CONTEXT.md decision.
 */
export const acknowledgmentTokens = mysqlTable(
	"acknowledgment_token",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alerts.id, { onDelete: "cascade" }),
		tokenHash: varchar("token_hash", { length: 64 }).notNull(), // HMAC-SHA256 hex = 64 chars
		expiresAt: timestamp("expires_at", { fsp: 3 }).notNull(),
		usedAt: timestamp("used_at", { fsp: 3 }), // null = not yet consumed
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
	},
	(table) => [
		index("ack_token_alert_idx").on(table.alertId),
		index("ack_token_expires_idx").on(table.expiresAt),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const acknowledgmentTokensRelations = relations(
	acknowledgmentTokens,
	({ one }) => ({
		alert: one(alerts, {
			fields: [acknowledgmentTokens.alertId],
			references: [alerts.id],
		}),
	}),
);
