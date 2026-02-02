import { sql } from "drizzle-orm";
import {
	index,
	int,
	json,
	mysqlEnum,
	mysqlTable,
	primaryKey,
	text,
	timestamp,
	tinyint,
	unique,
	varchar,
} from "drizzle-orm/mysql-core";

export const account = mysqlTable(
	"account",
	{
		id: varchar({ length: 36 }).notNull(),
		accountId: text("account_id").notNull(),
		providerId: text("provider_id").notNull(),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		accessToken: text("access_token"),
		refreshToken: text("refresh_token"),
		idToken: text("id_token"),
		accessTokenExpiresAt: timestamp("access_token_expires_at", {
			fsp: 3,
			mode: "string",
		}),
		refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
			fsp: 3,
			mode: "string",
		}),
		scope: text(),
		password: text(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }).notNull(),
	},
	(table) => [
		index("account_userId_idx").on(table.userId),
		primaryKey({ columns: [table.id], name: "account_id" }),
	],
);

export const alert = mysqlTable(
	"alert",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
		integrationId: varchar("integration_id", { length: 24 })
			.notNull()
			.references(() => integration.id, { onDelete: "cascade" }),
		incidentKey: varchar("incident_key", { length: 64 }).notNull(),
		alertname: varchar({ length: 255 }).notNull(),
		alertSeverity: mysqlEnum("alert_severity", [
			"critical",
			"high",
			"medium",
			"low",
			"info",
		]).notNull(),
		alertState: mysqlEnum("alert_state", ["firing", "acknowledged", "resolved"])
			.default("firing")
			.notNull(),
		labels: json().notNull(),
		annotations: json(),
		source: varchar({ length: 50 }).notNull(),
		rawPayload: json("raw_payload"),
		occurrenceCount: int("occurrence_count").default(1).notNull(),
		firstSeenAt: timestamp("first_seen_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		lastSeenAt: timestamp("last_seen_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		acknowledgedAt: timestamp("acknowledged_at", { fsp: 3, mode: "string" }),
		acknowledgedBy: varchar("acknowledged_by", { length: 36 }).references(
			() => user.id,
		),
		resolvedAt: timestamp("resolved_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("alert_org_idx").on(table.organizationId),
		index("alert_integration_idx").on(table.integrationId),
		index("alert_incident_key_idx").on(table.incidentKey),
		index("alert_state_idx").on(table.alertState),
		index("alert_last_seen_idx").on(table.lastSeenAt),
		index("alert_severity_idx").on(table.alertSeverity),
		primaryKey({ columns: [table.id], name: "alert_id" }),
	],
);

export const alertAuditLog = mysqlTable(
	"alert_audit_log",
	{
		id: varchar({ length: 24 }).notNull(),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alert.id, { onDelete: "cascade" }),
		action: varchar({ length: 100 }).notNull(),
		actorId: varchar("actor_id", { length: 36 }).references(() => user.id),
		metadata: text(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
	},
	(table) => [
		index("alert_audit_alert_idx").on(table.alertId),
		index("alert_audit_created_idx").on(table.createdAt),
		primaryKey({ columns: [table.id], name: "alert_audit_log_id" }),
	],
);

export const alertDelivery = mysqlTable(
	"alert_delivery",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alert.id, { onDelete: "cascade" }),
		targetId: varchar("target_id", { length: 24 })
			.notNull()
			.references(() => notificationTarget.id, { onDelete: "cascade" }),
		status: mysqlEnum(["pending", "sent", "failed"]).notNull(),
		error: text(),
		sentAt: timestamp("sent_at", { mode: "string" }),
		createdAt: timestamp("created_at", { mode: "string" }).notNull(),
	},
	(table) => [
		index("delivery_org_idx").on(table.organizationId),
		index("delivery_alert_idx").on(table.alertId),
		primaryKey({ columns: [table.id], name: "alert_delivery_id" }),
	],
);

