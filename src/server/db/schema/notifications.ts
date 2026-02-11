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
import {
	ALERT_DELIVERY_STATUSES,
	DELIVERY_STATUSES,
	NOTIFICATION_TARGET_TYPES,
} from "@/lib/schemas/enums";
import type { TargetConfig } from "@/lib/schemas/targets";
import { alerts } from "./alerts";
import { organization, user } from "./better-auth";
import { alertEscalations, policyEscalationSteps } from "./policies";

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
		type: mysqlEnum("type", [...NOTIFICATION_TARGET_TYPES]).notNull(),
		config: json("config").$type<TargetConfig>().notNull(),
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
		status: mysqlEnum("status", [...ALERT_DELIVERY_STATUSES]).notNull(),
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

/**
 * Notification delivery tracking with channel-specific status lifecycle.
 * Tracks sent/delivered/read status based on channel capabilities.
 * Each notification attempt to a user creates a delivery record.
 */
export const notificationDeliveries = mysqlTable(
	"notification_delivery",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alerts.id, { onDelete: "cascade" }),
		escalationId: varchar("escalation_id", { length: 24 }).references(
			() => alertEscalations.id,
		), // nullable - tracks which escalation step
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id),
		channel: varchar("channel", { length: 20 }).notNull(), // email, push, slack, webhook, whatsapp
		destination: varchar("destination", { length: 255 }).notNull(), // email address, device token, webhook URL, phone number
		tier: varchar("tier", { length: 20 }).notNull(), // standard, important, critical

		// Delivery status tracking (channel-specific per RESEARCH.md)
		status: mysqlEnum("delivery_status", [...DELIVERY_STATUSES]).notNull(),
		sentAt: timestamp("sent_at", { fsp: 3 }),
		deliveredAt: timestamp("delivered_at", { fsp: 3 }),
		readAt: timestamp("read_at", { fsp: 3 }),
		providerMessageId: varchar("provider_message_id", { length: 255 }), // for webhook confirmation matching
		error: text("error"), // error message if failed
		attemptNumber: int("attempt_number").default(1).notNull(),

		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("notification_delivery_alert_user_idx").on(
			table.alertId,
			table.userId,
		),
		index("notification_delivery_provider_msg_idx").on(table.providerMessageId),
		index("notification_delivery_status_idx").on(table.status),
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
		escalationSteps: many(policyEscalationSteps),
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

export const notificationDeliveriesRelations = relations(
	notificationDeliveries,
	({ one }) => ({
		alert: one(alerts, {
			fields: [notificationDeliveries.alertId],
			references: [alerts.id],
		}),
		escalation: one(alertEscalations, {
			fields: [notificationDeliveries.escalationId],
			references: [alertEscalations.id],
		}),
		user: one(user, {
			fields: [notificationDeliveries.userId],
			references: [user.id],
		}),
	}),
);
