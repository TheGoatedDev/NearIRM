import { z } from "zod";
import { LABEL_MATCHER_OPERATORS } from "@/lib/schemas/enums";

// Import generated Prisma enum schemas
import { AlertSeveritySchema } from "@/lib/schemas/generated/schemas/enums/AlertSeverity.schema";
import { EscalationTargetTypeSchema } from "@/lib/schemas/generated/schemas/enums/EscalationTargetType.schema";
import { NotificationTierSchema } from "@/lib/schemas/generated/schemas/enums/NotificationTier.schema";

// Custom validation schemas for JSON column structures
export const labelMatcherSchema = z.object({
	key: z.string().min(1),
	value: z.string(), // "*" for key-exists
	operator: z.enum(LABEL_MATCHER_OPERATORS),
});

export const matchingRulesSchema = z.object({
	severity: z.array(AlertSeveritySchema).optional(),
	sources: z.array(z.string()).optional(),
	labels: z.array(labelMatcherSchema).optional(),
});

export const escalationStepSchema = z.object({
	targetType: EscalationTargetTypeSchema,
	targetTeamId: z.string().optional(),
	targetScheduleId: z.string().optional(),
	targetUserId: z.string().optional(),
	targetNotificationTargetId: z.string().optional(),
	timeoutMinutes: z.number().int().min(0).max(1440),
	notificationTier: NotificationTierSchema.default("standard"),
});

export const repeatIntervalMinutesSchema = z
	.number()
	.int()
	.min(1)
	.max(1440)
	.nullable()
	.optional();

export type LabelMatcher = z.infer<typeof labelMatcherSchema>;
export type MatchingRules = z.infer<typeof matchingRulesSchema>;
export type EscalationStep = z.infer<typeof escalationStepSchema>;
