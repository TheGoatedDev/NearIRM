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
			type="button"
			onClick={onClick}
			className={cn(
				"relative p-2 text-left hover:bg-accent transition-colors min-h-[80px] border-b border-r",
				!isCurrentMonth && "bg-muted/20 text-muted-foreground",
				isToday && "ring-2 ring-primary ring-inset",
			)}
		>
			<div className="text-sm font-medium mb-1">{format(date, "d")}</div>
			{team && (
				<div
					className={cn(
						"rounded px-2 py-1 text-xs truncate",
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
