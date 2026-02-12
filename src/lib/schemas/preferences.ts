import { z } from "zod";

// Re-export from generated Prisma schemas
export { NotificationChannelSchema as channelSchema } from "@/lib/schemas/generated/schemas/enums/NotificationChannel.schema";
export { NotificationTierSchema as severityTierSchema } from "@/lib/schemas/generated/schemas/enums/NotificationTier.schema";

// Custom validation schema with regex
export const phoneNumberSchema = z
	.string()
	.regex(/^\+[1-9]\d{1,14}$/, "Phone number must be in E.164 format")
	.optional();
