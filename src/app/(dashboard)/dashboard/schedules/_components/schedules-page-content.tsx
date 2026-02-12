"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { useSetPageHeader } from "../../../_components/page-header-context";
import { CreateScheduleDialog } from "./create-schedule-dialog";
import { DeleteScheduleDialog } from "./delete-schedule-dialog";
import { EditScheduleDialog } from "./edit-schedule-dialog";
import { SchedulesTable } from "./schedules-table";

export function SchedulesPageContent() {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const [dialogOpen, setDialogOpen] = useState(false);
	const [editScheduleId, setEditScheduleId] = useState<string | null>(null);
	const [deleteScheduleId, setDeleteScheduleId] = useState<string | null>(null);
	const [deleteScheduleName, setDeleteScheduleName] = useState("");

	// Set page header
	useSetPageHeader({
		breadcrumbs: [
			{ label: "Dashboard", href: "/dashboard" },
			{ label: "Schedules" },
		],
		title: "On-Call Schedules",
	});

	const { data: schedules, isPending } = api.schedules.list.useQuery(
		{ organizationId: activeOrganization?.id ?? "" },
		{ enabled: Boolean(activeOrganization?.id) },
	);

	// Fetch full schedule data when editing
	const { data: editScheduleData } = api.schedules.get.useQuery(
		{
			organizationId: activeOrganization?.id ?? "",
			scheduleId: editScheduleId ?? "",
		},
		{ enabled: Boolean(activeOrganization?.id && editScheduleId) },
	);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Please select an organization from the sidebar to view schedules.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Header with create button */}
			<div className="flex items-center justify-end">
				<Button onClick={() => setDialogOpen(true)}>
					<Plus className="mr-2 size-4" />
					Create Schedule
				</Button>
			</div>

			{/* Content */}
			{isPending ? (
				<div className="space-y-2">
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
				</div>
			) : schedules && schedules.length > 0 ? (
				<SchedulesTable
					data={schedules}
					onDelete={(id, name) => {
						setDeleteScheduleId(id);
						setDeleteScheduleName(name);
					}}
					onEdit={(id) => setEditScheduleId(id)}
					organizationId={activeOrganization.id}
				/>
			) : (
				<div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-12">
					<div className="text-center">
						<h2 className="font-semibold text-xl">No schedules yet</h2>
						<p className="mt-2 mb-4 text-muted-foreground">
							Create your first on-call schedule to manage team rotations.
						</p>
						<Button onClick={() => setDialogOpen(true)}>
							<Plus className="mr-2 size-4" />
							Create Schedule
						</Button>
					</div>
				</div>
			)}

			{/* Create schedule dialog */}
			<CreateScheduleDialog
				onOpenChange={setDialogOpen}
				open={dialogOpen}
				organizationId={activeOrganization.id}
			/>

			{/* Edit schedule dialog */}
			{editScheduleId && editScheduleData && (
				<EditScheduleDialog
					layer={
						editScheduleData.layers[0]
							? {
									handoffTime: editScheduleData.layers[0].handoffTime,
									rotationStartDate:
										editScheduleData.layers[0].rotationStartDate,
									teams: editScheduleData.layers[0].teams,
								}
							: null
					}
					onOpenChange={(open) => {
						if (!open) setEditScheduleId(null);
					}}
					open={true}
					organizationId={activeOrganization.id}
					schedule={{
						id: editScheduleData.id,
						name: editScheduleData.name,
						description: editScheduleData.description,
						timezone: editScheduleData.timezone,
					}}
				/>
			)}

			{/* Delete schedule dialog */}
			{deleteScheduleId && (
				<DeleteScheduleDialog
					onOpenChange={(open) => {
						if (!open) {
							setDeleteScheduleId(null);
							setDeleteScheduleName("");
						}
					}}
					open={true}
					organizationId={activeOrganization.id}
					scheduleId={deleteScheduleId}
					scheduleName={deleteScheduleName}
				/>
			)}
		</div>
	);
}
