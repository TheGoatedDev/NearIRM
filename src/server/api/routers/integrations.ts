import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { logger } from "@/lib/logger";
import {
	dedupWindowHoursSchema,
	integrationTypeSchema,
	severityMappingSchema,
} from "@/lib/schemas/integrations";
import { generateApiKey } from "@/server/alerts/auth";
import { createTRPCRouter } from "@/server/api/trpc";
import { alertIngestionQueue } from "@/server/queue/queues";
import { orgGuard, orgGuardWithSubscription } from "./org-guard";

export const integrationsRouter = createTRPCRouter({
	/**
	 * List all integrations for the current organization.
	 * Returns integration metadata but NOT the API key (that's only shown on creation).
	 */
	list: orgGuard.query(async ({ ctx, input }) => {
		const results = await ctx.db.integration.findMany({
			where: { organizationId: input.organizationId },
			orderBy: { createdAt: "desc" },
		});

		// Calculate date boundaries for alert stats
		const now = new Date();
		const todayStart = new Date(now);
		todayStart.setHours(0, 0, 0, 0);
		const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
		const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

		// Query alert counts per integration using raw SQL (conditional sums)
		const alertCounts = await ctx.db.$queryRaw<
			Array<{
				integrationId: string;
				total: bigint;
				today: string;
				week: string;
				month: string;
			}>
		>`
			SELECT
				integration_id as integrationId,
				COUNT(*) as total,
				SUM(CASE WHEN created_at >= ${todayStart} THEN 1 ELSE 0 END) as today,
				SUM(CASE WHEN created_at >= ${weekAgo} THEN 1 ELSE 0 END) as week,
				SUM(CASE WHEN created_at >= ${monthAgo} THEN 1 ELSE 0 END) as month
			FROM alert
			WHERE organization_id = ${input.organizationId}
			GROUP BY integration_id
		`;

		// Build lookup map for O(1) access
		const countMap = new Map(
			alertCounts.map(
				(c: {
					integrationId: string;
					total: bigint;
					today: string;
					week: string;
					month: string;
				}) => [
					c.integrationId,
					{
						total: Number(c.total),
						today: Number(c.today) || 0,
						week: Number(c.week) || 0,
						month: Number(c.month) || 0,
					},
				],
			),
		);

		// Return without apiKeyHash (sensitive), with webhook URL and alert stats
		return results.map((integration: (typeof results)[number]) => {
			const { apiKeyHash, ...rest } = integration;
			return {
				...rest,
				webhookUrl: `/api/webhooks/${rest.type}/${rest.id}`,
				alertStats: countMap.get(rest.id) ?? {
					total: 0,
					today: 0,
					week: 0,
					month: 0,
				},
			};
		});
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
			const result = await ctx.db.integration.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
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

			// Insert integration and get created record
			const created = await ctx.db.integration.create({
				data: {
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
				},
			});

			const webhookUrl = `/api/webhooks/${input.type}/${created.id}`;

			// Return with API key (only time it's ever shown)
			return {
				id: created.id,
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
			const existing = await ctx.db.integration.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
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

			await ctx.db.integration.update({
				where: { id },
				data: cleanUpdates,
			});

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
			const existing = await ctx.db.integration.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
			});

			if (!existing) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Integration not found",
				});
			}

			// Generate new key
			const { key, hash, prefix } = generateApiKey();

			await ctx.db.integration.update({
				where: { id: input.id },
				data: {
					apiKeyHash: hash,
					apiKeyPrefix: prefix,
				},
			});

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
			const existing = await ctx.db.integration.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
			});

			if (!existing) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Integration not found",
				});
			}

			await ctx.db.integration.delete({
				where: { id: input.id },
			});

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
			const integration = await ctx.db.integration.findFirst({
				where: {
					id: input.id,
					organizationId: input.organizationId,
				},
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
				logger.error("Failed to enqueue test alert:", error);
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Failed to enqueue test alert",
				});
			}
		}),

	/**
	 * Get paginated event log for an integration.
	 * Shows all audit log events for alerts received through this integration.
	 */
	eventLog: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				integrationId: z.string(),
				cursor: z.string().optional(),
				limit: z.number().min(1).max(100).default(50),
			}),
		)
		.query(async ({ ctx, input }) => {
			const limit = input.limit ?? 50;

			// Fetch audit log entries for alerts from this integration
			const auditLogEntries = await ctx.db.alertAuditLog.findMany({
				where: {
					alert: {
						integrationId: input.integrationId,
						organizationId: input.organizationId,
					},
				},
				orderBy: { createdAt: "desc" },
				take: limit + 1,
				...(input.cursor
					? { cursor: { id: input.cursor }, skip: 1 }
					: undefined),
				include: {
					alert: {
						select: {
							id: true,
							alertname: true,
							severity: true,
							state: true,
							incidentKey: true,
						},
					},
					actor: {
						select: {
							id: true,
							name: true,
						},
					},
				},
			});

			// Determine if there's a next page
			const hasNextPage = auditLogEntries.length > limit;
			const entries = hasNextPage
				? auditLogEntries.slice(0, limit)
				: auditLogEntries;

			// Parse metadata JSON strings and prepare return shape
			const events = entries.map((entry: (typeof entries)[number]) => {
				let metadata: unknown = null;
				if (entry.metadata) {
					try {
						metadata = JSON.parse(entry.metadata);
					} catch {
						metadata = null;
					}
				}

				return {
					id: entry.id,
					action: entry.action,
					metadata,
					createdAt: entry.createdAt,
					alert: entry.alert,
					actor: entry.actor,
				};
			});

			return {
				events,
				nextCursor: hasNextPage ? entries[entries.length - 1]?.id : undefined,
			};
		}),
});
