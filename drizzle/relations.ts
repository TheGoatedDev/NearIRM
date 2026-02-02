import { relations } from "drizzle-orm/relations";
import {
	account,
	alert,
	alertAuditLog,
	alertDelivery,
	alertEscalation,
	integration,
	invitation,
	member,
	notificationPolicy,
	notificationTarget,
	organization,
	policyEscalationStep,
	schedule,
	scheduleLayer,
	scheduleLayerTeam,
	scheduleOverride,
	session,
	suppressionWindow,
	team,
	teamAuditLog,
	teamMember,
	user,
	userNotificationPreference,
	whatsappVerificationCodes,
} from "./schema";

export const accountRelations = relations(account, ({ one }) => ({
	user: one(user, {
		fields: [account.userId],
		references: [user.id],
	}),
}));

export const userRelations = relations(user, ({ many }) => ({
	accounts: many(account),
	alerts: many(alert),
	alertAuditLogs: many(alertAuditLog),
	alertEscalations: many(alertEscalation),
	invitations: many(invitation),
	members: many(member),
	notificationTargets: many(notificationTarget),
	policyEscalationSteps: many(policyEscalationStep),
	scheduleOverrides_approvedBy: many(scheduleOverride, {
		relationName: "scheduleOverride_approvedBy_user_id",
	}),
	scheduleOverrides_requestedBy: many(scheduleOverride, {
		relationName: "scheduleOverride_requestedBy_user_id",
	}),
	sessions: many(session),
	suppressionWindows: many(suppressionWindow),
	teamAuditLogs_actorId: many(teamAuditLog, {
		relationName: "teamAuditLog_actorId_user_id",
	}),
	teamAuditLogs_targetUserId: many(teamAuditLog, {
		relationName: "teamAuditLog_targetUserId_user_id",
	}),
	teamMembers_addedBy: many(teamMember, {
		relationName: "teamMember_addedBy_user_id",
	}),
	teamMembers_userId: many(teamMember, {
		relationName: "teamMember_userId_user_id",
	}),
	userNotificationPreferences: many(userNotificationPreference),
	whatsappVerificationCodes: many(whatsappVerificationCodes),
}));

export const alertRelations = relations(alert, ({ one, many }) => ({
	user: one(user, {
		fields: [alert.acknowledgedBy],
		references: [user.id],
	}),
	integration: one(integration, {
		fields: [alert.integrationId],
		references: [integration.id],
	}),
	organization: one(organization, {
		fields: [alert.organizationId],
		references: [organization.id],
	}),
	alertAuditLogs: many(alertAuditLog),
	alertDeliveries: many(alertDelivery),
	alertEscalations: many(alertEscalation),
}));

export const integrationRelations = relations(integration, ({ one, many }) => ({
	alerts: many(alert),
	organization: one(organization, {
		fields: [integration.organizationId],
		references: [organization.id],
	}),
}));

export const organizationRelations = relations(organization, ({ many }) => ({
	alerts: many(alert),
	alertDeliveries: many(alertDelivery),
	integrations: many(integration),
	invitations: many(invitation),
	members: many(member),
	notificationPolicies: many(notificationPolicy),
	notificationTargets: many(notificationTarget),
	schedules: many(schedule),
	suppressionWindows: many(suppressionWindow),
	teams: many(team),
	userNotificationPreferences: many(userNotificationPreference),
	whatsappVerificationCodes: many(whatsappVerificationCodes),
}));

export const alertAuditLogRelations = relations(alertAuditLog, ({ one }) => ({
	user: one(user, {
		fields: [alertAuditLog.actorId],
		references: [user.id],
	}),
	alert: one(alert, {
		fields: [alertAuditLog.alertId],
		references: [alert.id],
	}),
}));

export const alertDeliveryRelations = relations(alertDelivery, ({ one }) => ({
	alert: one(alert, {
		fields: [alertDelivery.alertId],
		references: [alert.id],
	}),
	organization: one(organization, {
		fields: [alertDelivery.organizationId],
		references: [organization.id],
	}),
	notificationTarget: one(notificationTarget, {
		fields: [alertDelivery.targetId],
		references: [notificationTarget.id],
	}),
}));

export const notificationTargetRelations = relations(
	notificationTarget,
	({ one, many }) => ({
		alertDeliveries: many(alertDelivery),
		user: one(user, {
			fields: [notificationTarget.createdById],
			references: [user.id],
		}),
		organization: one(organization, {
			fields: [notificationTarget.organizationId],
			references: [organization.id],
		}),
	}),
);

export const alertEscalationRelations = relations(
	alertEscalation,
	({ one }) => ({
		user: one(user, {
			fields: [alertEscalation.acknowledgedBy],
			references: [user.id],
		}),
		alert: one(alert, {
			fields: [alertEscalation.alertId],
			references: [alert.id],
		}),
		notificationPolicy: one(notificationPolicy, {
			fields: [alertEscalation.policyId],
			references: [notificationPolicy.id],
		}),
	}),
);

export const notificationPolicyRelations = relations(
	notificationPolicy,
	({ one, many }) => ({
		alertEscalations: many(alertEscalation),
		organization: one(organization, {
			fields: [notificationPolicy.organizationId],
			references: [organization.id],
		}),
		policyEscalationSteps: many(policyEscalationStep),
	}),
);

export const invitationRelations = relations(invitation, ({ one }) => ({
	user: one(user, {
		fields: [invitation.inviterId],
		references: [user.id],
	}),
	organization: one(organization, {
		fields: [invitation.organizationId],
		references: [organization.id],
	}),
}));

