"use client";

// Placeholder - will be implemented in Task 3

interface OverrideFormDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	scheduleId: string;
	organizationId: string;
	defaultDate: Date;
	teams: Array<{ id: string; name: string }>;
}

export function OverrideFormDialog({
	open,
	onOpenChange,
}: OverrideFormDialogProps) {
	if (!open) return null;

	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
			<div className="rounded-lg bg-background p-6 shadow-lg">
				<h3 className="font-semibold">Create Override</h3>
				<p className="mt-2 text-muted-foreground">
					Implementation in progress
				</p>
				<button
					type="button"
					onClick={() => onOpenChange(false)}
					className="mt-4"
				>
					Close
				</button>
			</div>
		</div>
	);
}
