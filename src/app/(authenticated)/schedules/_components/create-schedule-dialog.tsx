"use client";

import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";

interface CreateScheduleDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
}

export function CreateScheduleDialog({
	open,
	onOpenChange,
}: CreateScheduleDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Create Schedule</DialogTitle>
					<DialogDescription>
						Schedule creation form will be implemented in a future plan.
					</DialogDescription>
				</DialogHeader>
			</DialogContent>
		</Dialog>
	);
}
