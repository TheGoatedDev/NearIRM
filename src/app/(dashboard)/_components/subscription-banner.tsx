"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { AlertTriangle, Clock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";

export function SubscriptionBanner() {
	const { data: org } = authClient.useActiveOrganization();
	const { data: session } = authClient.useSession();

	// Fetch subscription status
	const { data: billingStatus, isLoading } = api.billing.getStatus.useQuery(
		{ organizationId: org?.id ?? "" },
		{ enabled: !!org?.id },
	);

	// Determine if current user is the org owner
	const isOwner =
		org?.members?.some(
			(member) =>
				member.userId === session?.user?.id && member.role === "owner",
		) ?? false;

	// Auto-sync subscription from Polar on dashboard load (owner only, once per org)
	const utils = api.useUtils();
	const lastSyncedOrgRef = useRef<string | null>(null);
	const syncMutation = api.billing.syncSubscription.useMutation({
		onSuccess: () => {
			void utils.billing.getStatus.invalidate();
		},
		onError: (error) => {
			console.error("Auto-sync subscription failed:", error.message);
		},
	});

	useEffect(() => {
		if (
			org?.id &&
			isOwner &&
			!isLoading &&
			billingStatus &&
			lastSyncedOrgRef.current !== org.id
		) {
			lastSyncedOrgRef.current = org.id;
			syncMutation.mutate({ organizationId: org.id });
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [org?.id, isOwner, isLoading, billingStatus]);

	// Don't render if loading or no org
	if (isLoading || !org?.id || !billingStatus) {
		return null;
	}

	// Don't render banner for active subscriptions (normal state)
	if (billingStatus.status === "active" && !billingStatus.isTrialing) {
		return null;
	}

	// Determine banner content based on subscription status
	let bannerConfig:
		| {
				icon: typeof Clock | typeof AlertTriangle;
				text: string;
				ctaText?: string;
				ctaHref?: string;
				variant: "warning" | "destructive";
		  }
		| null = null;

	if (billingStatus.isTrialing && billingStatus.daysLeftInTrial !== null) {
		// Trialing
		bannerConfig = {
			icon: Clock,
			text: `Trial: ${billingStatus.daysLeftInTrial} day${billingStatus.daysLeftInTrial !== 1 ? "s" : ""} left`,
			ctaText: isOwner ? "Subscribe Now" : undefined,
			ctaHref: isOwner ? "/dashboard/settings/organization" : undefined,
			variant: "warning",
		};
	} else if (billingStatus.requiresUpgrade) {
		// Expired/post-trial
		bannerConfig = {
			icon: AlertTriangle,
			text: "Your organisation is in read-only mode",
			ctaText: isOwner ? "Subscribe" : undefined,
			ctaHref: isOwner ? "/dashboard/settings/organization" : undefined,
			variant: "destructive",
		};
	} else if (
		billingStatus.status === "canceled" &&
		billingStatus.periodEnd
	) {
		// Canceled with remaining access
		const periodEndDate = new Date(billingStatus.periodEnd);
		const formattedDate = periodEndDate.toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			year: "numeric",
		});

		bannerConfig = {
			icon: AlertTriangle,
			text: `Subscription ending on ${formattedDate}`,
			ctaText: isOwner ? "Resubscribe" : undefined,
			ctaHref: isOwner ? "/dashboard/settings/organization" : undefined,
			variant: "warning",
		};
	}

	// No banner to show
	if (!bannerConfig) {
		return null;
	}

	const Icon = bannerConfig.icon;
	const borderColor =
		bannerConfig.variant === "destructive"
			? "border-l-red-500"
			: "border-l-amber-500";
	const bgColor =
		bannerConfig.variant === "destructive"
			? "bg-red-50 dark:bg-red-950/30"
			: "bg-amber-50 dark:bg-amber-950/30";

	return (
		<Card className={cn("mx-6 mt-6 border-l-4", borderColor, bgColor)}>
			<CardContent className="flex items-center justify-between py-4">
				<div className="flex items-center gap-3">
					<Icon className="size-5" />
					<span className="font-medium">{bannerConfig.text}</span>
				</div>
				<div className="flex items-center gap-3">
					{isOwner && bannerConfig.ctaText && bannerConfig.ctaHref ? (
						<Button asChild size="sm" variant="default">
							<Link href={bannerConfig.ctaHref}>{bannerConfig.ctaText}</Link>
						</Button>
					) : (
						!isOwner && (
							<span className="text-muted-foreground text-sm">
								Ask your organisation admin to subscribe
							</span>
						)
					)}
				</div>
			</CardContent>
		</Card>
	);
}
