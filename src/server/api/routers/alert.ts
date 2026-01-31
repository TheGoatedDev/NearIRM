import { TRPCError } from "@trpc/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { acknowledgeAlert } from "@/server/alerts/acknowledge";
import { resolveAlert } from "@/server/alerts/resolve";
import { orgGuard } from "@/server/api/routers/org-guard";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { alertAuditLog, alerts } from "@/server/db/schema/alerts";
import { member } from "@/server/db/schema/better-auth";

export const alertRouter = createTRPCRouter({
	list: orgGuard.query(async ({ ctx, input }) => {
		return ctx.db.query.alerts.findMany({
			where: eq(alerts.organizationId, input.organizationId),
			orderBy: [desc(alerts.createdAt)],
		});
	}),

	get: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			return ctx.db.query.alerts.findFirst({
				where: (alert, { and, eq }) =>
					and(
						eq(alert.id, input.id),
						eq(alert.organizationId, input.organizationId),
					),
				with: {
					escalations: {
						with: {
							policy: {
								with: {
									escalationSteps: {
										with: {
											targetSchedule: true,
										},
									},
								},
							},
						},
					},
				},
			});
		}),

	/**
	 * Acknowledge an alert (authenticated user action).
	 * Stops escalation and schedules auto-resolution (handled internally by acknowledgeAlert).
	 */
	acknowledge: protectedProcedure
		.input(
			z.object({
				alertId: z.string(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const { alertId } = input;

			// Verify user has access to this alert's organization
			const alert = await ctx.db.query.alerts.findFirst({
				where: eq(alerts.id, alertId),
			});

			if (!alert) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Alert not found",
				});
			}

			// Check organization membership
			const membership = await ctx.db.query.member.findFirst({
				where: and(
					eq(member.organizationId, alert.organizationId),
					eq(member.userId, ctx.session.user.id),
				),
			});

			if (!membership) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "You do not have access to this alert",
				});
			}

			// Acknowledge the alert
			// Note: acknowledgeAlert internally handles scheduleAutoResolution
			const result = await acknowledgeAlert(alertId, ctx.session.user.id);

			if (!result.success) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: result.error ?? "Failed to acknowledge alert",
				});
			}

			return { success: true };
		}),

	/**
	 * Manually resolve an alert (comment optional per CONTEXT.md).
	 */
	resolve: protectedProcedure
		.input(
			z.object({
				alertId: z.string(),
				comment: z.string().optional().default(""),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const { alertId, comment } = input;

			// Verify user has access to this alert's organization
			const alert = await ctx.db.query.alerts.findFirst({
				where: eq(alerts.id, alertId),
			});

			if (!alert) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Alert not found",
				});
			}

			// Check organization membership
			const membership = await ctx.db.query.member.findFirst({
				where: and(
					eq(member.organizationId, alert.organizationId),
					eq(member.userId, ctx.session.user.id),
				),
			});

			if (!membership) {
				throw new TRPCError({
					code: "FORBIDDEN",
					message: "You do not have access to this alert",
				});
			}

			// Resolve the alert
			const result = await resolveAlert(alertId, "manual", {
				userId: ctx.session.user.id,
				comment,
			});

			if (!result.success) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: result.error ?? "Failed to resolve alert",
				});
			}

			return { success: true, alreadyResolved: result.alreadyResolved };
		}),

	/**
	 * Get audit log entries for an alert.
	 */
	getAuditLog: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				alertId: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			// First verify alert belongs to organization
			const alert = await ctx.db.query.alerts.findFirst({
				where: (alert, { and, eq }) =>
					and(
						eq(alert.id, input.alertId),
						eq(alert.organizationId, input.organizationId),
					),
			});

			if (!alert) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Alert not found",
				});
			}

			// Fetch audit log entries with actor info
			return ctx.db.query.alertAuditLog.findMany({
				where: eq(alertAuditLog.alertId, input.alertId),
				orderBy: [desc(alertAuditLog.createdAt)],
				with: {
					actor: {
						columns: {
							id: true,
							name: true,
							email: true,
						},
					},
				},
			});
		}),

	// Note: Manual alert creation removed - alerts now created via webhook ingestion
	// See webhook ingestion implementation in future plan
});
