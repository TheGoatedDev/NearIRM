import { createId } from "@paralleldrive/cuid2";
import type { Subscription as PolarSubscription } from "@polar-sh/sdk/models/components/subscription";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { db } from "@/server/db";
import { subscription } from "@/server/db/schema/better-auth";

export async function getSubscriptionStatus(organizationId: string) {
	// Bypass subscription check if environment variable is set
	// Useful for development and self-hosted deployments
	if (env.BYPASS_SUBSCRIPTION_CHECK) {
		return {
			hasAccess: true,
			subscription: null,
			isTrialing: false,
			daysLeftInTrial: null,
			requiresUpgrade: false,
			isCanceled: false,
			canceledAt: null,
			cancelAtPeriodEnd: false,
			planName: BILLING_CONFIG.planName,
		};
	}

	const sub = await db.query.subscription.findFirst({
		where: eq(subscription.referenceId, organizationId),
	});

	if (!sub) {
		return {
			hasAccess: false,
			subscription: null,
			isTrialing: false,
			daysLeftInTrial: null,
			requiresUpgrade: true,
			isCanceled: false,
			canceledAt: null,
			cancelAtPeriodEnd: false,
			planName: BILLING_CONFIG.planName,
		};
	}

	const isTrialing =
		sub.status === "trialing" && sub.trialEnd && sub.trialEnd > new Date();

	const daysLeftInTrial =
		isTrialing && sub.trialEnd
			? Math.ceil((sub.trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
			: null;

	// Canceled subscriptions with remaining period still grant access
	const isCanceled = sub.status === "canceled";
	const canceledWithAccess =
		isCanceled && sub.periodEnd && sub.periodEnd > new Date();

	const hasAccess = sub.status === "active" || isTrialing || canceledWithAccess;

	return {
		hasAccess,
		subscription: sub,
		isTrialing,
		daysLeftInTrial,
		requiresUpgrade: !hasAccess,
		isCanceled,
		canceledAt: sub.canceledAt,
		cancelAtPeriodEnd: sub.cancelAtPeriodEnd ?? false,
		planName: BILLING_CONFIG.planName,
	};
}

function mapRecurringIntervalToPlan(
	interval: PolarSubscription["recurringInterval"],
): string {
	switch (interval) {
		case "month":
			return "monthly";
		case "year":
			return "yearly";
		default:
			return interval;
	}
}

export async function syncPolarSubscriptionToDb(
	polarSub: PolarSubscription,
	orgId: string,
): Promise<void> {
	const plan = mapRecurringIntervalToPlan(polarSub.recurringInterval);

	const existing = await db.query.subscription.findFirst({
		where: eq(subscription.referenceId, orgId),
	});

	const values = {
		plan,
		status: polarSub.status,
		periodStart: polarSub.currentPeriodStart,
		periodEnd: polarSub.currentPeriodEnd,
		cancelAtPeriodEnd: polarSub.cancelAtPeriodEnd,
		canceledAt: polarSub.canceledAt,
		endedAt: polarSub.endedAt,
		seats: polarSub.seats ?? null,
		// Only overwrite trial dates if Polar provides them (preserve local trial history)
		...(polarSub.trialStart ? { trialStart: polarSub.trialStart } : {}),
		...(polarSub.trialEnd ? { trialEnd: polarSub.trialEnd } : {}),
	};

	if (existing) {
		await db
			.update(subscription)
			.set(values)
			.where(eq(subscription.referenceId, orgId));
	} else {
		await db.insert(subscription).values({
			id: createId(),
			referenceId: orgId,
			...values,
		});
	}
}

export function calculateTrialProgress(
	trialStart: Date,
	trialEnd: Date,
): number {
	const now = Date.now();
	const start = trialStart.getTime();
	const end = trialEnd.getTime();
	const total = end - start;
	const elapsed = now - start;
	return Math.min(100, Math.max(0, (elapsed / total) * 100));
}
