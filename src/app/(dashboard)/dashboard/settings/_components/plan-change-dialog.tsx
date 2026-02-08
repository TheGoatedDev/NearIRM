"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { PRICING } from "@/lib/pricing";
import { authClient } from "@/server/better-auth/client";

interface PlanChangeDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	currentInterval: "monthly" | "yearly";
	newInterval: "monthly" | "yearly";
	organizationId: string;
	onSuccess: () => void;
}

export function PlanChangeDialog({
	open,
	onOpenChange,
	currentInterval,
	newInterval,
	organizationId,
	onSuccess,
}: PlanChangeDialogProps) {
	const [loading, setLoading] = useState(false);

	const handleConfirm = async () => {
		setLoading(true);
		try {
			const result = await authClient.customer.portal({
				referenceId: organizationId,
			});
			if (result.data?.url) {
				window.open(result.data.url, "_blank");
				toast.info("Manage your subscription in the billing portal");
				onSuccess();
				onOpenChange(false);
			} else {
				toast.error("Failed to open billing portal");
			}
		} catch (err) {
			toast.error("Failed to open billing portal");
		} finally {
			setLoading(false);
		}
	};

	const isUpgradingToYearly = newInterval === "yearly";
	const currentPrice =
		currentInterval === "monthly" ? PRICING.monthly : PRICING.annual;
	const newPrice = newInterval === "monthly" ? PRICING.monthly : PRICING.annual;

	return (
		<AlertDialog onOpenChange={onOpenChange} open={open}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Change Billing Interval</AlertDialogTitle>
					<AlertDialogDescription asChild>
						<div className="space-y-2 text-sm">
							{isUpgradingToYearly ? (
								<p>
									You&apos;re switching from monthly (${currentPrice}/mo) to
									yearly ($
									{newPrice}/yr). This change takes effect immediately.
									You&apos;ll receive a prorated credit for your remaining
									monthly period.
								</p>
							) : (
								<p>
									You&apos;re switching from yearly (${currentPrice}/yr) to
									monthly ($
									{newPrice}/mo). This change takes effect immediately. Your
									payment will be prorated.
								</p>
							)}
							<p className="text-muted-foreground">
								The billing portal will guide you through the final confirmation
								and payment adjustment.
							</p>
						</div>
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={loading}>
						Keep Current Plan
					</AlertDialogCancel>
					<AlertDialogAction disabled={loading} onClick={handleConfirm}>
						{loading ? "Opening portal..." : "Confirm Change"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
