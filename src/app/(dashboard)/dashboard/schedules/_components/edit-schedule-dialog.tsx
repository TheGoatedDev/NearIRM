"use client";

import { useMemo, useReducer } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import {
	handoffTimeSchema,
	teamIdsSchema,
	timezoneSchema,
} from "@/lib/schemas/schedules";
import { api } from "@/trpc/react";

interface EditScheduleDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
	schedule: {
		id: string;
		name: string;
		description: string | null;
		timezone: string;
	};
	layer: {
		handoffTime: string;
		rotationStartDate: Date;
		teams: Array<{ teamId: string; teamName: string; orderIndex: number }>;
	} | null;
}

// Common timezones shown at the top of the list
const commonTimezones = [
	"America/New_York",
	"America/Chicago",
	"America/Denver",
	"America/Los_Angeles",
	"America/Phoenix",
	"Europe/London",
	"Europe/Paris",
	"Asia/Tokyo",
	"Australia/Sydney",
	"UTC",
];

// Get all timezones
function getAllTimezones(): string[] {
	try {
		return Intl.supportedValuesOf("timeZone");
	} catch {
		return commonTimezones;
	}
}

// Validation schemas
const nameSchema = z
	.string()
	.min(3, "Name must be at least 3 characters")
	.max(100, "Name must be at most 100 characters");

interface FormState {
	name: string;
	nameError: string;
	description: string;
	timezone: string;
	timezoneError: string;
	handoffTime: string;
	handoffTimeError: string;
	rotationStartDate: string;
	selectedTeamIds: string[];
	teamIdsError: string;
}

type FormAction =
	| { type: "SET_NAME"; value: string }
	| { type: "SET_DESCRIPTION"; value: string }
	| { type: "SET_TIMEZONE"; value: string }
	| { type: "SET_HANDOFF_TIME"; value: string }
	| { type: "SET_ROTATION_START_DATE"; value: string }
	| { type: "SET_TEAM_IDS"; value: string[] }
	| {
			type: "SET_ERROR";
			field:
				| "nameError"
				| "timezoneError"
				| "handoffTimeError"
				| "teamIdsError";
			value: string;
	  }
	| {
			type: "POPULATE";
			schedule: EditScheduleDialogProps["schedule"];
			layer: EditScheduleDialogProps["layer"];
	  };

function formReducer(state: FormState, action: FormAction): FormState {
	switch (action.type) {
		case "SET_NAME":
			return { ...state, name: action.value };
		case "SET_DESCRIPTION":
			return { ...state, description: action.value };
		case "SET_TIMEZONE":
			return { ...state, timezone: action.value };
		case "SET_HANDOFF_TIME":
			return { ...state, handoffTime: action.value };
		case "SET_ROTATION_START_DATE":
			return { ...state, rotationStartDate: action.value };
		case "SET_TEAM_IDS":
			return { ...state, selectedTeamIds: action.value };
		case "SET_ERROR":
			return { ...state, [action.field]: action.value };
		case "POPULATE":
			return {
				name: action.schedule.name,
				nameError: "",
				description: action.schedule.description ?? "",
				timezone: action.schedule.timezone,
				timezoneError: "",
				handoffTime: action.layer?.handoffTime ?? "09:00:00",
				handoffTimeError: "",
				rotationStartDate: action.layer?.rotationStartDate
					? (new Date(action.layer.rotationStartDate)
							.toISOString()
							.split("T")[0] ?? "")
					: (new Date().toISOString().split("T")[0] ?? ""),
				selectedTeamIds:
					action.layer?.teams
						.sort((a, b) => a.orderIndex - b.orderIndex)
						.map((t) => t.teamId) ?? [],
				teamIdsError: "",
			};
	}
}

const initialFormState: FormState = {
	name: "",
	nameError: "",
	description: "",
	timezone: "",
	timezoneError: "",
	handoffTime: "09:00:00",
	handoffTimeError: "",
	rotationStartDate: "",
	selectedTeamIds: [],
	teamIdsError: "",
};

