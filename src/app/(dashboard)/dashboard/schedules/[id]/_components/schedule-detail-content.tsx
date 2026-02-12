"use client";

import { addMonths, format, subMonths } from "date-fns";
import { ChevronLeft, ChevronRight, Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { usePageHeader } from "../../../../_components/page-header-context";
import { EditScheduleDialog } from "../../_components/edit-schedule-dialog";
import { DayDetailPanel } from "./day-detail-panel";
import { MonthlyCalendar } from "./monthly-calendar";
import { OverrideFormDialog } from "./override-form-dialog";

interface ScheduleDetailContentProps {
	scheduleId: string;
}

export function ScheduleDetailContent({
	scheduleId,
}: ScheduleDetailContentProps) {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const { setHeader } = usePageHeader();

	// State management
	const [currentMonth, setCurrentMonth] = useState(new Date());
	const [selectedDay, setSelectedDay] = useState<Date | null>(null);
	const [overrideDialogOpen, setOverrideDialogOpen] = useState(false);
	const [editDialogOpen, setEditDialogOpen] = useState(false);

	// Fetch schedule data
	const { data: schedule, isPending: isSchedulePending } =
		api.schedules.get.useQuery(
			{
				organizationId: activeOrganization?.id ?? "",
				scheduleId,
			},
			{ enabled: Boolean(activeOrganization?.id) },
		);

	// Fetch overrides for calendar display
	const { data: overrides, isPending: isOverridesPending } =
		api.schedules.listOverrides.useQuery(
			{
				organizationId: activeOrganization?.id ?? "",
				scheduleId,
				status: "approved",
			},
			{ enabled: Boolean(activeOrganization?.id) },
		);

	const isPending = isSchedulePending || isOverridesPending;

	// Update page header when schedule data loads
	useEffect(() => {
		if (schedule) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Schedules", href: "/dashboard/schedules" },
					{ label: schedule.name },
				],
				title: schedule.name,
			});
		} else if (isPending) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Schedules", href: "/dashboard/schedules" },
				],
				title: "Loading...",
			});
		}
	}, [schedule, isPending, setHeader]);

	// Month navigation handlers
	const handlePreviousMonth = () => {
		setCurrentMonth((prev) => subMonths(prev, 1));
	};

	const handleNextMonth = () => {
		setCurrentMonth((prev) => addMonths(prev, 1));
	};

	const handleDayClick = (date: Date) => {
		setSelectedDay(date);
	};

	const handleClosePanel = () => {
		setSelectedDay(null);
	};

	const handleCreateOverride = () => {
		setOverrideDialogOpen(true);
	};

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Please select an organization from the sidebar.
					</p>
				</div>
			</div>
		);
	}

	if (isPending) {
		return (
			<div className="flex flex-col gap-6">
				<Skeleton className="h-20 w-full" />
				<Skeleton className="h-[500px] w-full" />
			</div>
		);
	}

	if (!schedule) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">Schedule not found</h2>
					<p className="mt-2 mb-4 text-muted-foreground">
						The schedule you are looking for does not exist.
					</p>
					<Button asChild>
						<Link href="/dashboard/schedules">Back to Schedules</Link>
					</Button>
				</div>
			</div>
		);
	}

	// Get teams from the first layer for override form
	const teams =
		schedule.layers[0]?.teams.map(
			(t: { teamId: string; teamName: string }) => ({
				id: t.teamId,
				name: t.teamName,
			}),
		) ?? [];

	return (
		<div className="flex flex-col gap-6">
			{/* Header section */}
			<div className="flex items-center justify-between">
				<div className="flex items-center gap-4">
					<div>
						<div className="flex items-center gap-2">
							<p className="text-muted-foreground text-sm">
								Timezone: {schedule.timezone}
							</p>
							<Badge variant={schedule.isActive ? "default" : "secondary"}>
								{schedule.isActive ? "Active" : "Inactive"}
							</Badge>
						</div>
						{schedule.description && (
							<p className="mt-1 text-muted-foreground text-sm">
								{schedule.description}
							</p>
						)}
					</div>
				</div>
				<Button
					onClick={() => setEditDialogOpen(true)}
					size="sm"
					variant="outline"
				>
					<Settings className="mr-2 size-4" />
					Edit Settings
				</Button>
			</div>

			{/* Calendar section */}
			<div className="space-y-4">
				{/* Month navigation */}
				<div className="flex items-center justify-between">
					<Button onClick={handlePreviousMonth} size="sm" variant="outline">
						<ChevronLeft className="size-4" />
					</Button>
					<h2 className="font-semibold text-lg">
						{format(currentMonth, "MMMM yyyy")}
					</h2>
					<Button onClick={handleNextMonth} size="sm" variant="outline">
						<ChevronRight className="size-4" />
					</Button>
				</div>

				{/* Monthly calendar */}
				<MonthlyCalendar
					currentMonth={currentMonth}
					onDayClick={handleDayClick}
					overrides={overrides ?? []}
					schedule={schedule}
					userTimezone={schedule.timezone}
				/>
			</div>

			{/* Day detail panel */}
			{selectedDay && (
				<DayDetailPanel
					date={selectedDay}
					onClose={handleClosePanel}
					onCreateOverride={handleCreateOverride}
					overrides={overrides ?? []}
					schedule={schedule}
					userTimezone={schedule.timezone}
				/>
			)}

			{/* Override creation dialog */}
			<OverrideFormDialog
				defaultDate={selectedDay ?? new Date()}
				onOpenChange={setOverrideDialogOpen}
				open={overrideDialogOpen}
				organizationId={activeOrganization.id}
				scheduleId={scheduleId}
				teams={teams}
			/>

			{/* Edit schedule dialog */}
			<EditScheduleDialog
				layer={
					schedule.layers[0]
						? {
								handoffTime: schedule.layers[0].handoffTime,
								rotationStartDate: schedule.layers[0].rotationStartDate,
								teams: schedule.layers[0].teams,
							}
						: null
				}
				onOpenChange={setEditDialogOpen}
				open={editDialogOpen}
				organizationId={activeOrganization.id}
				schedule={{
					id: scheduleId,
					name: schedule.name,
					description: schedule.description,
					timezone: schedule.timezone,
				}}
			/>
		</div>
	);
}
