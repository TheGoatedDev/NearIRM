"use client";

import { useState } from "react";
import { format, addDays, startOfDay, endOfDay } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc/react";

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
	scheduleId,
	organizationId,
	defaultDate,
	teams,
}: OverrideFormDialogProps) {
	const utils = api.useUtils();

	// Form state
	const [originalTeamId, setOriginalTeamId] = useState("");
	const [replacementTeamId, setReplacementTeamId] = useState("");
	const [startDate, setStartDate] = useState(
		format(startOfDay(defaultDate), "yyyy-MM-dd"),
	);
	const [startTime, setStartTime] = useState("00:00");
	const [endDate, setEndDate] = useState(
		format(endOfDay(addDays(defaultDate, 0)), "yyyy-MM-dd"),
	);
	const [endTime, setEndTime] = useState("23:59");
	const [reason, setReason] = useState("");

	// Validation state
	const [errors, setErrors] = useState<{
		originalTeamId?: string;
		replacementTeamId?: string;
		dateTime?: string;
	}>({});

	// Create override mutation
	const createOverrideMutation = api.schedules.createOverride.useMutation({
		onSuccess: () => {
			toast.success("Override created successfully");
			onOpenChange(false);
			resetForm();
			void utils.schedules.listOverrides.invalidate();
		},
		onError: (error) => {
			toast.error(error.message);
		},
	});

	const resetForm = () => {
		setOriginalTeamId("");
		setReplacementTeamId("");
		setStartDate(format(startOfDay(defaultDate), "yyyy-MM-dd"));
		setStartTime("00:00");
		setEndDate(format(endOfDay(addDays(defaultDate, 0)), "yyyy-MM-dd"));
		setEndTime("23:59");
		setReason("");
		setErrors({});
	};

	const validate = (): boolean => {
		const newErrors: typeof errors = {};

		if (!originalTeamId) {
			newErrors.originalTeamId = "Please select the original team";
		}

		if (!replacementTeamId) {
			newErrors.replacementTeamId = "Please select the replacement team";
		}

		if (originalTeamId && replacementTeamId && originalTeamId === replacementTeamId) {
			newErrors.replacementTeamId = "Replacement team must be different from original team";
		}

		const startDateTime = new Date(`${startDate}T${startTime}:00`);
		const endDateTime = new Date(`${endDate}T${endTime}:00`);

		if (endDateTime <= startDateTime) {
			newErrors.dateTime = "End time must be after start time";
		}

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		if (!validate()) return;

		const startDateTime = new Date(`${startDate}T${startTime}:00`);
		const endDateTime = new Date(`${endDate}T${endTime}:00`);

		createOverrideMutation.mutate({
			organizationId,
			scheduleId,
			originalTeamId,
			replacementTeamId,
			startTime: startDateTime,
			endTime: endDateTime,
			reason: reason || undefined,
		});
	};

	const handleOpenChange = (newOpen: boolean) => {
		if (!newOpen) {
			resetForm();
		}
		onOpenChange(newOpen);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Create Override</DialogTitle>
					<DialogDescription>
						Create a shift override to temporarily change who is on-call.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit} className="space-y-4">
					{/* Original Team */}
					<div className="space-y-2">
						<Label htmlFor="original-team">Original Team</Label>
						<Select
							value={originalTeamId}
							onValueChange={setOriginalTeamId}
						>
							<SelectTrigger id="original-team">
								<SelectValue placeholder="Select team being replaced" />
							</SelectTrigger>
							<SelectContent>
								{teams.map((team) => (
									<SelectItem key={team.id} value={team.id}>
										{team.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{errors.originalTeamId && (
							<p className="text-sm text-destructive">{errors.originalTeamId}</p>
						)}
					</div>

					{/* Replacement Team */}
					<div className="space-y-2">
						<Label htmlFor="replacement-team">Replacement Team</Label>
						<Select
							value={replacementTeamId}
							onValueChange={setReplacementTeamId}
						>
							<SelectTrigger id="replacement-team">
								<SelectValue placeholder="Select team taking over" />
							</SelectTrigger>
							<SelectContent>
								{teams.map((team) => (
									<SelectItem key={team.id} value={team.id}>
										{team.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{errors.replacementTeamId && (
							<p className="text-sm text-destructive">{errors.replacementTeamId}</p>
						)}
					</div>

					{/* Start Date/Time */}
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="start-date">Start Date</Label>
							<Input
								id="start-date"
								type="date"
								value={startDate}
								onChange={(e) => setStartDate(e.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="start-time">Start Time</Label>
							<Input
								id="start-time"
								type="time"
								value={startTime}
								onChange={(e) => setStartTime(e.target.value)}
							/>
						</div>
					</div>

					{/* End Date/Time */}
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="end-date">End Date</Label>
							<Input
								id="end-date"
								type="date"
								value={endDate}
								onChange={(e) => setEndDate(e.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="end-time">End Time</Label>
							<Input
								id="end-time"
								type="time"
								value={endTime}
								onChange={(e) => setEndTime(e.target.value)}
							/>
						</div>
					</div>
					{errors.dateTime && (
						<p className="text-sm text-destructive">{errors.dateTime}</p>
					)}

					{/* Reason */}
					<div className="space-y-2">
						<Label htmlFor="reason">Reason (optional)</Label>
						<Textarea
							id="reason"
							placeholder="e.g., Vacation coverage, sick leave"
							value={reason}
							onChange={(e) => setReason(e.target.value)}
							rows={2}
						/>
					</div>

					<DialogFooter>
						<Button
							type="button"
							variant="outline"
							onClick={() => handleOpenChange(false)}
						>
							Cancel
						</Button>
						<Button
							type="submit"
							disabled={createOverrideMutation.isPending}
						>
							{createOverrideMutation.isPending ? "Creating..." : "Create Override"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
