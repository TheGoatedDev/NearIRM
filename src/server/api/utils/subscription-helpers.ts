import { eq } from "drizzle-orm";
import { env } from "@/env";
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
		};
	}

	const isTrialing =
		sub.status === "trialing" && sub.trialEnd && sub.trialEnd > new Date();

	const daysLeftInTrial =
		isTrialing && sub.trialEnd
			? Math.ceil((sub.trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
			: null;

	const hasAccess = sub.status === "active" || isTrialing;

	return {
		hasAccess,
		subscription: sub,
		isTrialing,
		daysLeftInTrial,
		requiresUpgrade: !hasAccess,
	};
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
