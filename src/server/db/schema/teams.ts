import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	mysqlTable,
	text,
	timestamp,
	uniqueIndex,
	varchar,
} from "drizzle-orm/mysql-core";
import { organization, user } from "./better-auth";

export const teams = mysqlTable(
	"team",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		description: text("description"),
		isArchived: boolean("is_archived").default(false).notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("team_org_idx").on(table.organizationId),
		index("team_archived_idx").on(table.isArchived),
	],
);

export const teamMembers = mysqlTable(
	"team_member",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		teamId: varchar("team_id", { length: 24 })
			.notNull()
			.references(() => teams.id, { onDelete: "cascade" }),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		role: varchar("role", { length: 50 }).default("member").notNull(),
		addedAt: timestamp("added_at", { fsp: 3 }).defaultNow().notNull(),
		addedBy: varchar("added_by", { length: 36 })
			.notNull()
			.references(() => user.id),
	},
	(table) => [
		index("team_member_team_idx").on(table.teamId),
		index("team_member_user_idx").on(table.userId),
		uniqueIndex("team_member_unique_idx").on(table.teamId, table.userId),
	],
);

export const teamAuditLog = mysqlTable(
	"team_audit_log",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		teamId: varchar("team_id", { length: 24 })
			.notNull()
			.references(() => teams.id, { onDelete: "cascade" }),
		action: varchar("action", { length: 100 }).notNull(),
		actorId: varchar("actor_id", { length: 36 })
			.notNull()
			.references(() => user.id),
		targetUserId: varchar("target_user_id", { length: 36 }).references(
			() => user.id,
		),
		metadata: text("metadata"),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
	},
	(table) => [
		index("audit_team_idx").on(table.teamId),
		index("audit_created_idx").on(table.createdAt),
	],
);

export const teamsRelations = relations(teams, ({ many, one }) => ({
	teamMembers: many(teamMembers),
	teamAuditLog: many(teamAuditLog),
	organization: one(organization, {
		fields: [teams.organizationId],
		references: [organization.id],
	}),
}));

export const teamMembersRelations = relations(teamMembers, ({ one }) => ({
	team: one(teams, {
		fields: [teamMembers.teamId],
		references: [teams.id],
	}),
	user: one(user, {
		fields: [teamMembers.userId],
		references: [user.id],
	}),
	addedByUser: one(user, {
		fields: [teamMembers.addedBy],
		references: [user.id],
	}),
}));

export const teamAuditLogRelations = relations(teamAuditLog, ({ one }) => ({
	team: one(teams, {
		fields: [teamAuditLog.teamId],
		references: [teams.id],
	}),
	actor: one(user, {
		fields: [teamAuditLog.actorId],
		references: [user.id],
	}),
	targetUser: one(user, {
		fields: [teamAuditLog.targetUserId],
		references: [user.id],
	}),
}));
