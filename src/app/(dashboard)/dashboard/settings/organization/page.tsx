"use client";

import { formatDistanceToNow } from "date-fns";
import {
	Activity,
	AlertCircle,
	Building2,
	CreditCard,
	FileText,
	Users,
	Zap,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { InlineEditInput } from "../_components/inline-edit-input";
import { SubscriptionStatusBanner } from "../_components/subscription-status-banner";

type SubscriptionStatus =
	| "trialing"
	| "active"
	| "canceled"
	| "past_due"
	| null;

interface SubscriptionInfo {
	status: SubscriptionStatus;
	trialEnd?: string | null;
	periodEnd?: string | null;
}

export default function OrganizationPage() {
	const {
		data: org,
		isPending: orgLoading,
		refetch: refetchOrg,
	} = authClient.useActiveOrganization();
	const { data: session } = authClient.useSession();
	const [billingLoading, setBillingLoading] = useState(false);
	const [subscription, setSubscription] = useState<SubscriptionInfo | null>(
		null,
	);
	const [subscriptionLoading, setSubscriptionLoading] = useState(false);

	// Fetch usage stats
	const { data: orgMembers } = api.teams.listOrgMembers.useQuery(
		{ organizationId: org?.id ?? "" },
		{ enabled: !!org?.id },
	);
	const { data: integrations } = api.integrations.list.useQuery(
		{ organizationId: org?.id ?? "" },
		{ enabled: !!org?.id },
	);
	const { data: alerts } = api.alert.list.useQuery(
		{ organizationId: org?.id ?? "" },
		{ enabled: !!org?.id },
	);

	// Fetch subscription data when org changes
	useEffect(() => {
		if (!org?.id) {
			setSubscription(null);
			return;
		}

		const fetchSubscription = async () => {
			setSubscriptionLoading(true);
			try {
				const result = await authClient.customer.subscriptions.list({
					query: {
						referenceId: org.id,
					},
				});

				if (result.data?.items && result.data.items.length > 0) {
					const sub = result.data.items[0];
					if (sub) {
						setSubscription({
							status: (sub.status ?? null) as SubscriptionStatus,
							trialEnd: sub.trial_end ? String(sub.trial_end) : null,
							periodEnd: sub.current_period_end
								? String(sub.current_period_end)
								: null,
						});
					} else {
						setSubscription({ status: null });
					}
				} else {
					setSubscription({ status: null });
				}
			} catch {
				setSubscription({ status: null });
			} finally {
				setSubscriptionLoading(false);
			}
		};

		fetchSubscription();
	}, [org?.id]);

	const handleBillingPortal = async () => {
		if (!org?.id) {
			toast.error("No organization selected");
			return;
		}

		setBillingLoading(true);

		try {
			const result = await authClient.customer.portal({
				referenceId: org.id,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to open billing portal");
				setBillingLoading(false);
				return;
			}

			if (result.data?.url) {
				window.open(result.data.url, "_blank");
				setBillingLoading(false);
			}
		} catch (err) {
			const message = err instanceof Error ? err.message : "An error occurred";
			toast.error(message);
			setBillingLoading(false);
		}
	};

	const handleNameSaved = () => {
		// Refetch organization data after name update
		refetchOrg();
	};

	// No organization selected
	if (!org && !orgLoading) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Select an organization to manage settings.
					</p>
				</div>
			</div>
		);
	}

	// Loading state
	if (orgLoading) {
		return (
			<div className="space-y-6">
				<div>
					<Skeleton className="h-7 w-32" />
					<Skeleton className="mt-1 h-4 w-64" />
				</div>
				<Skeleton className="h-16" />
				<Skeleton className="h-48" />
				<Skeleton className="h-32" />
			</div>
		);
	}

	const createdAt = org?.createdAt
		? formatDistanceToNow(new Date(org.createdAt), { addSuffix: true })
		: "Unknown";

	return (
		<div className="space-y-6">
			{/* Header */}
			<div>
				<h2 className="font-semibold text-lg">Organization</h2>
				<p className="text-muted-foreground text-sm">
					Manage your organization settings and subscription.
				</p>
			</div>

			{/* Subscription Status Banner */}
			{!subscriptionLoading && subscription && (
				<SubscriptionStatusBanner
					currentPeriodEnd={subscription.periodEnd}
					status={subscription.status}
					trialEndsAt={subscription.trialEnd}
				/>
			)}
			{subscriptionLoading && <Skeleton className="h-16" />}

			{/* Organization Details Card */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Building2 className="size-5" />
						Organization Details
					</CardTitle>
				</CardHeader>
				<CardContent>
					<dl className="space-y-4">
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Name
							</dt>
							<dd>
								{org?.id && org?.name ? (
									<InlineEditInput
										onSaved={handleNameSaved}
										organizationId={org.id}
										value={org.name}
									/>
								) : (
									<Skeleton className="h-6 w-40" />
								)}
							</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Slug
							</dt>
							<dd className="text-sm">{org?.slug ?? "N/A"}</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Owner
							</dt>
							<dd className="text-sm">{session?.user?.email ?? "Unknown"}</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Created
							</dt>
							<dd className="text-sm">{createdAt}</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								<span className="flex items-center gap-1">
									<Users className="size-4" />
									Members
								</span>
							</dt>
							<dd className="text-sm">
								{org?.members?.length ?? 1} member
								{(org?.members?.length ?? 1) !== 1 ? "s" : ""}
							</dd>
						</div>
					</dl>
				</CardContent>
			</Card>

			{/* Billing Card */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<CreditCard className="size-5" />
						Billing
					</CardTitle>
					<CardDescription>
						Manage your subscription, update payment methods, and view invoices.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-6">
					<div className="space-y-4">
						{/* Payment Method */}
						<div className="flex items-start justify-between rounded-lg border border-border bg-muted/50 p-4">
							<div className="flex items-start gap-3">
								<CreditCard className="mt-0.5 size-5 text-muted-foreground" />
								<div>
									<p className="font-medium text-sm">Payment Method</p>
									<p className="text-muted-foreground text-sm">
										Managed via billing portal
									</p>
								</div>
							</div>
							<Button
								disabled={billingLoading}
								onClick={handleBillingPortal}
								size="sm"
								variant="outline"
							>
								Update
							</Button>
						</div>

						{/* Invoice History */}
						<div className="flex items-start justify-between rounded-lg border border-border bg-muted/50 p-4">
							<div className="flex items-start gap-3">
								<FileText className="mt-0.5 size-5 text-muted-foreground" />
								<div>
									<p className="font-medium text-sm">Invoice History</p>
									<p className="text-muted-foreground text-sm">
										View past invoices and receipts
									</p>
								</div>
							</div>
							<Button
								disabled={billingLoading}
								onClick={handleBillingPortal}
								size="sm"
								variant="outline"
							>
								View
							</Button>
						</div>
					</div>

					<div className="pt-2">
						<Button disabled={billingLoading} onClick={handleBillingPortal}>
							{billingLoading ? "Opening..." : "Manage Billing"}
						</Button>
					</div>
				</CardContent>
			</Card>

			{/* Usage Stats Card */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Activity className="size-5" />
						Usage This Period
					</CardTitle>
					<CardDescription>
						Your organization's activity metrics
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid gap-4 sm:grid-cols-3">
						{/* Team Members */}
						<div className="flex items-start gap-3 rounded-lg border border-border p-4">
							<Users className="mt-0.5 size-5 text-muted-foreground" />
							<div>
								<p className="font-bold text-2xl">
									{orgMembers?.length ?? 0}
								</p>
								<p className="text-muted-foreground text-sm">Team Members</p>
							</div>
						</div>

						{/* Active Integrations */}
						<div className="flex items-start gap-3 rounded-lg border border-border p-4">
							<Zap className="mt-0.5 size-5 text-muted-foreground" />
							<div>
								<p className="font-bold text-2xl">
									{integrations?.length ?? 0}
								</p>
								<p className="text-muted-foreground text-sm">
									Active Integrations
								</p>
							</div>
						</div>

						{/* Alerts This Period */}
						<div className="flex items-start gap-3 rounded-lg border border-border p-4">
							<AlertCircle className="mt-0.5 size-5 text-muted-foreground" />
							<div>
								<p className="font-bold text-2xl">{alerts?.length ?? 0}</p>
								<p className="text-muted-foreground text-sm">Total Alerts</p>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
