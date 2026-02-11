import { createId } from "@paralleldrive/cuid2";
import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	int,
	mysqlEnum,
	mysqlTable,
	text,
	timestamp,
	uniqueIndex,
	varchar,
} from "drizzle-orm/mysql-core";
import { OVERRIDE_STATUSES, ROTATION_TYPES } from "@/lib/schemas/enums";
import { organization, user } from "./better-auth";
import { teams } from "./teams";

// ============================================================================
// Enums
// ============================================================================

export const rotationType = mysqlEnum("rotation_type", [...ROTATION_TYPES]);

export const overrideStatus = mysqlEnum("override_status", [
	...OVERRIDE_STATUSES,
]);

// ============================================================================
// Schedule Tables
// ============================================================================

export const schedules = mysqlTable(
	"schedule",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		timezone: varchar("timezone", { length: 100 }).notNull(),
		description: text("description"),
		isActive: boolean("is_active").default(true).notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("schedule_org_idx").on(table.organizationId),
		index("schedule_active_idx").on(table.isActive),
	],
);

export const scheduleLayers = mysqlTable(
	"schedule_layer",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		scheduleId: varchar("schedule_id", { length: 24 })
			.notNull()
			.references(() => schedules.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		rotationType: rotationType.notNull(),
		rotationStartDate: timestamp("rotation_start_date", { fsp: 3 }).notNull(),
		rotationLengthSeconds: int("rotation_length_seconds").notNull(),
		handoffTime: varchar("handoff_time", { length: 8 }).notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [index("schedule_layer_schedule_idx").on(table.scheduleId)],
);

export const scheduleLayerTeams = mysqlTable(
	"schedule_layer_team",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		layerId: varchar("layer_id", { length: 24 })
			.notNull()
			.references(() => scheduleLayers.id, { onDelete: "cascade" }),
		teamId: varchar("team_id", { length: 24 })
			.notNull()
			.references(() => teams.id, { onDelete: "cascade" }),
		orderIndex: int("order_index").notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
	},
	(table) => [
		index("schedule_layer_team_layer_idx").on(table.layerId),
		index("schedule_layer_team_team_idx").on(table.teamId),
		uniqueIndex("schedule_layer_team_unique_idx").on(
			table.layerId,
			table.orderIndex,
		),
	],
);

export const scheduleOverrides = mysqlTable(
	"schedule_override",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		scheduleId: varchar("schedule_id", { length: 24 })
			.notNull()
			.references(() => schedules.id, { onDelete: "cascade" }),
		originalTeamId: varchar("original_team_id", { length: 24 })
			.notNull()
			.references(() => teams.id),
		replacementTeamId: varchar("replacement_team_id", { length: 24 })
			.notNull()
			.references(() => teams.id),
		startTime: timestamp("start_time", { fsp: 3 }).notNull(),
		endTime: timestamp("end_time", { fsp: 3 }).notNull(),
		reason: text("reason"),
		requestedBy: varchar("requested_by", { length: 36 })
			.notNull()
			.references(() => user.id),
		approvedBy: varchar("approved_by", { length: 36 }).references(
			() => user.id,
		),
		status: overrideStatus.default("pending").notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
	},
	(table) => [
		index("schedule_override_schedule_idx").on(table.scheduleId),
		index("schedule_override_status_idx").on(table.status),
		index("schedule_override_time_range_idx").on(
			table.startTime,
			table.endTime,
		),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const schedulesRelations = relations(schedules, ({ one, many }) => ({
	organization: one(organization, {
		fields: [schedules.organizationId],
		references: [organization.id],
	}),
	scheduleLayers: many(scheduleLayers),
	scheduleOverrides: many(scheduleOverrides),
}));

export const scheduleLayersRelations = relations(
	scheduleLayers,
	({ one, many }) => ({
		schedule: one(schedules, {
			fields: [scheduleLayers.scheduleId],
			references: [schedules.id],
		}),
		scheduleLayerTeams: many(scheduleLayerTeams),
	}),
);

export const scheduleLayerTeamsRelations = relations(
	scheduleLayerTeams,
	({ one }) => ({
		scheduleLayer: one(scheduleLayers, {
			fields: [scheduleLayerTeams.layerId],
			references: [scheduleLayers.id],
		}),
		team: one(teams, {
			fields: [scheduleLayerTeams.teamId],
			references: [teams.id],
		}),
	}),
);

export const scheduleOverridesRelations = relations(
	scheduleOverrides,
	({ one }) => ({
		schedule: one(schedules, {
			fields: [scheduleOverrides.scheduleId],
			references: [schedules.id],
		}),
		originalTeam: one(teams, {
			fields: [scheduleOverrides.originalTeamId],
			references: [teams.id],
		}),
		replacementTeam: one(teams, {
			fields: [scheduleOverrides.replacementTeamId],
			references: [teams.id],
		}),
		requestedByUser: one(user, {
			fields: [scheduleOverrides.requestedBy],
			references: [user.id],
		}),
		approvedByUser: one(user, {
			fields: [scheduleOverrides.approvedBy],
			references: [user.id],
		}),
	}),
);
