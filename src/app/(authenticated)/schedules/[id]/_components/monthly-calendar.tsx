"use client";

import {
	startOfMonth,
	endOfMonth,
	startOfWeek,
	endOfWeek,
	eachDayOfInterval,
	isSameMonth,
	isSameDay,
	differenceInDays,
	startOfDay,
	endOfDay,
} from "date-fns";
import { toZonedTime } from "date-fns-tz";
import { CalendarDayCell } from "./calendar-day-cell";

// System-assigned team colors per CONTEXT.md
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

interface MonthlyCalendarProps {
	schedule: ScheduleWithLayers;
	overrides: Override[];
	currentMonth: Date;
	userTimezone: string;
	onDayClick: (date: Date) => void;
}

export function MonthlyCalendar({
	schedule,
	overrides,
	currentMonth,
	userTimezone,
	onDayClick,
}: MonthlyCalendarProps) {
	// Calculate days to display
	const monthStart = startOfMonth(currentMonth);
	const monthEnd = endOfMonth(currentMonth);
	const calendarStart = startOfWeek(monthStart);
	const calendarEnd = endOfWeek(monthEnd);
	const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

	// Build team index map for consistent colors
	const layer = schedule.layers[0];
	const teamIndexMap = new Map<string, number>();
	if (layer) {
		layer.teams.forEach((team, index) => {
			teamIndexMap.set(team.teamId, index);
		});
	}

	const getTeamColor = (teamId: string): string => {
		const index = teamIndexMap.get(teamId) ?? 0;
		return TEAM_COLORS[index % TEAM_COLORS.length] ?? TEAM_COLORS[0]!;
	};

	// Get on-call team for a specific day
	const getOnCallForDay = (
		date: Date,
	): { team: { id: string; name: string; color: string } | null; isOverride: boolean } => {
		// Check for approved override first
		const override = overrides.find((o) => {
			if (o.status !== "approved") return false;
			const overrideStartDate = toZonedTime(o.startTime, userTimezone);
			const overrideEndDate = toZonedTime(o.endTime, userTimezone);
			const dayStart = startOfDay(date);
			const dayEnd = endOfDay(date);
			// Check if override period overlaps with this day
			return overrideStartDate <= dayEnd && overrideEndDate >= dayStart;
		});

		if (override) {
			return {
				team: {
					id: override.replacementTeamId,
					name: override.replacementTeamName,
					color: getTeamColor(override.replacementTeamId),
				},
				isOverride: true,
			};
		}

		// Calculate rotation (v1 single layer)
		if (!layer || layer.teams.length === 0) {
			return { team: null, isOverride: false };
		}

		// Use rotation start date from layer
		const rotationStart = new Date(layer.rotationStartDate);
		const daysSinceStart = differenceInDays(date, rotationStart);

		// Handle negative days (dates before rotation start)
		if (daysSinceStart < 0) {
			return { team: null, isOverride: false };
		}

		// Weekly rotation: each team takes 7 days
		const weeksElapsed = Math.floor(daysSinceStart / 7);
		const teamIndex =
			((weeksElapsed % layer.teams.length) + layer.teams.length) %
			layer.teams.length;
		const team = layer.teams[teamIndex];

		if (!team) {
			return { team: null, isOverride: false };
		}

		return {
			team: {
				id: team.teamId,
				name: team.teamName,
				color: getTeamColor(team.teamId),
			},
			isOverride: false,
		};
	};

	const today = new Date();

	return (
		<div className="border rounded-lg overflow-hidden">
			{/* Day headers */}
			<div className="grid grid-cols-7 bg-muted">
				{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
					<div
						key={day}
						className="p-2 text-center text-sm font-medium border-b border-r last:border-r-0"
					>
						{day}
					</div>
				))}
			</div>

			{/* Calendar grid */}
			<div className="grid grid-cols-7">
				{days.map((day) => {
					const { team, isOverride } = getOnCallForDay(day);
					return (
						<CalendarDayCell
							key={day.toISOString()}
							date={day}
							team={team}
							isOverride={isOverride}
							isToday={isSameDay(day, today)}
							isCurrentMonth={isSameMonth(day, currentMonth)}
							onClick={() => onDayClick(day)}
						/>
					);
				})}
			</div>
		</div>
	);
}
