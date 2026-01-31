"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { api } from "@/trpc/react";
import { ResolveDialog } from "./resolve-dialog";

type AlertState = "firing" | "acknowledged" | "resolved";

interface AlertActionsProps {
	alertId: string;
	currentState: AlertState;
	organizationId: string;
}

export function AlertActions({
	alertId,
	currentState,
	organizationId,
}: AlertActionsProps) {
	const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
	const queryClient = useQueryClient();

	// Build query key for the alert.get query
	const getQueryKey = [
		["alert", "get"],
		{ input: { id: alertId, organizationId }, type: "query" },
	];

	const acknowledgeMutation = api.alert.acknowledge.useMutation({
		onMutate: async () => {
			// Cancel outgoing refetches
			await queryClient.cancelQueries({ queryKey: getQueryKey });

			// Snapshot previous value
			const previous = queryClient.getQueryData(getQueryKey);

			// Optimistically update
			queryClient.setQueryData(getQueryKey, (old: unknown) =>
				old && typeof old === "object"
					? { ...old, state: "acknowledged", acknowledgedAt: new Date() }
					: old,
			);

			return { previous };
		},
		onError: (_err, _vars, context) => {
			// Rollback on error
			if (context?.previous) {
				queryClient.setQueryData(getQueryKey, context.previous);
			}
			toast.error("Failed to acknowledge alert");
		},
		onSuccess: () => {
			toast.success("Alert acknowledged");
		},
		onSettled: () => {
			// Invalidate to ensure consistency
			void queryClient.invalidateQueries({ queryKey: [["alert"]] });
		},
	});

	const resolveMutation = api.alert.resolve.useMutation({
		onMutate: async () => {
			// Cancel outgoing refetches
			await queryClient.cancelQueries({ queryKey: getQueryKey });

			// Snapshot previous value
			const previous = queryClient.getQueryData(getQueryKey);

			// Optimistically update
			queryClient.setQueryData(getQueryKey, (old: unknown) =>
				old && typeof old === "object"
					? { ...old, state: "resolved", resolvedAt: new Date() }
					: old,
			);

			return { previous };
		},
		onError: (_err, _vars, context) => {
			// Rollback on error
			if (context?.previous) {
				queryClient.setQueryData(getQueryKey, context.previous);
			}
			toast.error("Failed to resolve alert");
		},
		onSuccess: (data) => {
			if (data.alreadyResolved) {
				toast.info("Alert was already resolved");
			} else {
				toast.success("Alert resolved");
			}
			setResolveDialogOpen(false);
		},
		onSettled: () => {
			// Invalidate to ensure consistency
			void queryClient.invalidateQueries({ queryKey: [["alert"]] });
		},
	});

	const handleAcknowledge = () => {
		acknowledgeMutation.mutate({ alertId });
	};

	const handleResolve = (comment: string) => {
		resolveMutation.mutate({ alertId, comment });
	};

	// If resolved, show badge only
	if (currentState === "resolved") {
		return (
			<Badge variant="secondary" className="gap-1.5">
				<CheckCircle className="size-3" />
				Resolved
			</Badge>
		);
	}

	// If acknowledged, show Resolve button only
	if (currentState === "acknowledged") {
		return (
			<>
				<Button
					variant="outline"
					onClick={() => setResolveDialogOpen(true)}
					disabled={resolveMutation.isPending}
				>
					<CheckCircle className="mr-2 size-4" />
					Resolve
				</Button>
				<ResolveDialog
					open={resolveDialogOpen}
					onOpenChange={setResolveDialogOpen}
					onResolve={handleResolve}
					isPending={resolveMutation.isPending}
				/>
			</>
		);
	}

	// If firing, show both Acknowledge and Resolve buttons
	return (
		<div className="flex gap-2">
			<Button
				variant="outline"
				onClick={handleAcknowledge}
				disabled={acknowledgeMutation.isPending}
			>
				<UserCheck className="mr-2 size-4" />
				{acknowledgeMutation.isPending ? "Acknowledging..." : "Acknowledge"}
			</Button>
			<Button
				variant="default"
				onClick={() => setResolveDialogOpen(true)}
				disabled={resolveMutation.isPending}
			>
				<CheckCircle className="mr-2 size-4" />
				Resolve
			</Button>
			<ResolveDialog
				open={resolveDialogOpen}
				onOpenChange={setResolveDialogOpen}
				onResolve={handleResolve}
				isPending={resolveMutation.isPending}
			/>
		</div>
	);
}
