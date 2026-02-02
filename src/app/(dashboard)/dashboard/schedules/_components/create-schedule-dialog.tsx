"use client";

import { useMemo, useState } from "react";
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
import { api } from "@/trpc/react";

interface CreateScheduleDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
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

// Get user's timezone
function getUserTimezone(): string {
	try {
		return Intl.DateTimeFormat().resolvedOptions().timeZone;
	} catch {
		return "UTC";
	}
}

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

const timezoneSchema = z.string().min(1, "Timezone is required");

const handoffTimeSchema = z
	.string()
	.regex(
		/^([01]?\d|2[0-3]):([0-5]\d):([0-5]\d)$/,
		"Handoff time must be in HH:MM:SS format",
	);

const teamIdsSchema = z.array(z.string()).min(1, "Select at least one team");

export function CreateScheduleDialog({
	open,
	onOpenChange,
	organizationId,
}: CreateScheduleDialogProps) {
	const [name, setName] = useState("");
	const [nameError, setNameError] = useState("");
	const [description, setDescription] = useState("");
	const [timezone, setTimezone] = useState(getUserTimezone());
	const [timezoneError, setTimezoneError] = useState("");
	const [handoffTime, setHandoffTime] = useState("09:00:00");
	const [handoffTimeError, setHandoffTimeError] = useState("");
	const [rotationStartDate, setRotationStartDate] = useState(
		new Date().toISOString().split("T")[0] ?? "",
	);
	const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
	const [teamIdsError, setTeamIdsError] = useState("");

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

	const createSchedule = api.schedules.create.useMutation({
		onSuccess: () => {
			// Reset form
			setName("");
			setDescription("");
			setTimezone(getUserTimezone());
			setHandoffTime("09:00:00");
			setRotationStartDate(new Date().toISOString().split("T")[0] ?? "");
			setSelectedTeamIds([]);
			setNameError("");
			setTimezoneError("");
			setHandoffTimeError("");
			setTeamIdsError("");
			onOpenChange(false);
			toast.success("Schedule created");
		},
		onError: (err) => {
			toast.error(err.message || "Failed to create schedule");
		},
		onSettled: () => {
			void utils.schedules.list.invalidate();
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

	const validateTimezone = (value: string) => {
		const result = timezoneSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			setTimezoneError(firstError?.message ?? "Invalid timezone");
			return false;
		}
		setTimezoneError("");
		return true;
	};

	const validateHandoffTime = (value: string) => {
		const result = handoffTimeSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			setHandoffTimeError(firstError?.message ?? "Invalid handoff time");
			return false;
		}
		setHandoffTimeError("");
		return true;
	};

	const validateTeamIds = (value: string[]) => {
		const result = teamIdsSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			setTeamIdsError(firstError?.message ?? "Invalid team selection");
			return false;
		}
		setTeamIdsError("");
		return true;
	};

	const handleTeamToggle = (teamId: string, checked: boolean) => {
		const newSelection = checked
			? [...selectedTeamIds, teamId]
			: selectedTeamIds.filter((id) => id !== teamId);
		setSelectedTeamIds(newSelection);
		validateTeamIds(newSelection);
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Validate all fields
		const isNameValid = validateName(name);
		const isTimezoneValid = validateTimezone(timezone);
		const isHandoffTimeValid = validateHandoffTime(handoffTime);
		const isTeamIdsValid = validateTeamIds(selectedTeamIds);

		if (
			!isNameValid ||
			!isTimezoneValid ||
			!isHandoffTimeValid ||
			!isTeamIdsValid
		) {
			return;
		}

		// Submit mutation
		createSchedule.mutate({
			organizationId,
			name: name.trim(),
			description: description.trim() || undefined,
			timezone,
			handoffTime,
			rotationStartDate: new Date(rotationStartDate),
			teamIds: selectedTeamIds,
		});
	};

	const handleDialogOpenChange = (newOpen: boolean) => {
		if (!newOpen && !createSchedule.isPending) {
			// Reset form when closing
			setName("");
			setDescription("");
			setTimezone(getUserTimezone());
			setHandoffTime("09:00:00");
			setRotationStartDate(new Date().toISOString().split("T")[0] ?? "");
			setSelectedTeamIds([]);
			setNameError("");
			setTimezoneError("");
			setHandoffTimeError("");
			setTeamIdsError("");
		}
		onOpenChange(newOpen);
	};

	const isFormValid =
		name.trim().length >= 3 &&
		timezone &&
		handoffTime &&
		selectedTeamIds.length > 0;

	return (
		<Dialog onOpenChange={handleDialogOpenChange} open={open}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle>Create Schedule</DialogTitle>
						<DialogDescription>
							Create an on-call schedule to manage team rotations.
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-4 py-4">
						{/* Name field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-name">
								Name <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={createSchedule.isPending}
								id="schedule-name"
								onBlur={() => name && validateName(name)}
								onChange={(e) => setName(e.target.value)}
								placeholder="Primary On-Call"
								value={name}
							/>
							{nameError && (
								<p className="text-destructive text-sm">{nameError}</p>
							)}
						</div>

						{/* Description field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-description">Description</Label>
							<Textarea
								disabled={createSchedule.isPending}
								id="schedule-description"
								onChange={(e) => setDescription(e.target.value)}
								placeholder="Primary rotation for production incidents"
								value={description}
							/>
						</div>

						{/* Timezone field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-timezone">
								Timezone <span className="text-destructive">*</span>
							</Label>
							<Select
								disabled={createSchedule.isPending}
								onValueChange={(value) => {
									setTimezone(value);
									validateTimezone(value);
								}}
								value={timezone}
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
							{timezoneError && (
								<p className="text-destructive text-sm">{timezoneError}</p>
							)}
						</div>

						{/* Handoff Time field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-handoff-time">
								Handoff Time <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={createSchedule.isPending}
								id="schedule-handoff-time"
								onBlur={() => validateHandoffTime(handoffTime)}
								onChange={(e) => setHandoffTime(e.target.value)}
								placeholder="09:00:00"
								step="1"
								type="time"
								value={handoffTime}
							/>
							<p className="text-muted-foreground text-xs">
								Time when on-call responsibility transfers to the next team
							</p>
							{handoffTimeError && (
								<p className="text-destructive text-sm">{handoffTimeError}</p>
							)}
						</div>

						{/* Rotation Start Date field */}
						<div className="grid gap-2">
							<Label htmlFor="schedule-start-date">
								Rotation Start Date <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={createSchedule.isPending}
								id="schedule-start-date"
								onChange={(e) => setRotationStartDate(e.target.value)}
								type="date"
								value={rotationStartDate}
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
										{teams.map((team) => {
											const isSelected = selectedTeamIds.includes(team.id);
											const orderIndex = selectedTeamIds.indexOf(team.id);
											return (
												<div className="flex items-center gap-3" key={team.id}>
													<Checkbox
														checked={isSelected}
														disabled={createSchedule.isPending}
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
							{teamIdsError && (
								<p className="text-destructive text-sm">{teamIdsError}</p>
							)}
						</div>
					</div>

					<DialogFooter>
						<Button
							disabled={createSchedule.isPending}
							onClick={() => handleDialogOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button
							disabled={!isFormValid || createSchedule.isPending}
							type="submit"
						>
							{createSchedule.isPending ? "Creating..." : "Create"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
