"use client";

import { differenceInDays, endOfDay, format, startOfDay } from "date-fns";
import { toZonedTime } from "date-fns-tz";
import { AlertTriangle, CalendarDays, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";

// System-assigned team colors (matching monthly-calendar.tsx)
const TEAM_COLORS = [
	"#3B82F6", // blue
	"#10B981", // green
	"#F59E0B", // amber
	"#EF4444", // red
	"#8B5CF6", // violet
	"#EC4899", // pink
	"#06B6D4", // cyan
	"#F97316", // orange
];

// Type for schedule with layers
interface ScheduleWithLayers {
	id: string;
	name: string;
	timezone: string;
	layers: Array<{
		id: string;
		name: string;
		rotationType: "weekly";
		rotationStartDate: Date;
		rotationLengthSeconds: number;
		handoffTime: string;
		teams: Array<{
			teamId: string;
			teamName: string;
			orderIndex: number;
		}>;
	}>;
}

// Type for override
interface Override {
	id: string;
	scheduleId: string;
	originalTeamId: string;
	replacementTeamId: string;
	startTime: Date;
	endTime: Date;
	reason: string | null;
	status: string;
	originalTeamName: string;
	replacementTeamName: string;
}

interface DayDetailPanelProps {
	date: Date;
	schedule: ScheduleWithLayers;
	overrides: Override[];
	userTimezone: string;
	onClose: () => void;
	onCreateOverride: () => void;
}

export function DayDetailPanel({
	date,
	schedule,
	overrides,
	userTimezone,
	onClose,
	onCreateOverride,
}: DayDetailPanelProps) {
	const layer = schedule.layers[0];

	// Build team index map for consistent colors
	const teamIndexMap = new Map<string, number>();
	if (layer) {
		layer.teams.forEach((team, index) => {
			teamIndexMap.set(team.teamId, index);
		});
	}

	const getTeamColor = (teamId: string): string => {
		const index = teamIndexMap.get(teamId) ?? 0;
		return TEAM_COLORS[index % TEAM_COLORS.length] ?? "#3B82F6";
	};

	// Find override for this day
	const activeOverride = overrides.find((o) => {
		if (o.status !== "approved") return false;
		const overrideStartDate = toZonedTime(o.startTime, userTimezone);
		const overrideEndDate = toZonedTime(o.endTime, userTimezone);
		const dayStart = startOfDay(date);
		const dayEnd = endOfDay(date);
		return overrideStartDate <= dayEnd && overrideEndDate >= dayStart;
	});

	// Calculate scheduled team for this day
	const getScheduledTeam = () => {
		if (!layer || layer.teams.length === 0) return null;

		const rotationStart = new Date(layer.rotationStartDate);
		const daysSinceStart = differenceInDays(date, rotationStart);

		if (daysSinceStart < 0) return null;

		const weeksElapsed = Math.floor(daysSinceStart / 7);
		const teamIndex =
			((weeksElapsed % layer.teams.length) + layer.teams.length) %
			layer.teams.length;
		return layer.teams[teamIndex] ?? null;
	};

	const scheduledTeam = getScheduledTeam();
	const effectiveTeam = activeOverride
		? {
				teamId: activeOverride.replacementTeamId,
				teamName: activeOverride.replacementTeamName,
			}
		: scheduledTeam;

	return (
		<Sheet onOpenChange={(open) => !open && onClose()} open={true}>
			<SheetContent className="sm:max-w-md">
				<SheetHeader>
					<SheetTitle>{format(date, "EEEE, MMMM d, yyyy")}</SheetTitle>
					<SheetDescription>
						On-call schedule details for this day
					</SheetDescription>
				</SheetHeader>

				<div className="mt-6 space-y-6">
					{/* On-call team section */}
					<div className="space-y-3">
						<div className="flex items-center gap-2 font-medium text-sm">
							<Users className="size-4" />
							<span>On-Call Team</span>
						</div>

						{effectiveTeam ? (
							<div className="flex items-center gap-3">
								<div
									className="rounded px-3 py-2 font-medium text-sm"
									style={{
										backgroundColor: `${getTeamColor(effectiveTeam.teamId)}20`,
										borderColor: getTeamColor(effectiveTeam.teamId),
										color: getTeamColor(effectiveTeam.teamId),
										border: activeOverride ? "2px dashed" : "1px solid",
									}}
								>
									{effectiveTeam.teamName}
								</div>
								{activeOverride && (
									<Badge className="text-xs" variant="outline">
										Override
									</Badge>
								)}
							</div>
						) : (
							<p className="text-muted-foreground text-sm">
								No team scheduled for this day
							</p>
						)}
					</div>

					<Separator />

					{/* Override info (if exists) */}
					{activeOverride && (
						<>
							<div className="space-y-3">
								<div className="flex items-center gap-2 font-medium text-sm">
									<AlertTriangle className="size-4" />
									<span>Override Details</span>
								</div>

								<div className="space-y-2 rounded-lg border p-3">
									<div className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">Original Team</span>
										<span>{activeOverride.originalTeamName}</span>
									</div>
									<div className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">
											Replacement Team
										</span>
										<span>{activeOverride.replacementTeamName}</span>
									</div>
									<div className="flex items-center justify-between text-sm">
										<span className="text-muted-foreground">Period</span>
										<span>
											{format(
												toZonedTime(activeOverride.startTime, userTimezone),
												"MMM d",
											)}{" "}
											-{" "}
											{format(
												toZonedTime(activeOverride.endTime, userTimezone),
												"MMM d",
											)}
										</span>
									</div>
									{activeOverride.reason && (
										<div className="pt-2 text-sm">
											<span className="text-muted-foreground">Reason: </span>
											<span>{activeOverride.reason}</span>
										</div>
									)}
								</div>
							</div>

							<Separator />
						</>
					)}

					{/* Schedule info */}
					<div className="space-y-3">
						<div className="flex items-center gap-2 font-medium text-sm">
							<CalendarDays className="size-4" />
							<span>Schedule</span>
						</div>

						<div className="space-y-2 rounded-lg border p-3">
							<div className="flex items-center justify-between text-sm">
								<span className="text-muted-foreground">Name</span>
								<span>{schedule.name}</span>
							</div>
							<div className="flex items-center justify-between text-sm">
								<span className="text-muted-foreground">Timezone</span>
								<span>{schedule.timezone}</span>
							</div>
							{layer && (
								<div className="flex items-center justify-between text-sm">
									<span className="text-muted-foreground">Handoff Time</span>
									<span>{layer.handoffTime}</span>
								</div>
							)}
						</div>
					</div>
				</div>

				<SheetFooter className="mt-6">
					<Button
						className="w-full"
						onClick={onCreateOverride}
						variant={activeOverride ? "outline" : "default"}
					>
						{activeOverride ? "Edit Override" : "Create Override"}
					</Button>
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}
