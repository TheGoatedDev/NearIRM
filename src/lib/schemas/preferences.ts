import { z } from "zod";
import { NOTIFICATION_CHANNELS, NOTIFICATION_TIERS } from "@/lib/schemas/enums";

export const channelSchema = z.enum(NOTIFICATION_CHANNELS);
export const severityTierSchema = z.enum(NOTIFICATION_TIERS);
export const phoneNumberSchema = z
	.string()
	.regex(/^\+[1-9]\d{1,14}$/, "Phone number must be in E.164 format")
	.optional();
