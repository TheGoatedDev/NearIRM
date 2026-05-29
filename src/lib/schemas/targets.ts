import { z } from "zod";
import type { NotificationTargetType } from "@/lib/schemas/enums";

export const emailConfigSchema = z.object({
	email: z.string().email(),
});

export const webpushConfigSchema = z.object({
	endpoint: z.string().url(),
	keys: z.object({
		p256dh: z.string().min(1),
		auth: z.string().min(1),
	}),
});

export const slackConfigSchema = z.object({
	webhookUrl: z.string().url(),
});

export const webhookConfigSchema = z.object({
	url: z.string().url(),
});

export const discordConfigSchema = z.object({
	webhookUrl: z.string().url(),
});

const pushoverIdentifierSchema = z
	.string()
	.regex(/^[A-Za-z0-9]{30}$/, "Must be a 30-character Pushover identifier");

export const pushoverConfigSchema = z.object({
	appToken: pushoverIdentifierSchema,
	userKey: pushoverIdentifierSchema,
});

export const targetConfigSchema = z.discriminatedUnion("type", [
	z.object({ type: z.literal("email"), config: emailConfigSchema }),
	z.object({ type: z.literal("webpush"), config: webpushConfigSchema }),
	z.object({ type: z.literal("slack"), config: slackConfigSchema }),
	z.object({ type: z.literal("webhook"), config: webhookConfigSchema }),
	z.object({ type: z.literal("discord"), config: discordConfigSchema }),
	z.object({ type: z.literal("pushover"), config: pushoverConfigSchema }),
]);

export type TargetConfigValue = z.infer<typeof targetConfigSchema>;

// Union of just the config values (for JSON column storage)
export type TargetConfig =
	| z.infer<typeof emailConfigSchema>
	| z.infer<typeof webpushConfigSchema>
	| z.infer<typeof slackConfigSchema>
	| z.infer<typeof webhookConfigSchema>
	| z.infer<typeof discordConfigSchema>
	| z.infer<typeof pushoverConfigSchema>;

// Type-level sync check: ensures targetConfigSchema covers all NotificationTargetTypes
type TargetConfigTypes = TargetConfigValue["type"];
type _AssertAllCovered = [NotificationTargetType] extends [TargetConfigTypes]
	? [TargetConfigTypes] extends [NotificationTargetType]
		? true
		: never
	: never;
// If this errors, a NotificationTargetType was added/removed without updating targetConfigSchema
const _syncCheck: _AssertAllCovered = true;
