import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { isChannelDisabled } from "@/lib/notifications";
import {
	discordConfigSchema,
	emailConfigSchema,
	pushoverConfigSchema,
	slackConfigSchema,
	targetConfigSchema,
	webhookConfigSchema,
	webpushConfigSchema,
} from "@/lib/schemas/targets";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import {
	sendPushoverMessage,
	validatePushoverUser,
} from "@/server/notifications/pushover";
import {
	sendDiscordEmbed,
	sendEmailSMTP,
	sendGenericWebhook,
	sendSlackWebhook,
	sendWebPush,
} from "@/server/notifications/senders";

const createTargetSchema = z
	.object({
		organizationId: z.string().min(1),
		name: z.string().min(1),
	})
	.and(targetConfigSchema);

const updateTargetSchema = z.object({
	organizationId: z.string().min(1),
	id: z.string().min(1),
	name: z.string().min(1).optional(),
	enabled: z.boolean().optional(),
	config: z.unknown().optional(),
});

const pushoverUpdateConfigSchema = pushoverConfigSchema.extend({
	appToken: z.string().optional(),
});

function redactPushoverAppToken<T extends { type: string; config: unknown }>(
	target: T,
): T {
	if (target.type !== "pushover") return target;

	const config = pushoverConfigSchema.parse(target.config);
	return {
		...target,
		config: { userKey: config.userKey },
	};
}

export const targetRouter = createTRPCRouter({
	list: orgGuard.query(async ({ ctx, input }) => {
		const targets = await ctx.db.notificationTarget.findMany({
			where: { organizationId: input.organizationId },
		});
		return targets.map(redactPushoverAppToken);
	}),

	getById: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			const target = await ctx.db.notificationTarget.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
			});
			if (!target) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}
			return redactPushoverAppToken(target);
		}),

	create: orgGuardWithSubscription
		.input(createTargetSchema)
		.mutation(async ({ ctx, input }) => {
			if (isChannelDisabled(input.type)) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: `The ${input.type} channel is currently disabled by the administrator.`,
				});
			}

			if (input.type === "pushover") {
				try {
					await validatePushoverUser(input.config);
				} catch (error) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							error instanceof Error
								? error.message
								: "Invalid Pushover credentials",
					});
				}
			}

			await ctx.db.notificationTarget.create({
				data: {
					organizationId: input.organizationId,
					name: input.name,
					type: input.type,
					config: input.config,
					createdById: ctx.user?.id ?? "",
					createdAt: new Date(),
					enabled: true,
				},
			});
		}),

	update: orgGuardWithSubscription
		.input(updateTargetSchema)
		.mutation(async ({ ctx, input }) => {
			// Verify target belongs to org
			const existing = await ctx.db.notificationTarget.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
			});
			if (!existing) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			const updateData: Record<string, unknown> = {};
			if (input.name !== undefined) updateData.name = input.name;
			if (input.enabled !== undefined) updateData.enabled = input.enabled;
			if (input.config !== undefined) {
				// Type is intentionally immutable; validate config against the stored type.
				switch (existing.type) {
					case "email":
						updateData.config = emailConfigSchema.parse(input.config);
						break;
					case "slack":
						updateData.config = slackConfigSchema.parse(input.config);
						break;
					case "discord":
						updateData.config = discordConfigSchema.parse(input.config);
						break;
					case "webhook":
						updateData.config = webhookConfigSchema.parse(input.config);
						break;
					case "webpush":
						throw new TRPCError({
							code: "BAD_REQUEST",
							message:
								"Web Push subscription config cannot be edited. Delete and recreate the target instead.",
						});
					case "pushover": {
						const existingConfig = pushoverConfigSchema.parse(existing.config);
						const inputConfig = pushoverUpdateConfigSchema.parse(input.config);
						const nextConfig = pushoverConfigSchema.parse({
							appToken: inputConfig.appToken?.trim() || existingConfig.appToken,
							userKey: inputConfig.userKey,
						});
						try {
							await validatePushoverUser(nextConfig);
						} catch (error) {
							throw new TRPCError({
								code: "BAD_REQUEST",
								message:
									error instanceof Error
										? error.message
										: "Invalid Pushover credentials",
							});
						}
						updateData.config = nextConfig;
						break;
					}
				}
			}

			if (Object.keys(updateData).length === 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "No updates provided",
				});
			}

			await ctx.db.notificationTarget.update({
				where: { id: input.id },
				data: updateData,
			});

			return { success: true };
		}),

	delete: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await ctx.db.notificationTarget.deleteMany({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
			});
		}),

	sendTest: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Fetch the target
			const target = await ctx.db.notificationTarget.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
			});

			if (!target) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Check if channel is disabled
			if (isChannelDisabled(target.type)) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: `The ${target.type} channel is currently disabled by the administrator.`,
				});
			}

			// Check if target is enabled
			if (!target.enabled) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Target is disabled",
				});
			}

			// Fetch organization name for Discord
			const org = await ctx.db.organization.findFirst({
				where: { id: input.organizationId },
				select: { name: true },
			});

			// Build test payload
			const testPayload = {
				title: "NEAR IRM Test Notification",
				body: "This is a test notification to verify your target configuration is working correctly.",
				severity: "info",
				alertId: "test-000000",
				organizationId: input.organizationId,
			};

			// Send test notification based on type
			try {
				switch (target.type) {
					case "email": {
						const config = emailConfigSchema.parse(target.config);
						await sendEmailSMTP({
							to: config.email,
							subject: "[TEST] NEAR IRM Test Notification",
							html: "<h2>Test Notification</h2><p>This is a test from NEAR IRM to verify your email notification target is configured correctly.</p>",
							text: "Test Notification\n\nThis is a test from NEAR IRM to verify your email notification target is configured correctly.",
						});
						break;
					}
					case "slack": {
						const config = slackConfigSchema.parse(target.config);
						await sendSlackWebhook(config.webhookUrl, testPayload);
						break;
					}
					case "discord": {
						const config = discordConfigSchema.parse(target.config);
						await sendDiscordEmbed(config.webhookUrl, {
							title: testPayload.title,
							body: testPayload.body,
							severity: testPayload.severity,
							alertId: testPayload.alertId,
							organizationName: org?.name ?? "Unknown Organization",
							source: "test",
						});
						break;
					}
					case "webhook": {
						const config = webhookConfigSchema.parse(target.config);
						await sendGenericWebhook(config.url, testPayload);
						break;
					}
					case "webpush": {
						const config = webpushConfigSchema.parse(target.config);
						await sendWebPush({
							subscription: {
								endpoint: config.endpoint,
								keys: config.keys,
							},
							payload: testPayload,
						});
						break;
					}
					case "pushover": {
						const config = pushoverConfigSchema.parse(target.config);
						await validatePushoverUser(config);
						await sendPushoverMessage({
							appToken: config.appToken,
							userKey: config.userKey,
							title: testPayload.title,
							message: testPayload.body,
							priority: 0,
						});
						break;
					}
				}

				return { success: true };
			} catch (error) {
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message:
						error instanceof Error
							? error.message
							: "Failed to send test notification",
				});
			}
		}),
});
