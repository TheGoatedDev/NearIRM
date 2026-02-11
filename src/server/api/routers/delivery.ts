import { createId } from "@paralleldrive/cuid2";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { AlertDeliveryEmail } from "@/emails/alert-delivery-email";
import { isChannelDisabled } from "@/lib/notifications";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import {
	alertDeliveries,
	notificationTargets,
} from "@/server/db/schema/notifications";
import {
	sendEmailTemplate,
	sendGenericWebhook,
	sendSlackWebhook,
	sendWebPush,
} from "@/server/notifications/senders";

const deliveryListInput = z.object({
	organizationId: z.string().min(1),
	alertId: z.string().min(1).optional(),
});

const targetConfigSchema = z.discriminatedUnion("type", [
	z.object({
		type: z.literal("email"),
		config: z.object({ email: z.string().email() }),
	}),
	z.object({
		type: z.literal("webpush"),
		config: z.object({
			endpoint: z.string().url(),
			keys: z.object({
				p256dh: z.string().min(1),
				auth: z.string().min(1),
			}),
		}),
	}),
	z.object({
		type: z.literal("slack"),
		config: z.object({ webhookUrl: z.string().url() }),
	}),
	z.object({
		type: z.literal("webhook"),
		config: z.object({ url: z.string().url() }),
	}),
]);

export const deliveryRouter = createTRPCRouter({
	// Read-only: allow even without active subscription
	list: orgGuard.input(deliveryListInput).query(async ({ ctx, input }) => {
		return ctx.db.query.alertDeliveries.findMany({
			where: input.alertId
				? and(
						eq(alertDeliveries.organizationId, input.organizationId),
						eq(alertDeliveries.alertId, input.alertId),
					)
				: eq(alertDeliveries.organizationId, input.organizationId),
			orderBy: [desc(alertDeliveries.createdAt)],
			with: {
				alert: {
					columns: { alertname: true },
				},
				target: {
					columns: { name: true },
				},
			},
		});
	}),

	// Write operation: require active subscription
	send: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				alertId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const alert = await ctx.db.query.alerts.findFirst({
				where: (alert, { and, eq }) =>
					and(
						eq(alert.id, input.alertId),
						eq(alert.organizationId, input.organizationId),
					),
			});

			if (!alert) {
				return;
			}

			const targets = await ctx.db.query.notificationTargets.findMany({
				where: and(
					eq(notificationTargets.organizationId, input.organizationId),
					eq(notificationTargets.enabled, true),
				),
			});

			const payload = {
				title: alert.alertname,
				body: JSON.stringify(alert.labels),
				severity: alert.severity,
				alertId: alert.id,
				organizationId: alert.organizationId,
			};

			const enabledTargets = targets.filter((t) => !isChannelDisabled(t.type));

			for (const target of enabledTargets) {
				try {
					const parsed = targetConfigSchema.parse({
						type: target.type,
						config: target.config,
					});

					if (parsed.type === "email") {
						await sendEmailTemplate({
							to: parsed.config.email,
							subject: `${payload.severity.toUpperCase()}: ${payload.title}`,
							template: AlertDeliveryEmail({
								title: payload.title,
								body: payload.body,
								severity: payload.severity,
								organizationId: payload.organizationId,
							}),
						});
					}

					if (parsed.type === "webpush") {
						await sendWebPush({
							subscription: parsed.config,
							payload,
						});
					}

					if (parsed.type === "slack") {
						await sendSlackWebhook(parsed.config.webhookUrl, payload);
					}

					if (parsed.type === "webhook") {
						await sendGenericWebhook(parsed.config.url, payload);
					}

					await ctx.db.insert(alertDeliveries).values({
						id: createId(),
						organizationId: input.organizationId,
						alertId: alert.id,
						targetId: target.id,
						status: "sent",
						sentAt: new Date(),
					});
				} catch (error) {
					const message =
						error instanceof Error ? error.message : "Delivery failed";
					await ctx.db.insert(alertDeliveries).values({
						id: createId(),
						organizationId: input.organizationId,
						alertId: alert.id,
						targetId: target.id,
						status: "failed",
						error: message,
					});
				}
			}
		}),
});