export const alertEscalation = mysqlTable(
	"alert_escalation",
	{
		id: varchar({ length: 24 }).notNull(),
		alertId: varchar("alert_id", { length: 24 })
			.notNull()
			.references(() => alert.id, { onDelete: "cascade" }),
		policyId: varchar("policy_id", { length: 24 })
			.notNull()
			.references(() => notificationPolicy.id),
		currentStepNumber: int("current_step_number").notNull(),
		escalationStatus: mysqlEnum("escalation_status", [
			"active",
			"acknowledged",
			"exhausted",
			"suppressed",
		]).notNull(),
		startedAt: timestamp("started_at", { fsp: 3, mode: "string" }).notNull(),
		lastEscalatedAt: timestamp("last_escalated_at", { fsp: 3, mode: "string" }),
		acknowledgedAt: timestamp("acknowledged_at", { fsp: 3, mode: "string" }),
		acknowledgedBy: varchar("acknowledged_by", { length: 36 }).references(
			() => user.id,
		),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("escalation_alert_idx").on(table.alertId),
		index("escalation_status_idx").on(table.escalationStatus),
		index("escalation_policy_idx").on(table.policyId),
		primaryKey({ columns: [table.id], name: "alert_escalation_id" }),
	],
);

export const integration = mysqlTable(
	"integration",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar({ length: 255 }).notNull(),
		integrationType: mysqlEnum("integration_type", [
			"grafana",
			"generic",
		]).notNull(),
		apiKeyHash: varchar("api_key_hash", { length: 64 }).notNull(),
		apiKeyPrefix: varchar("api_key_prefix", { length: 8 }).notNull(),
		isEnabled: tinyint("is_enabled").default(1).notNull(),
		severityMapping: json("severity_mapping"),
		dedupWindowHours: int("dedup_window_hours").default(24).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("integration_org_idx").on(table.organizationId),
		index("integration_type_idx").on(table.integrationType),
		index("integration_enabled_idx").on(table.isEnabled),
		primaryKey({ columns: [table.id], name: "integration_id" }),
	],
);

