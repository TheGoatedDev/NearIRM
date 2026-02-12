"use client";

import { useRouter } from "next/navigation";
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
import { api } from "@/trpc/react";

interface DeleteScheduleDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	scheduleId: string;
	scheduleName: string;
	organizationId: string;
}

export function DeleteScheduleDialog({
	open,
	onOpenChange,
	scheduleId,
	scheduleName,
	organizationId,
}: DeleteScheduleDialogProps) {
	const router = useRouter();
	const utils = api.useUtils();

	const deleteMutation = api.schedules.delete.useMutation({
		onSuccess: () => {
			toast.success("Schedule deleted");
			void utils.schedules.list.invalidate({ organizationId });
			// Redirect to schedules list
			router.push("/dashboard/schedules");
		},
		onError: (error) => {
			toast.error(error.message || "Failed to delete schedule");
		},
	});

	const handleDelete = () => {
		deleteMutation.mutate({
			organizationId,
			scheduleId,
		});
	};

	return (
		<AlertDialog onOpenChange={onOpenChange} open={open}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Delete schedule</AlertDialogTitle>
					<AlertDialogDescription>
						Are you sure you want to delete{" "}
						<span className="font-semibold">{scheduleName}</span>? This will
						permanently remove the schedule, all layers, team assignments, and
						overrides. This action cannot be undone.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={deleteMutation.isPending}>
						Cancel
					</AlertDialogCancel>
					<AlertDialogAction
						className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						disabled={deleteMutation.isPending}
						onClick={handleDelete}
					>
						{deleteMutation.isPending ? "Deleting..." : "Delete Schedule"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
