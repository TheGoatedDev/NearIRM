"use client";

import { CreditCard, FileText, RefreshCw } from "lucide-react";
import { useState } from "react";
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
import { PlanSelectionCard } from "../_components/plan-selection-card";
import { SubscriptionStatusBanner } from "../_components/subscription-status-banner";

export default function BillingPage() {
	const { data: org, isPending: orgLoading } =
		authClient.useActiveOrganization();
	const { data: session } = authClient.useSession();
	const [portalLoading, setPortalLoading] = useState(false);
	const utils = api.useUtils();

	const syncMutation = api.billing.syncSubscription.useMutation({
		onSuccess: () => {
			toast.success("Subscription synced successfully");
			void utils.billing.getOwnerStatus.invalidate();
			void utils.billing.getStatus.invalidate();
		},
		onError: (error) => {
			toast.error(error.message ?? "Failed to sync subscription");
		},
	});

	// Determine if current user is the org owner
	const isOwner =
		org?.members?.some(
			(member) =>
				member.userId === session?.user?.id && member.role === "owner",
		) ?? false;

	// Fetch billing status based on role
	const { data: ownerBillingStatus, isLoading: ownerBillingLoading } =
		api.billing.getOwnerStatus.useQuery(
			{ organizationId: org?.id ?? "" },
			{ enabled: !!org?.id && isOwner },
		);

	const { data: memberBillingStatus, isLoading: memberBillingLoading } =
		api.billing.getStatus.useQuery(
			{ organizationId: org?.id ?? "" },
			{ enabled: !!org?.id && !isOwner },
		);

	const billingStatusLoading = isOwner
		? ownerBillingLoading
		: memberBillingLoading;

	const handleBillingPortal = async () => {
		if (!org?.id) {
			toast.error("No organization selected");
			return;
		}

		setPortalLoading(true);

		try {
			const result = await authClient.customer.portal({
				referenceId: org.id,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to open billing portal");
				setPortalLoading(false);
				return;
			}

			if (result.data?.url) {
				window.open(result.data.url, "_blank");
				setPortalLoading(false);
			}
		} catch (err) {
			const message = err instanceof Error ? err.message : "An error occurred";
			toast.error(message);
			setPortalLoading(false);
		}
	};

	// No organization selected
	if (!org && !orgLoading) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Select an organization to manage billing.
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
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{/* Header */}
			<div>
				<h2 className="font-semibold text-lg">Billing</h2>
				<p className="text-muted-foreground text-sm">
					Manage your subscription and billing details.
				</p>
			</div>

			{/* Subscription Status Banner (for owners with full details) */}
			{isOwner && !billingStatusLoading && ownerBillingStatus && (
				<SubscriptionStatusBanner
					currentPeriodEnd={ownerBillingStatus.subscription?.periodEnd ?? null}
					status={
						(ownerBillingStatus.subscription?.status as
							| "trialing"
							| "active"
							| "canceled"
							| "past_due") ?? null
					}
					trialEndsAt={ownerBillingStatus?.subscription?.trialEnd ?? null}
				/>
			)}
			{isOwner && billingStatusLoading && <Skeleton className="h-16" />}

			{/* Simple status card for non-owners */}
			{!isOwner && !billingStatusLoading && memberBillingStatus && (
				<Card>
					<CardContent className="py-4">
						<div className="flex items-center justify-between">
							<div>
								<p className="font-medium">
									{memberBillingStatus.planName ?? "No Plan"}
								</p>
								<p className="text-muted-foreground text-sm">
									{memberBillingStatus.isTrialing
										? `Trial: ${memberBillingStatus.daysLeftInTrial} day${memberBillingStatus.daysLeftInTrial !== 1 ? "s" : ""} left`
										: memberBillingStatus.status === "active"
											? "Active"
											: memberBillingStatus.requiresUpgrade
												? "Expired"
												: "Inactive"}
								</p>
							</div>
							{(memberBillingStatus.isTrialing ||
								memberBillingStatus.requiresUpgrade) && (
								<p className="text-muted-foreground text-sm">
									Ask your organisation admin to subscribe
								</p>
							)}
						</div>
					</CardContent>
				</Card>
			)}
			{!isOwner && billingStatusLoading && <Skeleton className="h-16" />}

			{/* Plan Selection Card (owner only) */}
			{isOwner && !billingStatusLoading && ownerBillingStatus && (
				<PlanSelectionCard
					currentInterval={
						ownerBillingStatus.subscription?.plan === "yearly" ||
						ownerBillingStatus.subscription?.plan === "year"
							? "yearly"
							: "monthly"
					}
					currentStatus={
						ownerBillingStatus.subscription?.status as
							| "trialing"
							| "active"
							| "canceled"
							| "past_due"
							| "expired"
							| null
					}
					organizationId={org?.id ?? ""}
					periodEnd={ownerBillingStatus.subscription?.periodEnd}
				/>
			)}

			{/* Billing Card (owner only) */}
			{isOwner && (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<CreditCard className="size-5" />
							Billing
						</CardTitle>
						<CardDescription>
							Manage your subscription, update payment methods, and view
							invoices.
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
									disabled={portalLoading}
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
									disabled={portalLoading}
									onClick={handleBillingPortal}
									size="sm"
									variant="outline"
								>
									View
								</Button>
							</div>
							{/* Sync Subscription */}
							<div className="flex items-start justify-between rounded-lg border border-border bg-muted/50 p-4">
								<div className="flex items-start gap-3">
									<RefreshCw className="mt-0.5 size-5 text-muted-foreground" />
									<div>
										<p className="font-medium text-sm">Sync Subscription</p>
										<p className="text-muted-foreground text-sm">
											Pull latest status from Polar
										</p>
									</div>
								</div>
								<Button
									disabled={syncMutation.isPending}
									onClick={() =>
										syncMutation.mutate({ organizationId: org?.id ?? "" })
									}
									size="sm"
									variant="outline"
								>
									{syncMutation.isPending ? "Syncing..." : "Sync"}
								</Button>
							</div>
						</div>

						<div className="pt-2">
							<Button disabled={portalLoading} onClick={handleBillingPortal}>
								{portalLoading ? "Opening..." : "Manage Billing"}
							</Button>
						</div>
					</CardContent>
				</Card>
			)}
		</div>
	);
}
