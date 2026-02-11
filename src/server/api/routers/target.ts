import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { isChannelDisabled } from "@/lib/notifications";
import {
	discordConfigSchema,
	emailConfigSchema,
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
import { notificationTargets } from "@/server/db/schema/notifications";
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

export const targetRouter = createTRPCRouter({
	list: orgGuard.query(async ({ ctx, input }) => {
		return ctx.db.query.notificationTargets.findMany({
			where: eq(notificationTargets.organizationId, input.organizationId),
		});
	}),

	getById: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			const target = await ctx.db.query.notificationTargets.findFirst({
				where: and(
					eq(notificationTargets.id, input.id),
					eq(notificationTargets.organizationId, input.organizationId),
				),
			});
			if (!target) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}
			return target;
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

			await ctx.db.insert(notificationTargets).values({
				id: createId(),
				organizationId: input.organizationId,
				name: input.name,
				type: input.type,
				config: input.config,
				createdById: ctx.user?.id,
			});
		}),

	update: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
				name: z.string().min(1).optional(),
				enabled: z.boolean().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify target belongs to org
			const existing = await ctx.db.query.notificationTargets.findFirst({
				where: and(
					eq(notificationTargets.id, input.id),
					eq(notificationTargets.organizationId, input.organizationId),
				),
			});
			if (!existing) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			const updateData: Record<string, unknown> = {};
			if (input.name !== undefined) updateData.name = input.name;
			if (input.enabled !== undefined) updateData.enabled = input.enabled;

			if (Object.keys(updateData).length === 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "No updates provided",
				});
			}

			await ctx.db
				.update(notificationTargets)
				.set(updateData)
				.where(eq(notificationTargets.id, input.id));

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
			await ctx.db
				.delete(notificationTargets)
				.where(
					and(
						eq(notificationTargets.id, input.id),
						eq(notificationTargets.organizationId, input.organizationId),
					),
				);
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
			const target = await ctx.db.query.notificationTargets.findFirst({
				where: and(
					eq(notificationTargets.id, input.id),
					eq(notificationTargets.organizationId, input.organizationId),
				),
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
						await sendDiscordEmbed(config.webhookUrl, testPayload);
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
