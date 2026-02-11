import { z } from "zod";
import { AlertDeliveryEmail } from "@/emails/alert-delivery-email";
import { isChannelDisabled } from "@/lib/notifications";
import { targetConfigSchema } from "@/lib/schemas/targets";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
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

export const deliveryRouter = createTRPCRouter({
	// Read-only: allow even without active subscription
	list: orgGuard.input(deliveryListInput).query(async ({ ctx, input }) => {
		return ctx.prisma.alertDelivery.findMany({
			where: {
				organizationId: input.organizationId,
				...(input.alertId ? { alertId: input.alertId } : {}),
			},
			orderBy: { createdAt: "desc" },
			include: {
				alert: {
					select: { alertname: true },
				},
				target: {
					select: { name: true },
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
			const alert = await ctx.prisma.alert.findFirst({
				where: {
					id: input.alertId,
					organizationId: input.organizationId,
				},
			});

			if (!alert) {
				return;
			}

			const targets = await ctx.prisma.notificationTarget.findMany({
				where: {
					organizationId: input.organizationId,
					enabled: true,
				},
			});

			const payload = {
				title: alert.alertname,
				body: JSON.stringify(alert.labels),
				severity: alert.severity,
				alertId: alert.id,
				organizationId: alert.organizationId,
			};

			const enabledTargets = targets.filter(
				(t: { type: string }) => !isChannelDisabled(t.type),
			);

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

					await ctx.prisma.alertDelivery.create({
						data: {
							organizationId: input.organizationId,
							alertId: alert.id,
							targetId: target.id,
							status: "sent",
							sentAt: new Date(),
							createdAt: new Date(),
						},
					});
				} catch (error) {
					const message =
						error instanceof Error ? error.message : "Delivery failed";
					await ctx.prisma.alertDelivery.create({
						data: {
							organizationId: input.organizationId,
							alertId: alert.id,
							targetId: target.id,
							status: "failed",
							error: message,
							createdAt: new Date(),
						},
					});
				}
			}
		}),
});
