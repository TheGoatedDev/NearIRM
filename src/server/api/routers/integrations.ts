import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { generateApiKey } from "@/server/alerts/auth";
import {
	dedupWindowHoursSchema,
	integrationTypeSchema,
	severityMappingSchema,
} from "@/lib/schemas/integrations";
import { createTRPCRouter } from "@/server/api/trpc";
import { alerts } from "@/server/db/schema/alerts";
import { integrations } from "@/server/db/schema/integrations";
import { alertIngestionQueue } from "@/server/queue/queues";
import { orgGuard, orgGuardWithSubscription } from "./org-guard";

export const integrationsRouter = createTRPCRouter({
	/**
	 * List all integrations for the current organization.
	 * Returns integration metadata but NOT the API key (that's only shown on creation).
	 */
	list: orgGuard.query(async ({ ctx, input }) => {
		const results = await ctx.db.query.integrations.findMany({
			where: eq(integrations.organizationId, input.organizationId),
			orderBy: [desc(integrations.createdAt)],
		});

		// Calculate date boundaries for alert stats
		const now = new Date();
		const todayStart = new Date(now);
		todayStart.setHours(0, 0, 0, 0);
		const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
		const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

		// Query alert counts per integration
		const alertCounts = await ctx.db
			.select({
				integrationId: alerts.integrationId,
				total: count(),
				today: sql<number>`sum(case when ${alerts.createdAt} >= ${todayStart} then 1 else 0 end)`,
				week: sql<number>`sum(case when ${alerts.createdAt} >= ${weekAgo} then 1 else 0 end)`,
				month: sql<number>`sum(case when ${alerts.createdAt} >= ${monthAgo} then 1 else 0 end)`,
			})
			.from(alerts)
			.where(eq(alerts.organizationId, input.organizationId))
			.groupBy(alerts.integrationId);

		// Build lookup map for O(1) access
		const countMap = new Map(
			alertCounts.map((c) => [
				c.integrationId,
				{
					total: c.total,
					today: Number(c.today) || 0,
					week: Number(c.week) || 0,
					month: Number(c.month) || 0,
				},
			]),
		);

		// Return without apiKeyHash (sensitive), with webhook URL and alert stats
		return results.map(({ apiKeyHash, ...rest }) => ({
			...rest,
			webhookUrl: `/api/webhooks/${rest.type}/${rest.id}`,
			alertStats: countMap.get(rest.id) ?? {
				total: 0,
				today: 0,
				week: 0,
				month: 0,
			},
		}));
	}),

	/**
	 * Get a single integration by ID.
	 */
	get: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string(),
			}),
		)
		.query(async ({ ctx, input }) => {
			const result = await ctx.db.query.integrations.findFirst({
				where: and(
					eq(integrations.id, input.id),
					eq(integrations.organizationId, input.organizationId),
				),
			});

			if (!result) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Integration not found",
				});
			}

			const { apiKeyHash, ...rest } = result;
			return {
				...rest,
				webhookUrl: `/api/webhooks/${rest.type}/${rest.id}`,
			};
		}),

	/**
	 * Create a new integration.
	 * Returns the API key ONCE - it cannot be retrieved again.
	 */
	create: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				name: z.string().min(1).max(255),
				type: integrationTypeSchema,
				severityMapping: severityMappingSchema.optional(),
				dedupWindowHours: dedupWindowHoursSchema.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Generate secure API key
			const { key, hash, prefix } = generateApiKey();
			const integrationId = createId();

			// Insert integration
			await ctx.db.insert(integrations).values({
				id: integrationId,
				organizationId: input.organizationId,
				name: input.name,
				type: input.type,
				apiKeyHash: hash,
				apiKeyPrefix: prefix,
				severityMapping: input.severityMapping
					? (input.severityMapping as Record<string, string>)
					: null,
				dedupWindowHours: input.dedupWindowHours ?? 24,
				isEnabled: true,
			});

			const webhookUrl = `/api/webhooks/${input.type}/${integrationId}`;

			// Return with API key (only time it's ever shown)
			return {
				id: integrationId,
				name: input.name,
				type: input.type,
				webhookUrl,
				apiKey: key, // ONLY returned on creation
				apiKeyPrefix: prefix,
				message: "Save this API key - it cannot be retrieved again.",
			};
		}),

	/**
	 * Update integration settings.
	 * Cannot update API key - must use regenerateKey for that.
	 */
	update: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string(),
				name: z.string().min(1).max(255).optional(),
				severityMapping: severityMappingSchema.nullable().optional(),
				dedupWindowHours: dedupWindowHoursSchema.optional(),
				isEnabled: z.boolean().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify ownership
			const existing = await ctx.db.query.integrations.findFirst({
				where: and(
					eq(integrations.id, input.id),
					eq(integrations.organizationId, input.organizationId),
				),
			});

			if (!existing) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Integration not found",
				});
			}

			const { id, organizationId, ...updates } = input;

			// Remove undefined values
			const cleanUpdates = Object.fromEntries(
				Object.entries(updates).filter(([, v]) => v !== undefined),
			);

			if (Object.keys(cleanUpdates).length === 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "No updates provided",
				});
			}

			await ctx.db
				.update(integrations)
				.set(cleanUpdates)
				.where(eq(integrations.id, id));

			return { success: true };
		}),

	/**
	 * Regenerate API key for an integration.
	 * Invalidates the old key immediately.
	 */
	regenerateKey: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify ownership
			const existing = await ctx.db.query.integrations.findFirst({
				where: and(
					eq(integrations.id, input.id),
					eq(integrations.organizationId, input.organizationId),
				),
			});

			if (!existing) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Integration not found",
				});
			}

			// Generate new key
			const { key, hash, prefix } = generateApiKey();

			await ctx.db
				.update(integrations)
				.set({
					apiKeyHash: hash,
					apiKeyPrefix: prefix,
				})
				.where(eq(integrations.id, input.id));

			return {
				apiKey: key,
				apiKeyPrefix: prefix,
				message:
					"Save this API key - it cannot be retrieved again. The old key is now invalid.",
			};
		}),

	/**
	 * Delete an integration.
	 * This will also cascade delete any alerts from this integration.
	 */
	delete: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify ownership
			const existing = await ctx.db.query.integrations.findFirst({
				where: and(
					eq(integrations.id, input.id),
					eq(integrations.organizationId, input.organizationId),
				),
			});

			if (!existing) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Integration not found",
				});
			}

			await ctx.db.delete(integrations).where(eq(integrations.id, input.id));

			return { success: true };
		}),

	/**
	 * Send a test alert through the integration's webhook endpoint.
	 * Enqueues a test alert directly to BullMQ for end-to-end pipeline verification.
	 */
	sendTest: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string(),
				severity: z.enum(["critical", "high", "medium", "low", "info"]),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify ownership
			const integration = await ctx.db.query.integrations.findFirst({
				where: and(
					eq(integrations.id, input.id),
					eq(integrations.organizationId, input.organizationId),
				),
			});

			if (!integration) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Integration not found",
				});
			}

			if (!integration.isEnabled) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message:
						"Integration is disabled - enable it before sending test alerts",
				});
			}

			const now = new Date().toISOString();
			const timestamp = Date.now();

			try {
				// Build type-appropriate test payload
				let payload: unknown;

				if (integration.type === "generic") {
					payload = {
						alertname: "[TEST] NEAR IRM Test Alert",
						status: "firing",
						severity: input.severity,
						labels: { source: "near-irm-test", severity: input.severity },
						annotations: {
							summary: "Test alert sent from NEAR IRM dashboard",
							description:
								"This is a test alert to verify your integration pipeline is working correctly.",
						},
						timestamp: now,
					};
				} else if (integration.type === "grafana") {
					payload = {
						receiver: "near-irm-test",
						status: "firing",
						alerts: [
							{
								status: "firing",
								labels: {
									alertname: "[TEST] NEAR IRM Test Alert",
									severity: input.severity,
								},
								annotations: {
									summary: "Test alert from NEAR IRM dashboard",
								},
								startsAt: now,
								fingerprint: `test-${timestamp}`,
							},
						],
						groupLabels: {},
						commonLabels: { severity: input.severity },
						commonAnnotations: {},
						externalURL: "",
						version: "4",
						groupKey: `test-${integration.id}-${timestamp}`,
					};
				} else if (integration.type === "signoz") {
					payload = {
						receiver: "near-irm-test",
						status: "firing",
						alerts: [
							{
								status: "firing",
								labels: {
									alertname: "[TEST] NEAR IRM Test Alert",
									severity: input.severity,
								},
								annotations: {
									summary: "Test alert from NEAR IRM dashboard",
								},
								startsAt: now,
								fingerprint: `test-${timestamp}`,
							},
						],
						groupLabels: {},
						commonLabels: { severity: input.severity },
						commonAnnotations: {},
						externalURL: "",
						version: "4",
						groupKey: `test-${integration.id}-${timestamp}`,
					};
				}

				// Enqueue directly to BullMQ (bypasses HTTP auth)
				await alertIngestionQueue.add(
					`test-${integration.type}-${integration.id}`,
					{
						integrationId: integration.id,
						source: integration.type,
						payload,
						receivedAt: now,
					},
					{
						jobId: `test-${integration.type}-${integration.id}-${timestamp}`,
					},
				);

				return { success: true, message: "Test alert enqueued" };
			} catch (error) {
				console.error("Failed to enqueue test alert:", error);
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Failed to enqueue test alert",
				});
			}
		}),
});