export const invitation = mysqlTable(
	"invitation",
	{
		id: varchar({ length: 36 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		email: varchar({ length: 255 }).notNull(),
		role: varchar({ length: 255 }),
		status: varchar({ length: 255 }).default("pending").notNull(),
		expiresAt: timestamp("expires_at", { fsp: 3, mode: "string" }).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		inviterId: varchar("inviter_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
	},
	(table) => [
		index("invitation_organizationId_idx").on(table.organizationId),
		index("invitation_email_idx").on(table.email),
		primaryKey({ columns: [table.id], name: "invitation_id" }),
	],
);

export const member = mysqlTable(
	"member",
	{
		id: varchar({ length: 36 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		role: varchar({ length: 255 }).default("member").notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" }).notNull(),
	},
	(table) => [
		index("member_organizationId_idx").on(table.organizationId),
		index("member_userId_idx").on(table.userId),
		primaryKey({ columns: [table.id], name: "member_id" }),
	],
);

export const notificationPolicy = mysqlTable(
	"notification_policy",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar({ length: 255 }).notNull(),
		description: text(),
		position: int().notNull(),
		isActive: tinyint("is_active").default(1).notNull(),
		isDefault: tinyint("is_default").default(0).notNull(),
		matchingRules: json("matching_rules").notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("policy_org_position_idx").on(table.organizationId, table.position),
		index("policy_active_idx").on(table.isActive),
		index("policy_default_idx").on(table.organizationId, table.isDefault),
		primaryKey({ columns: [table.id], name: "notification_policy_id" }),
	],
);

export const notificationTarget = mysqlTable(
	"notification_target",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 24 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar({ length: 128 }).notNull(),
		type: mysqlEnum(["email", "webpush", "slack", "webhook"]).notNull(),
		config: json().notNull(),
		enabled: tinyint().notNull(),
		createdById: varchar("created_by_id", { length: 24 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at", { mode: "string" }).notNull(),
	},
	(table) => [
		index("target_org_idx").on(table.organizationId),
		index("target_type_idx").on(table.type),
		primaryKey({ columns: [table.id], name: "notification_target_id" }),
	],
);

export const organization = mysqlTable(
	"organization",
	{
		id: varchar({ length: 36 }).notNull(),
		name: varchar({ length: 255 }).notNull(),
		slug: varchar({ length: 255 }).notNull(),
		logo: text(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" }).notNull(),
		metadata: text(),
	},
	(table) => [
		primaryKey({ columns: [table.id], name: "organization_id" }),
		unique("organization_slug_unique").on(table.slug),
		unique("organization_slug_uidx").on(table.slug),
	],
);

export const policyEscalationStep = mysqlTable(
	"policy_escalation_step",
	{
		id: varchar({ length: 24 }).notNull(),
		policyId: varchar("policy_id", { length: 24 })
			.notNull()
			.references(() => notificationPolicy.id, { onDelete: "cascade" }),
		stepNumber: int("step_number").notNull(),
		escalationTargetType: mysqlEnum("escalation_target_type", [
			"team",
			"schedule",
			"user",
		]).notNull(),
		targetTeamId: varchar("target_team_id", { length: 24 }).references(
			() => team.id,
		),
		targetScheduleId: varchar("target_schedule_id", { length: 24 }).references(
			() => schedule.id,
		),
		targetUserId: varchar("target_user_id", { length: 36 }).references(
			() => user.id,
		),
		timeoutMinutes: int("timeout_minutes").notNull(),
		notificationTier: mysqlEnum("notification_tier", [
			"standard",
			"important",
			"critical",
		]).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("step_policy_idx").on(table.policyId, table.stepNumber),
		primaryKey({ columns: [table.id], name: "policy_escalation_step_id" }),
	],
);

export const schedule = mysqlTable(
	"schedule",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar({ length: 255 }).notNull(),
		timezone: varchar({ length: 100 }).notNull(),
		description: text(),
		isActive: tinyint("is_active").default(1).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("schedule_org_idx").on(table.organizationId),
		index("schedule_active_idx").on(table.isActive),
		primaryKey({ columns: [table.id], name: "schedule_id" }),
	],
);

export const scheduleLayer = mysqlTable(
	"schedule_layer",
	{
		id: varchar({ length: 24 }).notNull(),
		scheduleId: varchar("schedule_id", { length: 24 })
			.notNull()
			.references(() => schedule.id, { onDelete: "cascade" }),
		name: varchar({ length: 255 }).notNull(),
		rotationType: mysqlEnum("rotation_type", ["weekly"]).notNull(),
		rotationStartDate: timestamp("rotation_start_date", {
			fsp: 3,
			mode: "string",
		}).notNull(),
		rotationLengthSeconds: int("rotation_length_seconds").notNull(),
		handoffTime: varchar("handoff_time", { length: 8 }).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("schedule_layer_schedule_idx").on(table.scheduleId),
		primaryKey({ columns: [table.id], name: "schedule_layer_id" }),
	],
);

export const scheduleLayerTeam = mysqlTable(
	"schedule_layer_team",
	{
		id: varchar({ length: 24 }).notNull(),
		layerId: varchar("layer_id", { length: 24 })
			.notNull()
			.references(() => scheduleLayer.id, { onDelete: "cascade" }),
		teamId: varchar("team_id", { length: 24 })
			.notNull()
			.references(() => team.id, { onDelete: "cascade" }),
		orderIndex: int("order_index").notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
	},
	(table) => [
		index("schedule_layer_team_layer_idx").on(table.layerId),
		index("schedule_layer_team_team_idx").on(table.teamId),
		primaryKey({ columns: [table.id], name: "schedule_layer_team_id" }),
		unique("schedule_layer_team_unique_idx").on(
			table.layerId,
			table.orderIndex,
		),
	],
);

export const scheduleOverride = mysqlTable(
	"schedule_override",
	{
		id: varchar({ length: 24 }).notNull(),
		scheduleId: varchar("schedule_id", { length: 24 })
			.notNull()
			.references(() => schedule.id, { onDelete: "cascade" }),
		originalTeamId: varchar("original_team_id", { length: 24 })
			.notNull()
			.references(() => team.id),
		replacementTeamId: varchar("replacement_team_id", { length: 24 })
			.notNull()
			.references(() => team.id),
		startTime: timestamp("start_time", { fsp: 3, mode: "string" }).notNull(),
		endTime: timestamp("end_time", { fsp: 3, mode: "string" }).notNull(),
		reason: text(),
		requestedBy: varchar("requested_by", { length: 36 })
			.notNull()
			.references(() => user.id),
		approvedBy: varchar("approved_by", { length: 36 }).references(
			() => user.id,
		),
		overrideStatus: mysqlEnum("override_status", [
			"pending",
			"approved",
			"rejected",
		])
			.default("pending")
			.notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
	},
	(table) => [
		index("schedule_override_schedule_idx").on(table.scheduleId),
		index("schedule_override_status_idx").on(table.overrideStatus),
		index("schedule_override_time_range_idx").on(
			table.startTime,
			table.endTime,
		),
		primaryKey({ columns: [table.id], name: "schedule_override_id" }),
	],
);

export const session = mysqlTable(
	"session",
	{
		id: varchar({ length: 36 }).notNull(),
		expiresAt: timestamp("expires_at", { fsp: 3, mode: "string" }).notNull(),
		token: varchar({ length: 255 }).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }).notNull(),
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		activeOrganizationId: text("active_organization_id"),
	},
	(table) => [
		index("session_userId_idx").on(table.userId),
		primaryKey({ columns: [table.id], name: "session_id" }),
		unique("session_token_unique").on(table.token),
	],
);

export const subscription = mysqlTable(
	"subscription",
	{
		id: varchar({ length: 36 }).notNull(),
		plan: text().notNull(),
		referenceId: text("reference_id").notNull(),
		stripeCustomerId: text("stripe_customer_id"),
		stripeSubscriptionId: text("stripe_subscription_id"),
		status: text().default(sql`('incomplete')`),
		periodStart: timestamp("period_start", { fsp: 3, mode: "string" }),
		periodEnd: timestamp("period_end", { fsp: 3, mode: "string" }),
		trialStart: timestamp("trial_start", { fsp: 3, mode: "string" }),
		trialEnd: timestamp("trial_end", { fsp: 3, mode: "string" }),
		cancelAtPeriodEnd: tinyint("cancel_at_period_end").default(0),
		cancelAt: timestamp("cancel_at", { fsp: 3, mode: "string" }),
		canceledAt: timestamp("canceled_at", { fsp: 3, mode: "string" }),
		endedAt: timestamp("ended_at", { fsp: 3, mode: "string" }),
		seats: int(),
	},
	(table) => [primaryKey({ columns: [table.id], name: "subscription_id" })],
);

export const suppressionWindow = mysqlTable(
	"suppression_window",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar({ length: 255 }).notNull(),
		reason: text(),
		startTime: timestamp("start_time", { fsp: 3, mode: "string" }).notNull(),
		endTime: timestamp("end_time", { fsp: 3, mode: "string" }).notNull(),
		createdBy: varchar("created_by", { length: 36 })
			.notNull()
			.references(() => user.id),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("suppression_org_time_idx").on(
			table.organizationId,
			table.startTime,
			table.endTime,
		),
		primaryKey({ columns: [table.id], name: "suppression_window_id" }),
	],
);

export const team = mysqlTable(
	"team",
	{
		id: varchar({ length: 24 }).notNull(),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		name: varchar({ length: 255 }).notNull(),
		description: text(),
		isArchived: tinyint("is_archived").default(0).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("team_org_idx").on(table.organizationId),
		index("team_archived_idx").on(table.isArchived),
		primaryKey({ columns: [table.id], name: "team_id" }),
	],
);

export const teamAuditLog = mysqlTable(
	"team_audit_log",
	{
		id: varchar({ length: 24 }).notNull(),
		teamId: varchar("team_id", { length: 24 })
			.notNull()
			.references(() => team.id, { onDelete: "cascade" }),
		action: varchar({ length: 100 }).notNull(),
		actorId: varchar("actor_id", { length: 36 })
			.notNull()
			.references(() => user.id),
		targetUserId: varchar("target_user_id", { length: 36 }).references(
			() => user.id,
		),
		metadata: text(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
	},
	(table) => [
		index("audit_team_idx").on(table.teamId),
		index("audit_created_idx").on(table.createdAt),
		primaryKey({ columns: [table.id], name: "team_audit_log_id" }),
	],
);

export const teamMember = mysqlTable(
	"team_member",
	{
		id: varchar({ length: 24 }).notNull(),
		teamId: varchar("team_id", { length: 24 })
			.notNull()
			.references(() => team.id, { onDelete: "cascade" }),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		role: varchar({ length: 50 }).default("member").notNull(),
		addedAt: timestamp("added_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		addedBy: varchar("added_by", { length: 36 })
			.notNull()
			.references(() => user.id),
	},
	(table) => [
		index("team_member_team_idx").on(table.teamId),
		index("team_member_user_idx").on(table.userId),
		primaryKey({ columns: [table.id], name: "team_member_id" }),
		unique("team_member_unique_idx").on(table.teamId, table.userId),
	],
);

export const user = mysqlTable(
	"user",
	{
		id: varchar({ length: 36 }).notNull(),
		name: varchar({ length: 255 }).notNull(),
		email: varchar({ length: 255 }).notNull(),
		emailVerified: tinyint("email_verified").default(0).notNull(),
		image: text(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		stripeCustomerId: text("stripe_customer_id"),
	},
	(table) => [
		primaryKey({ columns: [table.id], name: "user_id" }),
		unique("user_email_unique").on(table.email),
	],
);

export const userNotificationPreference = mysqlTable(
	"user_notification_preference",
	{
		id: varchar({ length: 24 }).notNull(),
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
		whatsappVerified: tinyint("whatsapp_verified").default(0).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" }),
	},
	(table) => [
		index("user_pref_user_idx").on(table.userId),
		index("user_pref_org_idx").on(table.organizationId),
		primaryKey({
			columns: [table.id],
			name: "user_notification_preference_id",
		}),
		unique("user_pref_unique_idx").on(table.userId, table.organizationId),
	],
);

export const verification = mysqlTable(
	"verification",
	{
		id: varchar({ length: 36 }).notNull(),
		identifier: varchar({ length: 255 }).notNull(),
		value: text().notNull(),
		expiresAt: timestamp("expires_at", { fsp: 3, mode: "string" }).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
		updatedAt: timestamp("updated_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
	},
	(table) => [
		index("verification_identifier_idx").on(table.identifier),
		primaryKey({ columns: [table.id], name: "verification_id" }),
	],
);

export const whatsappVerificationCodes = mysqlTable(
	"whatsapp_verification_codes",
	{
		id: varchar({ length: 30 }).notNull(),
		userId: varchar("user_id", { length: 36 })
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		organizationId: varchar("organization_id", { length: 36 })
			.notNull()
			.references(() => organization.id, { onDelete: "cascade" }),
		phoneNumber: varchar("phone_number", { length: 20 }).notNull(),
		code: varchar({ length: 6 }).notNull(),
		expiresAt: timestamp("expires_at", { fsp: 3, mode: "string" }).notNull(),
		createdAt: timestamp("created_at", { fsp: 3, mode: "string" })
			.default(sql`(now())`)
			.notNull(),
	},
	(table) => [
		index("whatsapp_verification_expires_at_idx").on(table.expiresAt),
		primaryKey({ columns: [table.id], name: "whatsapp_verification_codes_id" }),
		unique("whatsapp_verification_user_org_idx").on(
			table.userId,
			table.organizationId,
		),
	],
);
