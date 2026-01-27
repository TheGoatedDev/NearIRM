import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { orgGuard } from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import { alerts } from "@/server/db/schema/alerts";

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

	// Note: Manual alert creation removed - alerts now created via webhook ingestion
	// See webhook ingestion implementation in future plan
});
