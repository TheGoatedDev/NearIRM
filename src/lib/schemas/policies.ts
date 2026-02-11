import { z } from "zod";
import {
	ALERT_SEVERITIES,
	ESCALATION_TARGET_TYPES,
	LABEL_MATCHER_OPERATORS,
	NOTIFICATION_TIERS,
} from "@/lib/schemas/enums";

export const labelMatcherSchema = z.object({
	key: z.string().min(1),
	value: z.string(), // "*" for key-exists
	operator: z.enum(LABEL_MATCHER_OPERATORS),
});

export const matchingRulesSchema = z.object({
	severity: z.array(z.enum(ALERT_SEVERITIES)).optional(),
	sources: z.array(z.string()).optional(),
	labels: z.array(labelMatcherSchema).optional(),
});

export const escalationStepSchema = z.object({
	targetType: z.enum(ESCALATION_TARGET_TYPES),
	targetTeamId: z.string().optional(),
	targetScheduleId: z.string().optional(),
	targetUserId: z.string().optional(),
	targetNotificationTargetId: z.string().optional(),
	timeoutMinutes: z.number().int().min(1).max(1440),
	notificationTier: z.enum(NOTIFICATION_TIERS).default("standard"),
});

export type LabelMatcher = z.infer<typeof labelMatcherSchema>;
export type MatchingRules = z.infer<typeof matchingRulesSchema>;
export type EscalationStep = z.infer<typeof escalationStepSchema>;
