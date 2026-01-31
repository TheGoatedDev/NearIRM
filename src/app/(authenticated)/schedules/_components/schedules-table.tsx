"use client";

interface Schedule {
	id: string;
	name: string;
}

interface SchedulesTableProps {
	data: Schedule[];
}

export function SchedulesTable({ data }: SchedulesTableProps) {
	return (
		<div className="rounded-lg border">
			<div className="p-4 text-center text-muted-foreground">
				Schedules table will be implemented in a future plan.
				<br />
				{data.length} schedule(s) exist.
			</div>
		</div>
	);
}
