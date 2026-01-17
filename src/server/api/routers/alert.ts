import { createId } from "@paralleldrive/cuid2";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import { alerts } from "@/server/db/schema/alerts";

const alertSeveritySchema = z.enum(["low", "medium", "high", "critical"]);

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
			});
		}),

	create: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				title: z.string().min(1),
				body: z.string().min(1),
				severity: alertSeveritySchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await ctx.db.insert(alerts).values({
				id: createId(),
				organizationId: input.organizationId,
				title: input.title,
				body: input.body,
				severity: input.severity,
				createdById: ctx.user!.id,
			});
		}),
});
