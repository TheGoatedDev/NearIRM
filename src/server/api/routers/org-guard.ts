import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { env } from "@/env";
import { member, subscription } from "@/server/db/schema/better-auth";
import { publicProcedure } from "../trpc";

export const requireOrgMember = async (
	dbInstance: typeof import("@/server/db").db,
	userId: string,
	organizationId: string,
) => {
	const membership = await dbInstance.query.member.findFirst({
		where: and(
			eq(member.organizationId, organizationId),
			eq(member.userId, userId),
		),
	});

	if (!membership) {
		throw new TRPCError({ code: "FORBIDDEN" });
	}

	return membership;
};

// Existing orgGuard - validates org membership only
export const orgGuard = publicProcedure
	.input(z.object({ organizationId: z.string() }))
	.use(async ({ input, next, ctx }) => {
		if (!ctx.session?.user?.id) {
			throw new TRPCError({ code: "UNAUTHORIZED" });
		}

		await requireOrgMember(
			await import("@/server/db").then((m) => m.db),
			ctx.session.user.id,
			input.organizationId,
		);

		return next({
			ctx: {
				...ctx,
				user: ctx.session.user,
				organizationId: input.organizationId,
			},
		});
	});

// New: owner-only guard for billing management
export const orgOwnerGuard = orgGuard.use(async ({ input, next, ctx }) => {
	const dbInstance = await import("@/server/db").then((m) => m.db);

	// Query membership for role check
	const membership = await dbInstance.query.member.findFirst({
		where: and(
			eq(member.organizationId, input.organizationId),
			eq(member.userId, ctx.user.id),
		),
	});

	if (!membership || membership.role !== "owner") {
		throw new TRPCError({
			code: "FORBIDDEN",
			message: "Only organization owners can manage billing",
		});
	}

	return next({
		ctx: {
			...ctx,
			isOwner: true,
		},
	});
});

// New: subscription-enforced guard for write operations
export const orgGuardWithSubscription = orgGuard.use(
	async ({ input, next, ctx }) => {
		const orgId = input.organizationId;

		// Bypass subscription check if environment variable is set
		// Useful for development and self-hosted deployments
		if (env.BYPASS_SUBSCRIPTION_CHECK) {
			return next({
				ctx: {
					...ctx,
					organizationId: orgId,
					subscription: null,
				},
			});
		}

		const dbInstance = await import("@/server/db").then((m) => m.db);

		// Check subscription status
		const sub = await dbInstance.query.subscription.findFirst({
			where: eq(subscription.referenceId, orgId),
		});

		const hasAccess =
			sub &&
			(sub.status === "active" ||
				(sub.status === "trialing" &&
					sub.trialEnd &&
					sub.trialEnd > new Date()));

		if (!hasAccess) {
			throw new TRPCError({
				code: "FORBIDDEN",
				message:
					"This organization requires an active subscription. Please start a trial or upgrade.",
			});
		}

		return next({
			ctx: {
				...ctx,
				organizationId: orgId,
				subscription: sub,
			},
		});
	},
);
