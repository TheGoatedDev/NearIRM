"use client";

import { format } from "date-fns";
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
import { authClient } from "@/server/better-auth/client";

interface CancelSubscriptionDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
	periodEnd: string | Date | null;
	onSuccess: () => void;
}

export function CancelSubscriptionDialog({
	open,
	onOpenChange,
	organizationId,
	periodEnd,
	onSuccess,
}: CancelSubscriptionDialogProps) {
	const [loading, setLoading] = useState(false);

	const handleCancel = async () => {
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

	const formattedPeriodEnd = periodEnd
		? format(new Date(periodEnd), "MMMM d, yyyy")
		: "the end of your current billing period";

	return (
		<AlertDialog onOpenChange={onOpenChange} open={open}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Cancel Subscription</AlertDialogTitle>
					<AlertDialogDescription asChild>
						<div className="space-y-3 text-sm">
							<p className="font-medium text-foreground">
								Are you sure you want to cancel your NearIRM Pro subscription?
							</p>
							<p>
								You&apos;ll retain full access until {formattedPeriodEnd}. After
								that, your organisation will enter read-only mode.
							</p>
							<p className="text-muted-foreground">
								In read-only mode, you can still view all your data but
								won&apos;t be able to create or modify alerts, policies,
								schedules, or other resources.
							</p>
							<p className="text-muted-foreground">
								You can resubscribe at any time to restore full access.
							</p>
						</div>
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={loading}>
						Keep Subscription
					</AlertDialogCancel>
					<AlertDialogAction
						className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						disabled={loading}
						onClick={handleCancel}
					>
						{loading ? "Opening portal..." : "Cancel Subscription"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
