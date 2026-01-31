import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	int,
	json,
	mysqlEnum,
	mysqlTable,
	text,
	timestamp,
	varchar,
} from "drizzle-orm/mysql-core";
import { organization, user } from "./better-auth";
import { integrations } from "./integrations";
import { alertEscalations } from "./policies";

// ============================================================================
// Enums
// ============================================================================

export const alertSeverity = mysqlEnum("alert_severity", [
	"critical",
	"high",
	"medium",
	"low",
	"info",
]);

export const alertState = mysqlEnum("alert_state", [
	"firing",
	"acknowledged",
	"resolved",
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
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		integrationId: varchar("integration_id", { length: 24 })
			.notNull()
			.references(() => integrations.id, { onDelete: "cascade" }),
		incidentKey: varchar("incident_key", { length: 64 }).notNull(),
		alertname: varchar("alertname", { length: 255 }).notNull(),
		severity: alertSeverity.notNull(),
		state: alertState.default("firing").notNull(),
		labels: json("labels").$type<Record<string, string>>().notNull(),
		annotations: json("annotations").$type<Record<string, string>>(),
		source: varchar("source", { length: 50 }).notNull(),
		rawPayload: json("raw_payload").$type<Record<string, unknown>>(),
		occurrenceCount: int("occurrence_count").default(1).notNull(),
		firstSeenAt: timestamp("first_seen_at", { fsp: 3 })
			.defaultNow()
			.notNull(),
		lastSeenAt: timestamp("last_seen_at", { fsp: 3 }).defaultNow().notNull(),
		acknowledgedAt: timestamp("acknowledged_at", { fsp: 3 }),
		acknowledgedBy: varchar("acknowledged_by", { length: 36 }).references(
			() => user.id,
		),
		resolvedAt: timestamp("resolved_at", { fsp: 3 }),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("alert_org_idx").on(table.organizationId),
		index("alert_severity_idx").on(table.severity),
		index("alert_integration_idx").on(table.integrationId),
		index("alert_incident_key_idx").on(table.incidentKey),
		index("alert_state_idx").on(table.state),
		index("alert_last_seen_idx").on(table.lastSeenAt),
	],
);

export const alertAuditLog = mysqlTable(
	"alert_audit_log",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alerts.id, { onDelete: "cascade" }),
		action: varchar("action", { length: 100 }).notNull(),
		actorId: varchar("actor_id", { length: 36 }).references(() => user.id),
		metadata: text("metadata"),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
	},
	(table) => [
		index("alert_audit_alert_idx").on(table.alertId),
		index("alert_audit_created_idx").on(table.createdAt),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const alertsRelations = relations(alerts, ({ one, many }) => ({
	organization: one(organization, {
		fields: [alerts.organizationId],
		references: [organization.id],
	}),
	integration: one(integrations, {
		fields: [alerts.integrationId],
		references: [integrations.id],
	}),
	acknowledgedByUser: one(user, {
		fields: [alerts.acknowledgedBy],
		references: [user.id],
	}),
	auditLog: many(alertAuditLog),
	escalations: many(alertEscalations),
}));

export const alertAuditLogRelations = relations(alertAuditLog, ({ one }) => ({
	alert: one(alerts, {
		fields: [alertAuditLog.alertId],
		references: [alerts.id],
	}),
	actor: one(user, {
		fields: [alertAuditLog.actorId],
		references: [user.id],
	}),
}));
