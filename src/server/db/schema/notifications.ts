import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	json,
	mysqlEnum,
	mysqlTable,
	text,
	timestamp,
	varchar,
} from "drizzle-orm/mysql-core";
import { alerts } from "./alerts";
import { user } from "./better-auth";
import { organization } from "./better-auth";

// ============================================================================
// Notification Tables
// ============================================================================

export const notificationTargets = mysqlTable(
	"notification_target",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 128 }).notNull(),
		type: mysqlEnum("type", ["email", "webpush", "slack", "webhook"]).notNull(),
		config: json("config").notNull(),
		enabled: boolean("enabled")
			.$defaultFn(() => true)
			.notNull(),
		createdById: varchar("created_by_id", { length: 24 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("target_org_idx").on(t.organizationId),
		index("target_type_idx").on(t.type),
	],
);

export const alertDeliveries = mysqlTable(
	"alert_delivery",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alerts.id, { onDelete: "cascade" }),
		targetId: varchar("target_id", { length: 24 })
			.notNull()
			.references(() => notificationTargets.id, { onDelete: "cascade" }),
		status: mysqlEnum("status", ["pending", "sent", "failed"]).notNull(),
		error: text("error"),
		sentAt: timestamp("sent_at"),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("delivery_org_idx").on(t.organizationId),
		index("delivery_alert_idx").on(t.alertId),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const notificationTargetsRelations = relations(
	notificationTargets,
	({ one, many }) => ({
		organization: one(organization, {
			fields: [notificationTargets.organizationId],
			references: [organization.id],
		}),
		createdBy: one(user, {
			fields: [notificationTargets.createdById],
			references: [user.id],
		}),
		deliveries: many(alertDeliveries),
	}),
);

export const alertDeliveriesRelations = relations(
	alertDeliveries,
	({ one }) => ({
		organization: one(organization, {
			fields: [alertDeliveries.organizationId],
			references: [organization.id],
		}),
		alert: one(alerts, {
			fields: [alertDeliveries.alertId],
			references: [alerts.id],
		}),
		target: one(notificationTargets, {
			fields: [alertDeliveries.targetId],
			references: [notificationTargets.id],
		}),
	}),
);
