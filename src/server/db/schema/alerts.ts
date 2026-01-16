import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	index,
	mysqlEnum,
	mysqlTable,
	text,
	timestamp,
	varchar,
} from "drizzle-orm/mysql-core";
import { user } from "./better-auth";
import { organization } from "./better-auth";

// ============================================================================
// Enums
// ============================================================================

export const severity = mysqlEnum("severity", [
	"low",
	"medium",
	"high",
	"critical",
]);

// ============================================================================
// Alert Tables
// ============================================================================

export const alerts = mysqlTable(
	"alert",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		title: varchar("title", { length: 256 }).notNull(),
		body: text("body").notNull(),
		severity: severity.notNull(),
		createdById: varchar("created_by_id", { length: 24 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at").onUpdateNow(),
	},
	(t) => [
		index("alert_org_idx").on(t.organizationId),
		index("alert_severity_idx").on(t.severity),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const alertsRelations = relations(alerts, ({ one }) => ({
	organization: one(organization, {
		fields: [alerts.organizationId],
		references: [organization.id],
	}),
	createdBy: one(user, {
		fields: [alerts.createdById],
		references: [user.id],
	}),
}));
