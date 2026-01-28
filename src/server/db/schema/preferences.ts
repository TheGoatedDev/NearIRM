import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	mysqlEnum,
	mysqlTable,
	timestamp,
	uniqueIndex,
	varchar,
} from "drizzle-orm/mysql-core";
import { organization, user } from "./better-auth";

// ============================================================================
// Enums
// ============================================================================

export const notificationChannel = mysqlEnum("notification_channel", [
	"push",
	"whatsapp_message",
	"whatsapp_call",
]);

// ============================================================================
// User Notification Preferences
// ============================================================================

export const userNotificationPreferences = mysqlTable(
	"user_notification_preference",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		standardChannel: mysqlEnum("standard_channel", [
			"push",
			"whatsapp_message",
			"whatsapp_call",
		])
			.default("push")
			.notNull(),
		importantChannel: mysqlEnum("important_channel", [
			"push",
			"whatsapp_message",
			"whatsapp_call",
		])
			.default("push")
			.notNull(),
		criticalChannel: mysqlEnum("critical_channel", [
			"push",
			"whatsapp_message",
			"whatsapp_call",
		])
			.default("push")
			.notNull(),
		whatsappPhoneNumber: varchar("whatsapp_phone_number", { length: 20 }),
		whatsappVerified: boolean("whatsapp_verified").default(false).notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("user_pref_user_idx").on(table.userId),
		index("user_pref_org_idx").on(table.organizationId),
		uniqueIndex("user_pref_unique_idx").on(table.userId, table.organizationId),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const userNotificationPreferencesRelations = relations(
	userNotificationPreferences,
	({ one }) => ({
		user: one(user, {
			fields: [userNotificationPreferences.userId],
			references: [user.id],
		}),
		organization: one(organization, {
			fields: [userNotificationPreferences.organizationId],
			references: [organization.id],
		}),
	}),
);
