"use client";

import { formatDistanceToNow } from "date-fns";
import { Building2, CreditCard, Users } from "lucide-react";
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

	// Fetch subscription data when org changes
	useEffect(() => {
		if (!org?.id) {
			setSubscription(null);
			return;
		}

		const fetchSubscription = async () => {
			setSubscriptionLoading(true);
			try {
				const result = await authClient.subscription.list({
					query: {
						referenceId: org.id,
						customerType: "organization",
					},
				});

				if (result.data && result.data.length > 0) {
					const sub = result.data[0];
					if (sub) {
						setSubscription({
							status: (sub.status ?? null) as SubscriptionStatus,
							trialEnd: sub.trialEnd ? String(sub.trialEnd) : null,
							periodEnd: sub.periodEnd ? String(sub.periodEnd) : null,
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
			const result = await authClient.subscription.billingPortal({
				referenceId: org.id,
				customerType: "organization",
				returnUrl: `${window.location.origin}/dashboard/settings/organization`,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to open billing portal");
				setBillingLoading(false);
				return;
			}

			// Auto-redirect to Stripe billing portal
			if (result.data?.url) {
				window.location.href = result.data.url;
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
				<CardContent>
					<Button disabled={billingLoading} onClick={handleBillingPortal}>
						{billingLoading ? "Opening..." : "Manage Billing"}
					</Button>
				</CardContent>
			</Card>
		</div>
	);
}
