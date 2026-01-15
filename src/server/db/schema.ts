import { relations } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";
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

export const organization = mysqlTable(
	"organization",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		name: text("name").notNull(),
		slug: varchar("slug", { length: 255 }).notNull().unique(),
		logo: text("logo"),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [index("organization_slug_idx").on(t.slug)],
);

export const organizationMember = mysqlTable(
	"organization_member",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		userId: varchar("user_id", { length: 24 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		role: varchar("role", { length: 64 }).notNull(),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("org_member_org_idx").on(t.organizationId),
		index("org_member_user_idx").on(t.userId),
	],
);

export const organizationInvitation = mysqlTable(
	"organization_invitation",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		email: varchar("email", { length: 255 }).notNull(),
		role: varchar("role", { length: 64 }).notNull(),
		invitedById: varchar("invited_by_id", { length: 24 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		token: varchar("token", { length: 255 }).notNull().unique(),
		expiresAt: timestamp("expires_at").notNull(),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [
		index("org_invite_org_idx").on(t.organizationId),
		index("org_invite_email_idx").on(t.email),
	],
);

export const organizationRole = mysqlTable(
	"organization_role",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 128 }).notNull(),
		description: text("description"),
		createdAt: timestamp("created_at")
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: timestamp("updated_at")
			.$defaultFn(() => new Date())
			.notNull(),
	},
	(t) => [index("org_role_org_idx").on(t.organizationId)],
);

export const severity = mysqlEnum("severity", [
	"low",
	"medium",
	"high",
	"critical",
]);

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

export const user = mysqlTable("user", {
	id: varchar("id", { length: 24 })
		.primaryKey()
		.$defaultFn(() => createId()),
	name: text("name").notNull(),
	email: varchar("email", { length: 255 }).notNull().unique(),
	emailVerified: boolean("email_verified")
		.$defaultFn(() => false)
		.notNull(),
	image: text("image"),
	createdAt: timestamp("created_at")
		.$defaultFn(() => new Date())
		.notNull(),
	updatedAt: timestamp("updated_at")
		.$defaultFn(() => new Date())
		.notNull(),
});

export const session = mysqlTable("session", {
	id: varchar("id", { length: 24 })
		.primaryKey()
		.$defaultFn(() => createId()),
	expiresAt: timestamp("expires_at").notNull(),
	token: varchar("token", { length: 255 }).notNull().unique(),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: varchar("user_id", { length: 24 })
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
});

export const account = mysqlTable("account", {
	id: varchar("id", { length: 24 })
		.primaryKey()
		.$defaultFn(() => createId()),
	accountId: varchar("account_id", { length: 24 }).notNull(),
	providerId: varchar("provider_id", { length: 24 }).notNull(),
	userId: varchar("user_id", { length: 24 })
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at"),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
});

export const verification = mysqlTable("verification", {
	id: varchar("id", { length: 24 })
		.primaryKey()
		.$defaultFn(() => createId()),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	createdAt: timestamp("created_at").$defaultFn(() => new Date()),
	updatedAt: timestamp("updated_at").$defaultFn(() => new Date()),
});

export const usersRelations = relations(user, ({ many }) => ({
	accounts: many(account),
	sessions: many(session),
}));

export const accountsRelations = relations(account, ({ one }) => ({
	user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const sessionsRelations = relations(session, ({ one }) => ({
	user: one(user, { fields: [session.userId], references: [user.id] }),
}));

export const organizationRelations = relations(organization, ({ many }) => ({
	members: many(organizationMember),
	alerts: many(alerts),
	targets: many(notificationTargets),
	deliveries: many(alertDeliveries),
}));

export const organizationMemberRelations = relations(
	organizationMember,
	({ one }) => ({
		organization: one(organization, {
			fields: [organizationMember.organizationId],
			references: [organization.id],
		}),
		user: one(user, {
			fields: [organizationMember.userId],
			references: [user.id],
		}),
	}),
);

export const alertsRelations = relations(alerts, ({ one, many }) => ({
	organization: one(organization, {
		fields: [alerts.organizationId],
		references: [organization.id],
	}),
	createdBy: one(user, {
		fields: [alerts.createdById],
		references: [user.id],
	}),
	deliveries: many(alertDeliveries),
}));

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
