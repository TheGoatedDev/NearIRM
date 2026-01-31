"use client";

// Placeholder - will be implemented in Task 2

interface MonthlyCalendarProps {
	schedule: unknown;
	overrides: unknown[];
	currentMonth: Date;
	userTimezone: string;
	onDayClick: (date: Date) => void;
}

export function MonthlyCalendar({
	currentMonth,
}: MonthlyCalendarProps) {
	return (
		<div className="border rounded-lg p-8 text-center text-muted-foreground">
			Calendar for {currentMonth.toISOString()} - Implementation in progress
		</div>
	);
}
