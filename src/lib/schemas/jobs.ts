import { z } from "zod";
import { NOTIFICATION_CHANNELS, NOTIFICATION_TIERS } from "@/lib/schemas/enums";

export const notificationJobDataSchema = z.object({
	userId: z.string(),
	alertId: z.string(),
	tier: z.enum(NOTIFICATION_TIERS),
	channel: z.string(),
	destination: z.string(),
	escalationId: z.string().optional(),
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
