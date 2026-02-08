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

interface ArchiveTeamDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	teamId: string;
	teamName: string;
	organizationId: string;
}

export function ArchiveTeamDialog({
	open,
	onOpenChange,
	teamId,
	teamName,
	organizationId,
}: ArchiveTeamDialogProps) {
	const router = useRouter();
	const utils = api.useUtils();

	const archiveMutation = api.teams.archive.useMutation({
		onSuccess: () => {
			toast.success("Team archived successfully");
			void utils.teams.list.invalidate({ organizationId });
			// Redirect to teams list
			router.push("/dashboard/teams");
		},
		onError: (error) => {
			toast.error(error.message || "Failed to archive team");
		},
	});

	const handleArchive = () => {
		archiveMutation.mutate({
			organizationId,
			teamId,
		});
	};

	return (
		<AlertDialog onOpenChange={onOpenChange} open={open}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Archive team</AlertDialogTitle>
					<AlertDialogDescription>
						Are you sure you want to archive{" "}
						<span className="font-semibold">{teamName}</span>? This team will be
						hidden from view but can be restored by an administrator later.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={archiveMutation.isPending}>
						Cancel
					</AlertDialogCancel>
					<AlertDialogAction
						className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						disabled={archiveMutation.isPending}
						onClick={handleArchive}
					>
						{archiveMutation.isPending ? "Archiving..." : "Archive Team"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
