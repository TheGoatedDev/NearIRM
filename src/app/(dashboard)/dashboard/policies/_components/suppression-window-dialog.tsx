"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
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
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/trpc/react";

interface SuppressionWindowDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
}

// Validation schemas
const nameSchema = z
	.string()
	.min(3, "Name must be at least 3 characters")
	.max(100, "Name must be at most 100 characters");

export function SuppressionWindowDialog({
	open,
	onOpenChange,
	organizationId,
}: SuppressionWindowDialogProps) {
	const [name, setName] = useState("");
	const [nameError, setNameError] = useState("");
	const [reason, setReason] = useState("");
	const [startTime, setStartTime] = useState("");
	const [startTimeError, setStartTimeError] = useState("");
	const [endTime, setEndTime] = useState("");
	const [endTimeError, setEndTimeError] = useState("");

	const utils = api.useUtils();

	const createWindow = api.policies.createSuppressionWindow.useMutation({
		onSuccess: () => {
			// Reset form
			setName("");
			setReason("");
			setStartTime("");
			setEndTime("");
			setNameError("");
			setStartTimeError("");
			setEndTimeError("");
			onOpenChange(false);
			toast.success("Suppression window created");
		},
		onError: (err) => {
			toast.error(err.message || "Failed to create suppression window");
		},
		onSettled: () => {
			void utils.policies.listSuppressionWindows.invalidate();
		},
	});

	const validateName = (value: string) => {
		const result = nameSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			setNameError(firstError?.message ?? "Invalid name");
			return false;
		}
		setNameError("");
		return true;
	};

	const validateStartTime = (value: string) => {
		if (!value) {
			setStartTimeError("Start time is required");
			return false;
		}
		const startDate = new Date(value);
		const now = new Date();
		// Allow start time within last 5 minutes for immediate windows
		const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
		if (startDate < fiveMinutesAgo) {
			setStartTimeError("Start time must be in the future");
			return false;
		}
		setStartTimeError("");
		return true;
	};

	const validateEndTime = (value: string, startValue: string) => {
		if (!value) {
			setEndTimeError("End time is required");
			return false;
		}
		if (!startValue) {
			setEndTimeError("Set start time first");
			return false;
		}
		const endDate = new Date(value);
		const startDate = new Date(startValue);
		if (endDate <= startDate) {
			setEndTimeError("End time must be after start time");
			return false;
		}
		setEndTimeError("");
		return true;
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Validate all fields
		const isNameValid = validateName(name);
		const isStartTimeValid = validateStartTime(startTime);
		const isEndTimeValid = validateEndTime(endTime, startTime);

		if (!isNameValid || !isStartTimeValid || !isEndTimeValid) {
			return;
		}

		// Submit mutation
		createWindow.mutate({
			organizationId,
			name: name.trim(),
			reason: reason.trim() || undefined,
			startTime: new Date(startTime),
			endTime: new Date(endTime),
		});
	};

	const handleDialogOpenChange = (newOpen: boolean) => {
		if (!newOpen && !createWindow.isPending) {
			// Reset form when closing
			setName("");
			setReason("");
			setStartTime("");
			setEndTime("");
			setNameError("");
			setStartTimeError("");
			setEndTimeError("");
		}
		onOpenChange(newOpen);
	};

	// Get default start time (now) and end time (+1 hour) for the inputs
	const getDefaultStartTime = () => {
		const now = new Date();
		now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
		return now.toISOString().slice(0, 16);
	};

	const _getDefaultEndTime = () => {
		const later = new Date();
		later.setHours(later.getHours() + 1);
		later.setMinutes(later.getMinutes() - later.getTimezoneOffset());
		return later.toISOString().slice(0, 16);
	};

	const isFormValid =
		name.trim().length >= 3 &&
		startTime &&
		endTime &&
		!nameError &&
		!startTimeError &&
		!endTimeError;

	return (
		<Dialog onOpenChange={handleDialogOpenChange} open={open}>
			<DialogContent className="sm:max-w-[500px]">
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle>Create Suppression Window</DialogTitle>
						<DialogDescription>
							Create a window to mute all alerts during maintenance or planned
							downtime.
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-4 py-4">
						{/* Name field */}
						<div className="grid gap-2">
							<Label htmlFor="window-name">
								Name <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={createWindow.isPending}
								id="window-name"
								onBlur={() => name && validateName(name)}
								onChange={(e) => setName(e.target.value)}
								placeholder="Planned Maintenance - Feb 5"
								value={name}
							/>
							{nameError && (
								<p className="text-destructive text-sm">{nameError}</p>
							)}
						</div>

						{/* Start Time field */}
						<div className="grid gap-2">
							<Label htmlFor="window-start-time">
								Start Time <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={createWindow.isPending}
								id="window-start-time"
								min={getDefaultStartTime()}
								onBlur={() => startTime && validateStartTime(startTime)}
								onChange={(e) => {
									setStartTime(e.target.value);
									// Re-validate end time if it's set
									if (endTime) {
										validateEndTime(endTime, e.target.value);
									}
								}}
								type="datetime-local"
								value={startTime}
							/>
							{startTimeError && (
								<p className="text-destructive text-sm">{startTimeError}</p>
							)}
						</div>

						{/* End Time field */}
						<div className="grid gap-2">
							<Label htmlFor="window-end-time">
								End Time <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={createWindow.isPending}
								id="window-end-time"
								min={startTime || getDefaultStartTime()}
								onBlur={() => endTime && validateEndTime(endTime, startTime)}
								onChange={(e) => setEndTime(e.target.value)}
								type="datetime-local"
								value={endTime}
							/>
							{endTimeError && (
								<p className="text-destructive text-sm">{endTimeError}</p>
							)}
						</div>

						{/* Reason field */}
						<div className="grid gap-2">
							<Label htmlFor="window-reason">Reason (optional)</Label>
							<Textarea
								disabled={createWindow.isPending}
								id="window-reason"
								onChange={(e) => setReason(e.target.value)}
								placeholder="Database migration and server upgrades"
								value={reason}
							/>
						</div>
					</div>

					<DialogFooter>
						<Button
							disabled={createWindow.isPending}
							onClick={() => handleDialogOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button
							disabled={!isFormValid || createWindow.isPending}
							type="submit"
						>
							{createWindow.isPending ? "Creating..." : "Create"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
