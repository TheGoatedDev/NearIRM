import { z } from "zod";

// Import generated Prisma enum schemas
import { NotificationTierSchema } from "@/lib/schemas/generated/schemas/enums/NotificationTier.schema";

// BullMQ job payload schemas (not database models - keep manual)
export const notificationJobDataSchema = z.object({
	userId: z.string(),
	alertId: z.string(),
	tier: NotificationTierSchema,
	channel: z.string(),
	destination: z.string(),
	escalationId: z.string().optional(),
	notificationType: z.enum(["escalation", "resolved"]).default("escalation"),
	resolutionSource: z.enum(["auto", "manual", "external"]).optional(),
	resolvedByUserId: z.string().optional(),
});
export type NotificationJobData = z.infer<typeof notificationJobDataSchema>;

export const resolutionJobDataSchema = z.object({
	alertId: z.string(),
	organizationId: z.string(),
});
export type ResolutionJobData = z.infer<typeof resolutionJobDataSchema>;

export const escalationJobDataSchema = z.object({
	alertId: z.string(),
	escalationId: z.string(),
	policyId: z.string(),
	stepNumber: z.number().int(),
	organizationId: z.string(),
});
export type EscalationJobData = z.infer<typeof escalationJobDataSchema>;

export const reEscalationJobDataSchema = z.object({
	alertId: z.string(),
	escalationId: z.string(),
	acknowledgedBy: z.string().nullable(),
	policyId: z.string().nullable(),
	cycle: z.number().int(),
});
export type ReEscalationJobData = z.infer<typeof reEscalationJobDataSchema>;
