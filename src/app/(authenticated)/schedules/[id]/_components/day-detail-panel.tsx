"use client";

// Placeholder - will be implemented in Task 3

interface DayDetailPanelProps {
	date: Date;
	schedule: unknown;
	overrides: unknown[];
	userTimezone: string;
	onClose: () => void;
	onCreateOverride: () => void;
}

export function DayDetailPanel({
	date,
	onClose,
}: DayDetailPanelProps) {
	return (
		<div className="fixed inset-y-0 right-0 w-80 border-l bg-background p-4 shadow-lg">
			<div className="flex items-center justify-between">
				<h3 className="font-semibold">Day Detail</h3>
				<button type="button" onClick={onClose}>
					Close
				</button>
			</div>
			<p className="mt-4 text-muted-foreground">
				Details for {date.toISOString()} - Implementation in progress
			</p>
		</div>
	);
}
