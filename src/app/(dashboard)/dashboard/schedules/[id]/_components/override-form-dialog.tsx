"use client";

import { addDays, endOfDay, format, startOfDay } from "date-fns";
import { useState } from "react";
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
		() => format(startOfDay(defaultDate), "yyyy-MM-dd"),
	);
	const [startTime, setStartTime] = useState("00:00");
	const [endDate, setEndDate] = useState(
		() => format(endOfDay(addDays(defaultDate, 0)), "yyyy-MM-dd"),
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

		if (
			originalTeamId &&
			replacementTeamId &&
			originalTeamId === replacementTeamId
		) {
			newErrors.replacementTeamId =
				"Replacement team must be different from original team";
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
		<Dialog onOpenChange={handleOpenChange} open={open}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Create Override</DialogTitle>
					<DialogDescription>
						Create a shift override to temporarily change who is on-call.
					</DialogDescription>
				</DialogHeader>

				<form className="space-y-4" onSubmit={handleSubmit}>
					{/* Original Team */}
					<div className="space-y-2">
						<Label htmlFor="original-team">Original Team</Label>
						<Select onValueChange={setOriginalTeamId} value={originalTeamId}>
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
							<p className="text-destructive text-sm">
								{errors.originalTeamId}
							</p>
						)}
					</div>

					{/* Replacement Team */}
					<div className="space-y-2">
						<Label htmlFor="replacement-team">Replacement Team</Label>
						<Select
							onValueChange={setReplacementTeamId}
							value={replacementTeamId}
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
							<p className="text-destructive text-sm">
								{errors.replacementTeamId}
							</p>
						)}
					</div>

					{/* Start Date/Time */}
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="start-date">Start Date</Label>
							<Input
								id="start-date"
								onChange={(e) => setStartDate(e.target.value)}
								type="date"
								value={startDate}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="start-time">Start Time</Label>
							<Input
								id="start-time"
								onChange={(e) => setStartTime(e.target.value)}
								type="time"
								value={startTime}
							/>
						</div>
					</div>

					{/* End Date/Time */}
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="end-date">End Date</Label>
							<Input
								id="end-date"
								onChange={(e) => setEndDate(e.target.value)}
								type="date"
								value={endDate}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="end-time">End Time</Label>
							<Input
								id="end-time"
								onChange={(e) => setEndTime(e.target.value)}
								type="time"
								value={endTime}
							/>
						</div>
					</div>
					{errors.dateTime && (
						<p className="text-destructive text-sm">{errors.dateTime}</p>
					)}

					{/* Reason */}
					<div className="space-y-2">
						<Label htmlFor="reason">Reason (optional)</Label>
						<Textarea
							id="reason"
							onChange={(e) => setReason(e.target.value)}
							placeholder="e.g., Vacation coverage, sick leave"
							rows={2}
							value={reason}
						/>
					</div>

					<DialogFooter>
						<Button
							onClick={() => handleOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button disabled={createOverrideMutation.isPending} type="submit">
							{createOverrideMutation.isPending
								? "Creating..."
								: "Create Override"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
