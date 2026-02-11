import { TRPCError } from "@trpc/server";
import { z } from "zod";

import { env } from "@/env";
import { publicProcedure } from "../trpc";

// Use a permissive type that works with both extended and base Prisma clients
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type PrismaLike = any;

export const requireOrgMember = async (
	prismaInstance: PrismaLike,
	userId: string,
	organizationId: string,
) => {
	const membership = await prismaInstance.member.findFirst({
		where: {
			organizationId,
			userId,
		},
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
			ctx.prisma,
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
	// Query membership for role check
	const membership = await ctx.prisma.member.findFirst({
		where: {
			organizationId: input.organizationId,
			userId: ctx.user.id,
		},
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

		// Check subscription status
		const sub = await ctx.prisma.subscription.findFirst({
			where: { referenceId: orgId },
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
