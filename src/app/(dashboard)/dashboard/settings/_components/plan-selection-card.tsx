"use client";

import { format } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { PRICING } from "@/lib/pricing";
import { authClient } from "@/server/better-auth/client";
import { CancelSubscriptionDialog } from "./cancel-subscription-dialog";
import { PlanChangeDialog } from "./plan-change-dialog";

interface PlanSelectionCardProps {
	organizationId: string;
	currentStatus:
		| "trialing"
		| "active"
		| "canceled"
		| "past_due"
		| "expired"
		| null;
	currentInterval?: "monthly" | "yearly" | null;
	periodEnd?: string | Date | null;
	onSubscriptionChanged?: () => void;
}

export function PlanSelectionCard({
	organizationId,
	currentStatus,
	currentInterval,
	periodEnd,
	onSubscriptionChanged,
}: PlanSelectionCardProps) {
	const [interval, setInterval] = useState<"monthly" | "yearly">(
		currentInterval === "yearly" ? "yearly" : "monthly",
	);
	const [loading, setLoading] = useState(false);
	const [showChangeDialog, setShowChangeDialog] = useState(false);
	const [showCancelDialog, setShowCancelDialog] = useState(false);
	const [pendingInterval, setPendingInterval] = useState<"monthly" | "yearly">(
		"monthly",
	);

	const isActive = currentStatus === "active";
	const isCanceled = currentStatus === "canceled";
	const isExpired = currentStatus === "expired";
	const isTrialing = currentStatus === "trialing";
	const displayPrice = interval === "yearly" ? PRICING.annual : PRICING.monthly;
	const billingPeriod = interval === "yearly" ? "year" : "month";

	const handlePlanChange = (newInterval: "monthly" | "yearly") => {
		setPendingInterval(newInterval);
		setShowChangeDialog(true);
	};

	const handleDialogSuccess = () => {
		onSubscriptionChanged?.();
		toast.success("Check the billing portal to complete the change");
	};

	const handleCheckout = async () => {
		setLoading(true);
		try {
			const result = await authClient.checkout({
				slug: interval,
				referenceId: organizationId,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to start checkout");
				setLoading(false);
				return;
			}

			if (result.data?.url) {
				window.location.href = result.data.url;
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "Checkout failed");
			setLoading(false);
		}
	};

	const handleManageBilling = async () => {
		setLoading(true);
		try {
			const result = await authClient.customer.portal({
				referenceId: organizationId,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to open billing portal");
				setLoading(false);
				return;
			}

			if (result.data?.url) {
				window.open(result.data.url, "_blank");
				setLoading(false);
			}
		} catch (err) {
			toast.error(err instanceof Error ? err.message : "An error occurred");
			setLoading(false);
		}
	};

	return (
		<Card>
			<CardHeader>
				<div className="flex items-center justify-between">
					<div>
						<CardTitle>{BILLING_CONFIG.planName}</CardTitle>
						<CardDescription>Full access to all features</CardDescription>
					</div>
					{isActive && <Badge variant="default">Current Plan</Badge>}
				</div>
			</CardHeader>
			<CardContent className="space-y-6">
				{/* Price Display */}
				<div className="text-center">
					<div className="transition-all duration-300">
						<span className="font-bold text-4xl">${displayPrice}</span>
						<span className="text-muted-foreground text-xl">
							/{billingPeriod}
						</span>
					</div>
					{interval === "yearly" && (
						<p className="mt-2 text-muted-foreground text-sm">
							${PRICING.monthly}/month billed annually
						</p>
					)}
				</div>

				{/* Active Subscription: Show change interval and cancel options */}
				{isActive && currentInterval && (
					<>
						<div className="space-y-3">
							{/* Change Interval Button */}
							<Button
								className="w-full"
								onClick={() =>
									handlePlanChange(
										currentInterval === "monthly" ? "yearly" : "monthly",
									)
								}
								variant="outline"
							>
								{currentInterval === "monthly"
									? `Switch to Yearly (save ${PRICING.savings}%)`
									: "Switch to Monthly"}
							</Button>

							{/* Manage Billing Button */}
							<Button
								className="w-full"
								disabled={loading}
								onClick={handleManageBilling}
							>
								{loading ? "Opening..." : "Manage Billing"}
							</Button>

							{/* Cancel Subscription Link */}
							<div className="text-center">
								<button
									className="text-muted-foreground text-sm hover:text-foreground hover:underline"
									onClick={() => setShowCancelDialog(true)}
								>
									Cancel subscription
								</button>
							</div>
						</div>
					</>
				)}

				{/* Canceled with remaining access */}
				{isCanceled && periodEnd && (
					<>
						<div className="rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950">
							<p className="text-amber-900 text-sm dark:text-amber-100">
								Subscription ending on{" "}
								{format(new Date(periodEnd), "MMMM d, yyyy")}
							</p>
						</div>
						<div className="flex items-center justify-center gap-4">
							<span
								className={
									interval === "monthly"
										? "font-semibold"
										: "text-muted-foreground"
								}
							>
								Monthly
							</span>
							<Switch
								aria-label="Toggle billing period"
								checked={interval === "yearly"}
								onCheckedChange={(checked) =>
									setInterval(checked ? "yearly" : "monthly")
								}
							/>
							<span
								className={
									interval === "yearly"
										? "font-semibold"
										: "text-muted-foreground"
								}
							>
								Yearly
							</span>
							{interval === "yearly" && (
								<span className="rounded-full bg-green-500/10 px-2 py-1 font-medium text-green-600 text-sm">
									Save {PRICING.savings}%
								</span>
							)}
						</div>
						<Button
							className="w-full"
							disabled={loading}
							onClick={handleCheckout}
						>
							{loading ? "Loading..." : "Resubscribe"}
						</Button>
					</>
				)}

				{/* New subscription / Trialing / Expired: Show interval toggle and subscribe */}
				{!isActive && !isCanceled && (
					<>
						{/* Interval Toggle */}
						<div className="flex items-center justify-center gap-4">
							<span
								className={
									interval === "monthly"
										? "font-semibold"
										: "text-muted-foreground"
								}
							>
								Monthly
							</span>
							<Switch
								aria-label="Toggle billing period"
								checked={interval === "yearly"}
								onCheckedChange={(checked) =>
									setInterval(checked ? "yearly" : "monthly")
								}
							/>
							<span
								className={
									interval === "yearly"
										? "font-semibold"
										: "text-muted-foreground"
								}
							>
								Yearly
							</span>
							{interval === "yearly" && (
								<span className="rounded-full bg-green-500/10 px-2 py-1 font-medium text-green-600 text-sm">
									Save {PRICING.savings}%
								</span>
							)}
						</div>

						{/* Messaging for trialing status */}
						{isTrialing && (
							<p className="text-center text-muted-foreground text-sm">
								Subscribe to continue after trial
							</p>
						)}

						{/* Subscribe Button */}
						<div className="pt-2">
							<Button
								className="w-full"
								disabled={loading}
								onClick={handleCheckout}
							>
								{loading ? "Loading..." : "Subscribe Now"}
							</Button>
						</div>
					</>
				)}
			</CardContent>

			{/* Plan Change Dialog */}
			{currentInterval && (
				<PlanChangeDialog
					currentInterval={currentInterval}
					newInterval={pendingInterval}
					onOpenChange={setShowChangeDialog}
					onSuccess={handleDialogSuccess}
					open={showChangeDialog}
					organizationId={organizationId}
				/>
			)}

			{/* Cancel Subscription Dialog */}
			<CancelSubscriptionDialog
				onOpenChange={setShowCancelDialog}
				onSuccess={handleDialogSuccess}
				open={showCancelDialog}
				organizationId={organizationId}
				periodEnd={periodEnd ?? null}
			/>
		</Card>
	);
}
