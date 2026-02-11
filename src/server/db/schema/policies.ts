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
	ESCALATION_STATUSES,
	ESCALATION_TARGET_TYPES,
	NOTIFICATION_TIERS,
	RE_ACK_BEHAVIORS,
} from "@/lib/schemas/enums";
import { alerts } from "./alerts";
import { organization, user } from "./better-auth";
import { notificationTargets } from "./notifications";
import { schedules } from "./schedules";
import { teams } from "./teams";

// ============================================================================
// TypeScript Interfaces for JSON columns
// ============================================================================

export interface LabelMatcher {
	key: string;
	value: string; // "*" for key-exists
	operator: "equals" | "exists";
}

export interface MatchingRules {
	severity?: Array<"critical" | "high" | "medium" | "low" | "info">;
	sources?: string[];
	labels?: LabelMatcher[];
}

// ============================================================================
// Enums
// ============================================================================

export const escalationTargetType = mysqlEnum("escalation_target_type", [
	...ESCALATION_TARGET_TYPES,
]);

export const notificationTier = mysqlEnum("notification_tier", [
	...NOTIFICATION_TIERS,
]);

export const escalationStatus = mysqlEnum("escalation_status", [
	...ESCALATION_STATUSES,
]);

// Inline enum definition to avoid Drizzle column name collision per 03-02 decision
const reAckBehaviorEnum = mysqlEnum("re_ack_behavior", [...RE_ACK_BEHAVIORS]);

// ============================================================================
// Policy Tables
// ============================================================================

export const notificationPolicies = mysqlTable(
	"notification_policy",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		description: text("description"),
		position: int("position").notNull(),
		isActive: boolean("is_active").default(true).notNull(),
		isDefault: boolean("is_default").default(false).notNull(),
		matchingRules: json("matching_rules").$type<MatchingRules>().notNull(),

		// Alert lifecycle configuration
		autoResolveTimeoutMinutes: int("auto_resolve_timeout_minutes"), // null = use org default of 60 minutes
		reAckBehavior: reAckBehaviorEnum.default("keep_acknowledged").notNull(), // 'clear_on_fire' or 'keep_acknowledged'

		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("policy_org_position_idx").on(table.organizationId, table.position),
		index("policy_active_idx").on(table.isActive),
		index("policy_default_idx").on(table.organizationId, table.isDefault),
	],
);

export const policyEscalationSteps = mysqlTable(
	"policy_escalation_step",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		policyId: varchar("policy_id", { length: 24 })
			.notNull()
			.references(() => notificationPolicies.id, { onDelete: "cascade" }),
		stepNumber: int("step_number").notNull(),
		targetType: escalationTargetType.notNull(),
		targetTeamId: varchar("target_team_id", { length: 24 }).references(
			() => teams.id,
		),
		targetScheduleId: varchar("target_schedule_id", { length: 24 }).references(
			() => schedules.id,
		),
		targetUserId: varchar("target_user_id", { length: 36 }).references(
			() => user.id,
		),
		targetNotificationTargetId: varchar("target_notif_id", {
			length: 24,
		}).references(() => notificationTargets.id, { onDelete: "set null" }),
		timeoutMinutes: int("timeout_minutes").notNull(),
		notificationTier: notificationTier.notNull(),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [index("step_policy_idx").on(table.policyId, table.stepNumber)],
);

export const alertEscalations = mysqlTable(
	"alert_escalation",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alerts.id, { onDelete: "cascade" }),
		policyId: varchar("policy_id", { length: 24 }).references(
			() => notificationPolicies.id,
		),
		currentStepNumber: int("current_step_number").notNull(),
		escalationStatus: escalationStatus.notNull(),
		startedAt: timestamp("started_at", { fsp: 3 }).notNull(),
		lastEscalatedAt: timestamp("last_escalated_at", { fsp: 3 }),
		acknowledgedAt: timestamp("acknowledged_at", { fsp: 3 }),
		acknowledgedBy: varchar("acknowledged_by", { length: 36 }).references(
			() => user.id,
		),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("escalation_alert_idx").on(table.alertId),
		index("escalation_status_idx").on(table.escalationStatus),
		index("escalation_policy_idx").on(table.policyId),
	],
);

export const suppressionWindows = mysqlTable(
	"suppression_window",
	{
		id: varchar("id", { length: 24 })
			.primaryKey()
			.$defaultFn(() => createId()),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar("name", { length: 255 }).notNull(),
		reason: text("reason"),
		startTime: timestamp("start_time", { fsp: 3 }).notNull(),
		endTime: timestamp("end_time", { fsp: 3 }).notNull(),
		createdBy: varchar("created_by", { length: 36 })
			.notNull()
			.references(() => user.id),
		createdAt: timestamp("created_at", { fsp: 3 }).defaultNow().notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(
			() => /* @__PURE__ */ new Date(),
		),
	},
	(table) => [
		index("suppression_org_time_idx").on(
			table.organizationId,
			table.startTime,
			table.endTime,
		),
	],
);

// ============================================================================
// Relations
// ============================================================================

export const notificationPoliciesRelations = relations(
	notificationPolicies,
	({ one, many }) => ({
		organization: one(organization, {
			fields: [notificationPolicies.organizationId],
			references: [organization.id],
		}),
		escalationSteps: many(policyEscalationSteps),
		alertEscalations: many(alertEscalations),
	}),
);

export const policyEscalationStepsRelations = relations(
	policyEscalationSteps,
	({ one }) => ({
		policy: one(notificationPolicies, {
			fields: [policyEscalationSteps.policyId],
			references: [notificationPolicies.id],
		}),
		targetTeam: one(teams, {
			fields: [policyEscalationSteps.targetTeamId],
			references: [teams.id],
		}),
		targetSchedule: one(schedules, {
			fields: [policyEscalationSteps.targetScheduleId],
			references: [schedules.id],
		}),
		targetUser: one(user, {
			fields: [policyEscalationSteps.targetUserId],
			references: [user.id],
		}),
		targetNotificationTarget: one(notificationTargets, {
			fields: [policyEscalationSteps.targetNotificationTargetId],
			references: [notificationTargets.id],
		}),
	}),
);

export const alertEscalationsRelations = relations(
	alertEscalations,
	({ one }) => ({
		alert: one(alerts, {
			fields: [alertEscalations.alertId],
			references: [alerts.id],
		}),
		policy: one(notificationPolicies, {
			fields: [alertEscalations.policyId],
			references: [notificationPolicies.id],
		}),
		acknowledgedByUser: one(user, {
			fields: [alertEscalations.acknowledgedBy],
			references: [user.id],
		}),
	}),
);

export const suppressionWindowsRelations = relations(
	suppressionWindows,
	({ one }) => ({
		organization: one(organization, {
			fields: [suppressionWindows.organizationId],
			references: [organization.id],
		}),
		createdByUser: one(user, {
			fields: [suppressionWindows.createdBy],
			references: [user.id],
		}),
	}),
);
