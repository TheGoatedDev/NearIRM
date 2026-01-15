import { createId } from "@paralleldrive/cuid2";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { alerts } from "@/server/db/schema";
import { requireOrgMember } from "@/server/api/routers/org-guard";

const alertSeveritySchema = z.enum(["low", "medium", "high", "critical"]);

export const alertRouter = createTRPCRouter({
	list: protectedProcedure
		.input(
			z.object({
				organizationId: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await requireOrgMember(
				ctx.db,
				ctx.session.user.id,
				input.organizationId,
			);

			return ctx.db.query.alerts.findMany({
				where: eq(alerts.organizationId, input.organizationId),
				orderBy: [desc(alerts.createdAt)],
			});
		}),

	get: protectedProcedure
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			await requireOrgMember(
				ctx.db,
				ctx.session.user.id,
				input.organizationId,
			);

			return ctx.db.query.alerts.findFirst({
				where: (alert, { and, eq }) =>
					and(
						eq(alert.id, input.id),
						eq(alert.organizationId, input.organizationId),
					),
			});
		}),

	create: protectedProcedure
		.input(
			z.object({
				organizationId: z.string().min(1),
				title: z.string().min(1),
				body: z.string().min(1),
				severity: alertSeveritySchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await requireOrgMember(
				ctx.db,
				ctx.session.user.id,
				input.organizationId,
			);

			await ctx.db.insert(alerts).values({
				id: createId(),
				organizationId: input.organizationId,
				title: input.title,
				body: input.body,
				severity: input.severity,
				createdById: ctx.session.user.id,
			});
		}),
});
