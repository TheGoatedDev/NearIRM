"use client";

import { format, formatDistanceToNow } from "date-fns";
import { AlertTriangle, CheckCircle, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type SubscriptionStatus =
	| "trialing"
	| "active"
	| "canceled"
	| "past_due"
	| null
	| undefined;

interface SubscriptionStatusBannerProps {
	status: SubscriptionStatus;
	trialEndsAt?: Date | string | null;
	currentPeriodEnd?: Date | string | null;
}

interface StatusConfig {
	icon: React.ComponentType<{ className?: string }>;
	title: string;
	badgeVariant: "default" | "secondary" | "destructive" | "outline";
	borderColor: string;
	bgColor: string;
}

const statusConfigs: Record<NonNullable<SubscriptionStatus>, StatusConfig> = {
	trialing: {
		icon: Clock,
		title: "Free Trial",
		badgeVariant: "secondary",
		borderColor: "border-l-amber-500",
		bgColor: "bg-amber-50 dark:bg-amber-950/30",
	},
	active: {
		icon: CheckCircle,
		title: "Active Subscription",
		badgeVariant: "default",
		borderColor: "border-l-green-500",
		bgColor: "bg-green-50 dark:bg-green-950/30",
	},
	canceled: {
		icon: AlertTriangle,
		title: "Subscription Canceled",
		badgeVariant: "destructive",
		borderColor: "border-l-red-500",
		bgColor: "bg-red-50 dark:bg-red-950/30",
	},
	past_due: {
		icon: AlertTriangle,
		title: "Payment Past Due",
		badgeVariant: "destructive",
		borderColor: "border-l-red-500",
		bgColor: "bg-red-50 dark:bg-red-950/30",
	},
};

function parseDate(value: Date | string | null | undefined): Date | null {
	if (!value) return null;
	if (value instanceof Date) return value;
	const parsed = new Date(value);
	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getStatusDetail(
	status: SubscriptionStatus,
	trialEndsAt: Date | null,
	currentPeriodEnd: Date | null,
): string | null {
	switch (status) {
		case "trialing":
			if (trialEndsAt) {
				return `Trial ends ${formatDistanceToNow(trialEndsAt, { addSuffix: true })}`;
			}
			return null;
		case "active":
			if (currentPeriodEnd) {
				return `Renews ${formatDistanceToNow(currentPeriodEnd, { addSuffix: true })}`;
			}
			return null;
		case "canceled":
			if (currentPeriodEnd) {
				return `Access until ${format(currentPeriodEnd, "MMM d, yyyy")}`;
			}
			return "Access ends at period end";
		case "past_due":
			return "Please update payment method";
		default:
			return null;
	}
}

export function SubscriptionStatusBanner({
	status,
	trialEndsAt,
	currentPeriodEnd,
}: SubscriptionStatusBannerProps) {
	// Handle no subscription state
	if (!status) {
		return (
			<Card className="border-l-4 border-l-muted bg-muted/30">
				<CardContent className="flex items-center justify-between py-4">
					<div className="flex items-center gap-3">
						<Clock className="size-5 text-muted-foreground" />
						<span className="font-medium">No Subscription</span>
						<Badge variant="outline">None</Badge>
					</div>
				</CardContent>
			</Card>
		);
	}

	const config = statusConfigs[status];
	const Icon = config.icon;
	const parsedTrialEndsAt = parseDate(trialEndsAt);
	const parsedPeriodEnd = parseDate(currentPeriodEnd);
	const detail = getStatusDetail(status, parsedTrialEndsAt, parsedPeriodEnd);

	return (
		<Card className={cn("border-l-4", config.borderColor, config.bgColor)}>
			<CardContent className="flex items-center justify-between py-4">
				<div className="flex items-center gap-3">
					<Icon className="size-5" />
					<span className="font-medium">{config.title}</span>
					<Badge variant={config.badgeVariant}>
						{status.replace("_", " ")}
					</Badge>
				</div>
				{detail && (
					<span className="text-muted-foreground text-sm">{detail}</span>
				)}
			</CardContent>
		</Card>
	);
}