export const memberRelations = relations(member, ({ one }) => ({
	organization: one(organization, {
		fields: [member.organizationId],
		references: [organization.id],
	}),
	user: one(user, {
		fields: [member.userId],
		references: [user.id],
	}),
}));

export const policyEscalationStepRelations = relations(
	policyEscalationStep,
	({ one }) => ({
		notificationPolicy: one(notificationPolicy, {
			fields: [policyEscalationStep.policyId],
			references: [notificationPolicy.id],
		}),
		schedule: one(schedule, {
			fields: [policyEscalationStep.targetScheduleId],
			references: [schedule.id],
		}),
		team: one(team, {
			fields: [policyEscalationStep.targetTeamId],
			references: [team.id],
		}),
		user: one(user, {
			fields: [policyEscalationStep.targetUserId],
			references: [user.id],
		}),
	}),
);

export const scheduleRelations = relations(schedule, ({ one, many }) => ({
	policyEscalationSteps: many(policyEscalationStep),
	organization: one(organization, {
		fields: [schedule.organizationId],
		references: [organization.id],
	}),
	scheduleLayers: many(scheduleLayer),
	scheduleOverrides: many(scheduleOverride),
}));

export const teamRelations = relations(team, ({ one, many }) => ({
	policyEscalationSteps: many(policyEscalationStep),
	scheduleLayerTeams: many(scheduleLayerTeam),
	scheduleOverrides_originalTeamId: many(scheduleOverride, {
		relationName: "scheduleOverride_originalTeamId_team_id",
	}),
	scheduleOverrides_replacementTeamId: many(scheduleOverride, {
		relationName: "scheduleOverride_replacementTeamId_team_id",
	}),
	organization: one(organization, {
		fields: [team.organizationId],
		references: [organization.id],
	}),
	teamAuditLogs: many(teamAuditLog),
	teamMembers: many(teamMember),
}));

export const scheduleLayerRelations = relations(
	scheduleLayer,
	({ one, many }) => ({
		schedule: one(schedule, {
			fields: [scheduleLayer.scheduleId],
			references: [schedule.id],
		}),
		scheduleLayerTeams: many(scheduleLayerTeam),
	}),
);

export const scheduleLayerTeamRelations = relations(
	scheduleLayerTeam,
	({ one }) => ({
		scheduleLayer: one(scheduleLayer, {
			fields: [scheduleLayerTeam.layerId],
			references: [scheduleLayer.id],
		}),
		team: one(team, {
			fields: [scheduleLayerTeam.teamId],
			references: [team.id],
		}),
	}),
);

export const scheduleOverrideRelations = relations(
	scheduleOverride,
	({ one }) => ({
		user_approvedBy: one(user, {
			fields: [scheduleOverride.approvedBy],
			references: [user.id],
			relationName: "scheduleOverride_approvedBy_user_id",
		}),
		team_originalTeamId: one(team, {
			fields: [scheduleOverride.originalTeamId],
			references: [team.id],
			relationName: "scheduleOverride_originalTeamId_team_id",
		}),
		team_replacementTeamId: one(team, {
			fields: [scheduleOverride.replacementTeamId],
			references: [team.id],
			relationName: "scheduleOverride_replacementTeamId_team_id",
		}),
		user_requestedBy: one(user, {
			fields: [scheduleOverride.requestedBy],
			references: [user.id],
			relationName: "scheduleOverride_requestedBy_user_id",
		}),
		schedule: one(schedule, {
			fields: [scheduleOverride.scheduleId],
			references: [schedule.id],
		}),
	}),
);

export const sessionRelations = relations(session, ({ one }) => ({
	user: one(user, {
		fields: [session.userId],
		references: [user.id],
	}),
}));

export const suppressionWindowRelations = relations(
	suppressionWindow,
	({ one }) => ({
		user: one(user, {
			fields: [suppressionWindow.createdBy],
			references: [user.id],
		}),
		organization: one(organization, {
			fields: [suppressionWindow.organizationId],
			references: [organization.id],
		}),
	}),
);

export const teamAuditLogRelations = relations(teamAuditLog, ({ one }) => ({
	user_actorId: one(user, {
		fields: [teamAuditLog.actorId],
		references: [user.id],
		relationName: "teamAuditLog_actorId_user_id",
	}),
	user_targetUserId: one(user, {
		fields: [teamAuditLog.targetUserId],
		references: [user.id],
		relationName: "teamAuditLog_targetUserId_user_id",
	}),
	team: one(team, {
		fields: [teamAuditLog.teamId],
		references: [team.id],
	}),
}));

export const teamMemberRelations = relations(teamMember, ({ one }) => ({
	user_addedBy: one(user, {
		fields: [teamMember.addedBy],
		references: [user.id],
		relationName: "teamMember_addedBy_user_id",
	}),
	team: one(team, {
		fields: [teamMember.teamId],
		references: [team.id],
	}),
	user_userId: one(user, {
		fields: [teamMember.userId],
		references: [user.id],
		relationName: "teamMember_userId_user_id",
	}),
}));

export const userNotificationPreferenceRelations = relations(
	userNotificationPreference,
	({ one }) => ({
		organization: one(organization, {
			fields: [userNotificationPreference.organizationId],
			references: [organization.id],
		}),
		user: one(user, {
			fields: [userNotificationPreference.userId],
			references: [user.id],
		}),
	}),
);

export const whatsappVerificationCodesRelations = relations(
	whatsappVerificationCodes,
	({ one }) => ({
		organization: one(organization, {
			fields: [whatsappVerificationCodes.organizationId],
			references: [organization.id],
		}),
		user: one(user, {
			fields: [whatsappVerificationCodes.userId],
			references: [user.id],
		}),
	}),
);
