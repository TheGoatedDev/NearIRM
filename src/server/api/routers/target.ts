import { createId } from "@paralleldrive/cuid2";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";
import { notificationTargets } from "@/server/db/schema";
import { requireOrgMember } from "@/server/api/routers/org-guard";

const targetConfigSchema = z.discriminatedUnion("type", [
	z.object({
		type: z.literal("email"),
		config: z.object({
			email: z.string().email(),
		}),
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
		config: z.object({
			webhookUrl: z.string().url(),
		}),
	}),
	z.object({
		type: z.literal("webhook"),
		config: z.object({
			url: z.string().url(),
		}),
	}),
]);

const createTargetSchema = z
	.object({
		organizationId: z.string().min(1),
		name: z.string().min(1),
	})
	.and(targetConfigSchema);

export const targetRouter = createTRPCRouter({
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

			return ctx.db.query.notificationTargets.findMany({
				where: eq(notificationTargets.organizationId, input.organizationId),
			});
		}),

	create: protectedProcedure
		.input(createTargetSchema)
		.mutation(async ({ ctx, input }) => {
			await requireOrgMember(
				ctx.db,
				ctx.session.user.id,
				input.organizationId,
			);

			await ctx.db.insert(notificationTargets).values({
				id: createId(),
				organizationId: input.organizationId,
				name: input.name,
				type: input.type,
				config: input.config,
				createdById: ctx.session.user.id,
			});
		}),

	delete: protectedProcedure
		.input(
			z.object({
				organizationId: z.string().min(1),
				id: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			await requireOrgMember(
				ctx.db,
				ctx.session.user.id,
				input.organizationId,
			);

			await ctx.db
				.delete(notificationTargets)
				.where(
					and(
						eq(notificationTargets.id, input.id),
						eq(notificationTargets.organizationId, input.organizationId),
					),
				);
		}),
});
