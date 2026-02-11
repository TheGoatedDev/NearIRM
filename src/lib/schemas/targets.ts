import { z } from "zod";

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

export const targetConfigSchema = z.discriminatedUnion("type", [
	z.object({ type: z.literal("email"), config: emailConfigSchema }),
	z.object({ type: z.literal("webpush"), config: webpushConfigSchema }),
	z.object({ type: z.literal("slack"), config: slackConfigSchema }),
	z.object({ type: z.literal("webhook"), config: webhookConfigSchema }),
	z.object({ type: z.literal("discord"), config: discordConfigSchema }),
]);

export type TargetConfigValue = z.infer<typeof targetConfigSchema>;

// Union of just the config values (for JSON column storage)
export type TargetConfig =
	| z.infer<typeof emailConfigSchema>
	| z.infer<typeof webpushConfigSchema>
	| z.infer<typeof slackConfigSchema>
	| z.infer<typeof webhookConfigSchema>
	| z.infer<typeof discordConfigSchema>;
