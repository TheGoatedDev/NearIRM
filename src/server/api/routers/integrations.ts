import { createId } from "@paralleldrive/cuid2";
import { z } from "zod";
import { eq, and, desc, count, sql } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter } from "@/server/api/trpc";
import { integrations } from "@/server/db/schema/integrations";
import { alerts } from "@/server/db/schema/alerts";
import { generateApiKey } from "@/server/alerts/auth";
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
			alertStats: countMap.get(rest.id) ?? { total: 0, today: 0, week: 0, month: 0 },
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
				type: z.enum(["grafana", "generic"]),
				severityMapping: z.record(z.string(), z.string()).optional(),
				dedupWindowHours: z
					.number()
					.int()
					.min(1)
					.max(168)
					.optional(), // 1 hour to 1 week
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
				severityMapping: z
					.record(z.string(), z.string())
					.nullable()
					.optional(),
				dedupWindowHours: z.number().int().min(1).max(168).optional(),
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

			await ctx.db
				.delete(integrations)
				.where(eq(integrations.id, input.id));

			return { success: true };
		}),
});
