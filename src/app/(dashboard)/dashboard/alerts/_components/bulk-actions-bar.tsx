"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle, UserCheck, X } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import type { AlertListItem } from "./alert-columns";

interface BulkActionsBarProps {
	selectedAlertIds: string[];
	selectedAlerts: AlertListItem[];
	onComplete: () => void;
}

export function BulkActionsBar({
	selectedAlertIds,
	selectedAlerts,
	onComplete,
}: BulkActionsBarProps) {
	const queryClient = useQueryClient();

	// Determine which actions are available based on selected alerts' states
	const canAcknowledge = useMemo(
		() => selectedAlerts.some((alert) => alert.state === "firing"),
		[selectedAlerts],
	);

	const canResolve = useMemo(
		() => selectedAlerts.some((alert) => alert.state !== "resolved"),
		[selectedAlerts],
	);

	const acknowledgeMutation = api.alert.bulkAcknowledge.useMutation({
		onSuccess: (data) => {
			if (data.succeeded > 0) {
				toast.success(
					`Acknowledged ${data.succeeded} alert${data.succeeded > 1 ? "s" : ""}${
						data.failed > 0 ? `, ${data.failed} failed` : ""
					}`,
				);
			}
			if (data.failed > 0 && data.succeeded === 0) {
				toast.error(`Failed to acknowledge ${data.failed} alert(s)`);
			}
			onComplete();
		},
		onError: () => {
			toast.error("Failed to acknowledge alerts");
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: [["alert"]] });
		},
	});

	const resolveMutation = api.alert.bulkResolve.useMutation({
		onSuccess: (data) => {
			if (data.succeeded > 0) {
				toast.success(
					`Resolved ${data.succeeded} alert${data.succeeded > 1 ? "s" : ""}${
						data.failed > 0 ? `, ${data.failed} failed` : ""
					}`,
				);
			}
			if (data.failed > 0 && data.succeeded === 0) {
				toast.error(`Failed to resolve ${data.failed} alert(s)`);
			}
			onComplete();
		},
		onError: () => {
			toast.error("Failed to resolve alerts");
		},
		onSettled: () => {
			void queryClient.invalidateQueries({ queryKey: [["alert"]] });
		},
	});

	const handleAcknowledge = () => {
		acknowledgeMutation.mutate({ alertIds: selectedAlertIds });
	};

	const handleResolve = () => {
		resolveMutation.mutate({ alertIds: selectedAlertIds, comment: "" });
	};

	const isPending = acknowledgeMutation.isPending || resolveMutation.isPending;

	return (
		<div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2">
			<div className="flex items-center gap-3 rounded-lg border bg-background p-4 shadow-lg">
				<span className="text-muted-foreground text-sm">
					{selectedAlertIds.length} alert
					{selectedAlertIds.length > 1 ? "s" : ""} selected
				</span>
				<div className="flex gap-2">
					<Button
						disabled={!canAcknowledge || isPending}
						onClick={handleAcknowledge}
						size="sm"
						variant="outline"
					>
						<UserCheck className="mr-2 size-4" />
						Acknowledge
					</Button>
					<Button
						disabled={!canResolve || isPending}
						onClick={handleResolve}
						size="sm"
						variant="default"
					>
						<CheckCircle className="mr-2 size-4" />
						Resolve
					</Button>
					<Button
						disabled={isPending}
						onClick={onComplete}
						size="sm"
						variant="ghost"
					>
						<X className="size-4" />
					</Button>
				</div>
			</div>
		</div>
	);
}
