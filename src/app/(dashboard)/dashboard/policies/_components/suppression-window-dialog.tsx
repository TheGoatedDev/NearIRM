"use client";

import { useReducer } from "react";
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

interface FormState {
	name: string;
	nameError: string;
	reason: string;
	startTime: string;
	startTimeError: string;
	endTime: string;
	endTimeError: string;
}

type FormAction =
	| { type: "SET_NAME"; value: string }
	| { type: "SET_REASON"; value: string }
	| { type: "SET_START_TIME"; value: string }
	| { type: "SET_END_TIME"; value: string }
	| {
			type: "SET_ERROR";
			field: "nameError" | "startTimeError" | "endTimeError";
			value: string;
	  }
	| { type: "RESET" };

const initialFormState: FormState = {
	name: "",
	nameError: "",
	reason: "",
	startTime: "",
	startTimeError: "",
	endTime: "",
	endTimeError: "",
};

function formReducer(state: FormState, action: FormAction): FormState {
	switch (action.type) {
		case "SET_NAME":
			return { ...state, name: action.value };
		case "SET_REASON":
			return { ...state, reason: action.value };
		case "SET_START_TIME":
			return { ...state, startTime: action.value };
		case "SET_END_TIME":
			return { ...state, endTime: action.value };
		case "SET_ERROR":
			return { ...state, [action.field]: action.value };
		case "RESET":
			return initialFormState;
	}
}

export function SuppressionWindowDialog({
	open,
	onOpenChange,
	organizationId,
}: SuppressionWindowDialogProps) {
	const [form, dispatch] = useReducer(formReducer, initialFormState);

	const utils = api.useUtils();

	const createWindow = api.policies.createSuppressionWindow.useMutation({
		onSuccess: () => {
			dispatch({ type: "RESET" });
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
			dispatch({
				type: "SET_ERROR",
				field: "nameError",
				value: firstError?.message ?? "Invalid name",
			});
			return false;
		}
		dispatch({ type: "SET_ERROR", field: "nameError", value: "" });
		return true;
	};

	const validateStartTime = (value: string) => {
		if (!value) {
			dispatch({
				type: "SET_ERROR",
				field: "startTimeError",
				value: "Start time is required",
			});
			return false;
		}
		const startDate = new Date(value);
		const now = new Date();
		// Allow start time within last 5 minutes for immediate windows
		const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
		if (startDate < fiveMinutesAgo) {
			dispatch({
				type: "SET_ERROR",
				field: "startTimeError",
				value: "Start time must be in the future",
			});
			return false;
		}
		dispatch({ type: "SET_ERROR", field: "startTimeError", value: "" });
		return true;
	};

	const validateEndTime = (value: string, startValue: string) => {
		if (!value) {
			dispatch({
				type: "SET_ERROR",
				field: "endTimeError",
				value: "End time is required",
			});
			return false;
		}
		if (!startValue) {
			dispatch({
				type: "SET_ERROR",
				field: "endTimeError",
				value: "Set start time first",
			});
			return false;
		}
		const endDate = new Date(value);
		const startDate = new Date(startValue);
		if (endDate <= startDate) {
			dispatch({
				type: "SET_ERROR",
				field: "endTimeError",
				value: "End time must be after start time",
			});
			return false;
		}
		dispatch({ type: "SET_ERROR", field: "endTimeError", value: "" });
		return true;
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Validate all fields
		const isNameValid = validateName(form.name);
		const isStartTimeValid = validateStartTime(form.startTime);
		const isEndTimeValid = validateEndTime(form.endTime, form.startTime);

		if (!isNameValid || !isStartTimeValid || !isEndTimeValid) {
			return;
		}

		// Submit mutation
		createWindow.mutate({
			organizationId,
			name: form.name.trim(),
			reason: form.reason.trim() || undefined,
			startTime: new Date(form.startTime),
			endTime: new Date(form.endTime),
		});
	};

	const handleDialogOpenChange = (newOpen: boolean) => {
		if (!newOpen && !createWindow.isPending) {
			dispatch({ type: "RESET" });
		}
		onOpenChange(newOpen);
	};

	// Get default start time (now) for the inputs
	const getDefaultStartTime = () => {
		const now = new Date();
		now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
		return now.toISOString().slice(0, 16);
	};

	const isFormValid =
		form.name.trim().length >= 3 &&
		form.startTime &&
		form.endTime &&
		!form.nameError &&
		!form.startTimeError &&
		!form.endTimeError;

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
								onBlur={() => form.name && validateName(form.name)}
								onChange={(e) =>
									dispatch({ type: "SET_NAME", value: e.target.value })
								}
								placeholder="Planned Maintenance - Feb 5"
								value={form.name}
							/>
							{form.nameError && (
								<p className="text-destructive text-sm">{form.nameError}</p>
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
								onBlur={() =>
									form.startTime && validateStartTime(form.startTime)
								}
								onChange={(e) => {
									dispatch({ type: "SET_START_TIME", value: e.target.value });
									// Re-validate end time if it's set
									if (form.endTime) {
										validateEndTime(form.endTime, e.target.value);
									}
								}}
								type="datetime-local"
								value={form.startTime}
							/>
							{form.startTimeError && (
								<p className="text-destructive text-sm">
									{form.startTimeError}
								</p>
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
								min={form.startTime || getDefaultStartTime()}
								onBlur={() =>
									form.endTime && validateEndTime(form.endTime, form.startTime)
								}
								onChange={(e) =>
									dispatch({ type: "SET_END_TIME", value: e.target.value })
								}
								type="datetime-local"
								value={form.endTime}
							/>
							{form.endTimeError && (
								<p className="text-destructive text-sm">{form.endTimeError}</p>
							)}
						</div>

						{/* Reason field */}
						<div className="grid gap-2">
							<Label htmlFor="window-reason">Reason (optional)</Label>
							<Textarea
								disabled={createWindow.isPending}
								id="window-reason"
								onChange={(e) =>
									dispatch({ type: "SET_REASON", value: e.target.value })
								}
								placeholder="Database migration and server upgrades"
								value={form.reason}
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
