"use client";

import { format } from "date-fns";
import { cn } from "@/lib/utils";

interface CalendarDayCellProps {
	date: Date;
	team: { id: string; name: string; color: string } | null;
	isOverride: boolean;
	isToday: boolean;
	isCurrentMonth: boolean;
	onClick: () => void;
}

export function CalendarDayCell({
	date,
	team,
	isOverride,
	isToday,
	isCurrentMonth,
	onClick,
}: CalendarDayCellProps) {
	return (
		<button
			className={cn(
				"relative min-h-[80px] border-r border-b p-2 text-left transition-colors hover:bg-accent",
				!isCurrentMonth && "bg-muted/20 text-muted-foreground",
				isToday && "ring-2 ring-primary ring-inset",
			)}
			data-testid="calendar-day"
			onClick={onClick}
			type="button"
		>
			<div className="mb-1 font-medium text-sm">{format(date, "d")}</div>
			{team && (
				<div
					className={cn(
						"truncate rounded px-2 py-1 text-xs",
						isOverride ? "border-2 border-dashed" : "border",
					)}
					style={{
						backgroundColor: `${team.color}20`,
						borderColor: team.color,
						color: team.color,
					}}
				>
					{team.name}
				</div>
			)}
		</button>
	);
}
