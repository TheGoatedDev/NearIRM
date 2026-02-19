import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { env } from "@/env";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { logger } from "@/lib/logger";
import {
	getSubscriptionStatus,
	syncPolarSubscriptionToDb,
} from "@/server/api/utils/subscription-helpers";
import { polarClient } from "@/server/better-auth";
import { createTRPCRouter } from "../trpc";
import { orgGuard, orgOwnerGuard } from "./org-guard";

export const billingRouter = createTRPCRouter({
	// Any org member can view subscription status
	getStatus: orgGuard.query(async ({ ctx }) => {
		const status = await getSubscriptionStatus(ctx.organizationId);

		return {
			hasAccess: status.hasAccess,
			isTrialing: status.isTrialing,
			daysLeftInTrial: status.daysLeftInTrial,
			requiresUpgrade: status.requiresUpgrade,
			planName: status.planName,
			status: status.subscription?.status ?? null,
			periodEnd: status.subscription?.periodEnd ?? null,
		};
	}),

	// Only org owner can view full billing details
	getOwnerStatus: orgOwnerGuard.query(async ({ ctx }) => {
		const status = await getSubscriptionStatus(ctx.organizationId);

		return {
			hasAccess: status.hasAccess,
			isTrialing: status.isTrialing,
			daysLeftInTrial: status.daysLeftInTrial,
			requiresUpgrade: status.requiresUpgrade,
			isCanceled: status.isCanceled,
			canceledAt: status.canceledAt,
			cancelAtPeriodEnd: status.cancelAtPeriodEnd,
			planName: status.planName,
			subscription: status.subscription,
			config: BILLING_CONFIG,
		};
	}),

	// Only org owner can initiate checkout (validation-only, actual checkout is client-side)
	checkout: orgOwnerGuard
		.input(
			z.object({
				interval: z.enum(["monthly", "yearly"]),
			}),
		)
		.mutation(async ({ input, ctx }) => {
			// Validate interval
			if (input.interval !== "monthly" && input.interval !== "yearly") {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Invalid billing interval",
				});
			}

			// Actual checkout is handled client-side via BetterAuth Polar plugin
			// This endpoint just validates permissions and returns success
			return {
				success: true,
				interval: input.interval,
				message: "Proceed with client-side checkout",
			};
		}),

	// Only org owner can cancel subscription (returns portal redirect hint)
	cancelSubscription: orgOwnerGuard.mutation(async ({ ctx }) => {
		// Actual cancellation is handled via Polar portal
		// This endpoint validates permissions and returns portal hint
		return {
			success: true,
			message: "Use Polar portal to cancel subscription",
			portalHint: "open-portal",
		};
	}),

	// Only org owner can trigger a manual sync from Polar
	syncSubscription: orgOwnerGuard.mutation(async ({ ctx }) => {
		const orgId = ctx.organizationId;

		// Try to find subscription by metadata referenceId
		let polarSub = null;
		try {
			const result = await polarClient.subscriptions.list({
				metadata: { referenceId: orgId },
				active: true,
				limit: 1,
			});
			if (result.result.items.length > 0) {
				polarSub = result.result.items[0];
			}
		} catch (error) {
			logger.warn("Failed to query Polar by metadata:", error);
		}

		// Fallback: search by product IDs and check metadata manually
		if (!polarSub) {
			try {
				const result = await polarClient.subscriptions.list({
					productId: [
						env.POLAR_PRODUCT_ID_MONTHLY,
						env.POLAR_PRODUCT_ID_YEARLY,
					],
					active: true,
					limit: 100,
				});
				polarSub = result.result.items.find(
					(sub) => sub.metadata?.referenceId === orgId,
				);
			} catch (error) {
				logger.warn("Failed to query Polar by product IDs:", error);
			}
		}

		if (!polarSub) {
			throw new TRPCError({
				code: "NOT_FOUND",
				message: "No active Polar subscription found for this organization",
			});
		}

		await syncPolarSubscriptionToDb(polarSub, orgId);

		return {
			success: true,
			status: polarSub.status,
			plan: polarSub.recurringInterval === "month" ? "monthly" : "yearly",
			message: "Subscription synced from Polar",
		};
	}),
});