export function EditScheduleDialog({
	open,
	onOpenChange,
	organizationId,
	schedule,
	layer,
}: EditScheduleDialogProps) {
	const [form, dispatch] = useReducer(formReducer, initialFormState);

	const utils = api.useUtils();

	// Fetch teams for selection
	const { data: teams } = api.teams.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	// All timezones with common ones at the top
	const allTimezones = useMemo(() => {
		const all = getAllTimezones();
		const common = new Set(commonTimezones);
		const otherTimezones = all.filter((tz) => !common.has(tz));
		return [...commonTimezones, ...otherTimezones];
	}, []);

	// Pre-populate form when dialog opens
	const handleOpenChange = (newOpen: boolean) => {
		if (newOpen) {
			dispatch({ type: "POPULATE", schedule, layer });
		} else if (!updateSchedule.isPending && !updateRotation.isPending) {
			onOpenChange(false);
		}
	};

	const updateSchedule = api.schedules.update.useMutation({
		onError: (err) => {
			toast.error(err.message || "Failed to update schedule");
		},
	});

	const updateRotation = api.schedules.updateRotation.useMutation({
		onError: (err) => {
			toast.error(err.message || "Failed to update rotation");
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

	const validateTimezone = (value: string) => {
		const result = timezoneSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			dispatch({
				type: "SET_ERROR",
				field: "timezoneError",
				value: firstError?.message ?? "Invalid timezone",
			});
			return false;
		}
		dispatch({ type: "SET_ERROR", field: "timezoneError", value: "" });
		return true;
	};

	const validateHandoffTime = (value: string) => {
		const result = handoffTimeSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			dispatch({
				type: "SET_ERROR",
				field: "handoffTimeError",
				value: firstError?.message ?? "Invalid handoff time",
			});
			return false;
		}
		dispatch({ type: "SET_ERROR", field: "handoffTimeError", value: "" });
		return true;
	};

	const validateTeamIds = (value: string[]) => {
		const result = teamIdsSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			dispatch({
				type: "SET_ERROR",
				field: "teamIdsError",
				value: firstError?.message ?? "Invalid team selection",
			});
			return false;
		}
		dispatch({ type: "SET_ERROR", field: "teamIdsError", value: "" });
		return true;
	};

	const handleTeamToggle = (teamId: string, checked: boolean) => {
		const newSelection = checked
			? [...form.selectedTeamIds, teamId]
			: form.selectedTeamIds.filter((id) => id !== teamId);
		dispatch({ type: "SET_TEAM_IDS", value: newSelection });
		validateTeamIds(newSelection);
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		// Validate all fields
		const isNameValid = validateName(form.name);
		const isTimezoneValid = validateTimezone(form.timezone);
		const isHandoffTimeValid = validateHandoffTime(form.handoffTime);
		const isTeamIdsValid = validateTeamIds(form.selectedTeamIds);

		if (
			!isNameValid ||
			!isTimezoneValid ||
			!isHandoffTimeValid ||
			!isTeamIdsValid
		) {
			return;
		}

		// Determine what changed
		const scheduleChanged =
			form.name.trim() !== schedule.name ||
			form.description.trim() !== (schedule.description ?? "") ||
			form.timezone !== schedule.timezone;

		const rotationChanged =
			form.handoffTime !== layer?.handoffTime ||
			form.rotationStartDate !==
				(layer?.rotationStartDate
					? new Date(layer.rotationStartDate).toISOString().split("T")[0]
					: "") ||
			JSON.stringify(form.selectedTeamIds) !==
				JSON.stringify(
					layer?.teams
						.sort((a, b) => a.orderIndex - b.orderIndex)
						.map((t) => t.teamId) ?? [],
				);

		try {
			// Update schedule metadata if changed
			if (scheduleChanged) {
				await updateSchedule.mutateAsync({
					organizationId,
					scheduleId: schedule.id,
					name: form.name.trim(),
					description: form.description.trim() || null,
					timezone: form.timezone,
				});
			}

			// Update rotation if changed
			if (rotationChanged) {
				await updateRotation.mutateAsync({
					organizationId,
					scheduleId: schedule.id,
					teamIds: form.selectedTeamIds,
					handoffTime: form.handoffTime,
					rotationStartDate: new Date(form.rotationStartDate),
				});
			}

			// Success
			toast.success("Schedule updated");
			onOpenChange(false);
			void utils.schedules.list.invalidate();
			void utils.schedules.get.invalidate();
		} catch (_error) {
			// Error already handled in mutation onError
		}
	};

	const isPending = updateSchedule.isPending || updateRotation.isPending;

	const isFormValid =
		form.name.trim().length >= 3 &&
		form.timezone &&
		form.handoffTime &&
		form.selectedTeamIds.length > 0;

	return (
		<Dialog onOpenChange={handleOpenChange} open={open}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle>Edit Schedule</DialogTitle>
						<DialogDescription>
							Update schedule settings and rotation configuration.
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-4 py-4">
						{/* Name field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-name">
								Name <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={isPending}
								id="schedule-name"
								onBlur={() => form.name && validateName(form.name)}
								onChange={(e) =>
									dispatch({ type: "SET_NAME", value: e.target.value })
								}
								placeholder="Primary On-Call"
								value={form.name}
							/>
							{form.nameError && (
								<p className="text-destructive text-sm">{form.nameError}</p>
							)}
						</div>

						{/* Description field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-description">Description</Label>
							<Textarea
								disabled={isPending}
								id="schedule-description"
								onChange={(e) =>
									dispatch({ type: "SET_DESCRIPTION", value: e.target.value })
								}
								placeholder="Primary rotation for production incidents"
								value={form.description}
							/>
						</div>

						{/* Timezone field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-timezone">
								Timezone <span className="text-destructive">*</span>
							</Label>
							<Select
								disabled={isPending}
								onValueChange={(value) => {
									dispatch({ type: "SET_TIMEZONE", value });
									validateTimezone(value);
								}}
								value={form.timezone}
							>
								<SelectTrigger id="schedule-timezone">
									<SelectValue placeholder="Select timezone" />
								</SelectTrigger>
								<SelectContent>
									{allTimezones.map((tz, index) => (
										<SelectItem key={tz} value={tz}>
											{index === commonTimezones.length && (
												<span className="sr-only">Other timezones</span>
											)}
											{tz}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							{form.timezoneError && (
								<p className="text-destructive text-sm">{form.timezoneError}</p>
							)}
						</div>

						{/* Handoff Time field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-handoff-time">
								Handoff Time <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={isPending}
								id="schedule-handoff-time"
								onBlur={() => validateHandoffTime(form.handoffTime)}
								onChange={(e) =>
									dispatch({ type: "SET_HANDOFF_TIME", value: e.target.value })
								}
								placeholder="09:00:00"
								step="1"
								type="time"
								value={form.handoffTime}
							/>
							<p className="text-muted-foreground text-xs">
								Time when on-call responsibility transfers to the next team
							</p>
							{form.handoffTimeError && (
								<p className="text-destructive text-sm">
									{form.handoffTimeError}
								</p>
							)}
						</div>

						{/* Rotation Start Date field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-start-date">
								Rotation Start Date <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={isPending}
								id="schedule-start-date"
								onChange={(e) =>
									dispatch({
										type: "SET_ROTATION_START_DATE",
										value: e.target.value,
									})
								}
								type="date"
								value={form.rotationStartDate}
							/>
							<p className="text-muted-foreground text-xs">
								First day of the rotation cycle
							</p>
						</div>

						{/* Teams in Rotation field */}
						<div className="grid gap-2">
							<Label>
								Teams in Rotation <span className="text-destructive">*</span>
							</Label>
							<p className="text-muted-foreground text-xs">
								Select teams for the rotation. Order matters - teams will rotate
								in the order shown.
							</p>
							<div className="max-h-48 overflow-y-auto rounded-md border p-2">
								{teams && teams.length > 0 ? (
									<div className="space-y-2">
										{teams.map((team: NonNullable<typeof teams>[number]) => {
											const isSelected = form.selectedTeamIds.includes(team.id);
											const orderIndex = form.selectedTeamIds.indexOf(team.id);
											return (
												<div className="flex items-center gap-3" key={team.id}>
													<Checkbox
														checked={isSelected}
														disabled={isPending}
														id={`team-${team.id}`}
														onCheckedChange={(checked) =>
															handleTeamToggle(team.id, checked === true)
														}
													/>
													<label
														className="flex flex-1 cursor-pointer items-center gap-2 text-sm"
														htmlFor={`team-${team.id}`}
													>
														{isSelected && (
															<span className="flex size-5 items-center justify-center rounded-full bg-primary font-medium text-primary-foreground text-xs">
																{orderIndex + 1}
															</span>
														)}
														{team.name}
													</label>
												</div>
											);
										})}
									</div>
								) : (
									<p className="py-4 text-center text-muted-foreground text-sm">
										No teams available. Create a team first.
									</p>
								)}
							</div>
							{form.teamIdsError && (
								<p className="text-destructive text-sm">{form.teamIdsError}</p>
							)}
						</div>
					</div>

					<DialogFooter>
						<Button
							disabled={isPending}
							onClick={() => handleOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button disabled={!isFormValid || isPending} type="submit">
							{isPending ? "Saving..." : "Save Changes"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
