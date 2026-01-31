"use client";

import { useState } from "react";
import { format } from "date-fns";
import { Plus, Trash2, Clock, CalendarClock } from "lucide-react";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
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
import { SuppressionWindowDialog } from "./suppression-window-dialog";

interface SuppressionWindowsSectionProps {
	organizationId: string;
}

type WindowStatus = "active" | "scheduled" | "expired";

function getWindowStatus(startTime: Date, endTime: Date): WindowStatus {
	const now = new Date();
	if (now < startTime) return "scheduled";
	if (now > endTime) return "expired";
	return "active";
}

function StatusBadge({ status }: { status: WindowStatus }) {
	switch (status) {
		case "active":
			return (
				<Badge className="bg-green-500/20 text-green-700 border-green-500/30">
					Active
				</Badge>
			);
		case "scheduled":
			return (
				<Badge className="bg-blue-500/20 text-blue-700 border-blue-500/30">
					Scheduled
				</Badge>
			);
		case "expired":
			return (
				<Badge className="bg-gray-500/20 text-gray-500 border-gray-500/30">
					Expired
				</Badge>
			);
	}
}

export function SuppressionWindowsSection({
	organizationId,
}: SuppressionWindowsSectionProps) {
	const [dialogOpen, setDialogOpen] = useState(false);
	const [deleteWindowId, setDeleteWindowId] = useState<string | null>(null);

	const utils = api.useUtils();

	const { data: windows, isPending } =
		api.policies.listSuppressionWindows.useQuery(
			{ organizationId, activeOnly: false },
			{ enabled: Boolean(organizationId) }
		);

	const deleteWindow = api.policies.deleteSuppressionWindow.useMutation({
		onSuccess: () => {
			toast.success("Suppression window deleted");
			setDeleteWindowId(null);
		},
		onError: (err) => {
			toast.error(err.message || "Failed to delete suppression window");
		},
		onSettled: () => {
			void utils.policies.listSuppressionWindows.invalidate();
		},
	});

	const handleDelete = () => {
		if (deleteWindowId) {
			deleteWindow.mutate({
				organizationId,
				windowId: deleteWindowId,
			});
		}
	};

	return (
		<>
			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<div>
						<CardTitle className="flex items-center gap-2">
							<CalendarClock className="size-5" />
							Suppression Windows
						</CardTitle>
						<CardDescription>
							Mute all alerts during maintenance windows
						</CardDescription>
					</div>
					<Button onClick={() => setDialogOpen(true)}>
						<Plus className="mr-2 size-4" />
						Create Window
					</Button>
				</CardHeader>
				<CardContent>
					{isPending ? (
						<div className="space-y-2">
							<Skeleton className="h-10 w-full" />
							<Skeleton className="h-16 w-full" />
							<Skeleton className="h-16 w-full" />
						</div>
					) : windows && windows.length > 0 ? (
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Name</TableHead>
									<TableHead>Time Range</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Reason</TableHead>
									<TableHead className="w-[80px]">Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{windows.map((window) => {
									const status = getWindowStatus(
										window.startTime,
										window.endTime
									);
									const canDelete = status !== "expired";

									return (
										<TableRow key={window.id}>
											<TableCell className="font-medium">
												{window.name}
											</TableCell>
											<TableCell>
												<div className="flex items-center gap-2 text-sm">
													<Clock className="size-4 text-muted-foreground" />
													<span>
														{format(window.startTime, "MMM d, h:mm a")} -{" "}
														{format(window.endTime, "MMM d, h:mm a")}
													</span>
												</div>
											</TableCell>
											<TableCell>
												<StatusBadge status={status} />
											</TableCell>
											<TableCell className="text-muted-foreground max-w-[200px] truncate">
												{window.reason || "-"}
											</TableCell>
											<TableCell>
												{canDelete ? (
													<Button
														disabled={deleteWindow.isPending}
														onClick={() => setDeleteWindowId(window.id)}
														size="icon-sm"
														variant="ghost"
													>
														<Trash2 className="size-4 text-destructive" />
														<span className="sr-only">Delete</span>
													</Button>
												) : (
													<span className="text-muted-foreground text-xs">
														-
													</span>
												)}
											</TableCell>
										</TableRow>
									);
								})}
							</TableBody>
						</Table>
					) : (
						<div className="flex flex-col items-center justify-center py-8 text-center">
							<CalendarClock className="size-12 text-muted-foreground mb-4" />
							<p className="text-muted-foreground">
								No suppression windows.
							</p>
							<p className="text-muted-foreground text-sm mt-1">
								Create one to mute alerts during maintenance.
							</p>
						</div>
					)}
				</CardContent>
			</Card>

			<SuppressionWindowDialog
				onOpenChange={setDialogOpen}
				open={dialogOpen}
				organizationId={organizationId}
			/>

			<AlertDialog
				onOpenChange={(open) => !open && setDeleteWindowId(null)}
				open={Boolean(deleteWindowId)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete Suppression Window</AlertDialogTitle>
						<AlertDialogDescription>
							Are you sure you want to delete this suppression window? Alerts
							will no longer be muted during this time period.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
							disabled={deleteWindow.isPending}
							onClick={handleDelete}
						>
							{deleteWindow.isPending ? "Deleting..." : "Delete"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
