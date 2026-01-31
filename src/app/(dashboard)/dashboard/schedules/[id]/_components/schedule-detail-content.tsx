"use client";

import { ChevronLeft, ChevronRight, Settings } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import {
	addMonths,
	subMonths,
	format,
} from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { usePageHeader } from "../../../../_components/page-header-context";
import { MonthlyCalendar } from "./monthly-calendar";
import { DayDetailPanel } from "./day-detail-panel";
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
					<h2 className="text-xl font-semibold">No organization selected</h2>
					<p className="text-muted-foreground mt-2">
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
					<h2 className="text-xl font-semibold">Schedule not found</h2>
					<p className="text-muted-foreground mt-2 mb-4">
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
		schedule.layers[0]?.teams.map((t) => ({
			id: t.teamId,
			name: t.teamName,
		})) ?? [];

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
							<p className="text-muted-foreground text-sm mt-1">
								{schedule.description}
							</p>
						)}
					</div>
				</div>
				<Button variant="outline" size="sm">
					<Settings className="mr-2 size-4" />
					Edit Settings
				</Button>
			</div>

			{/* Calendar section */}
			<div className="space-y-4">
				{/* Month navigation */}
				<div className="flex items-center justify-between">
					<Button variant="outline" size="sm" onClick={handlePreviousMonth}>
						<ChevronLeft className="size-4" />
					</Button>
					<h2 className="text-lg font-semibold">
						{format(currentMonth, "MMMM yyyy")}
					</h2>
					<Button variant="outline" size="sm" onClick={handleNextMonth}>
						<ChevronRight className="size-4" />
					</Button>
				</div>

				{/* Monthly calendar */}
				<MonthlyCalendar
					schedule={schedule}
					overrides={overrides ?? []}
					currentMonth={currentMonth}
					userTimezone={schedule.timezone}
					onDayClick={handleDayClick}
				/>
			</div>

			{/* Day detail panel */}
			{selectedDay && (
				<DayDetailPanel
					date={selectedDay}
					schedule={schedule}
					overrides={overrides ?? []}
					userTimezone={schedule.timezone}
					onClose={handleClosePanel}
					onCreateOverride={handleCreateOverride}
				/>
			)}

			{/* Override creation dialog */}
			<OverrideFormDialog
				open={overrideDialogOpen}
				onOpenChange={setOverrideDialogOpen}
				scheduleId={scheduleId}
				organizationId={activeOrganization.id}
				defaultDate={selectedDay ?? new Date()}
				teams={teams}
			/>
		</div>
	);
}
