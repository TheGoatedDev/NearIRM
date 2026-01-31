"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { StepData } from "./policy-form";

interface EscalationStepCardProps {
	id: string;
	index: number;
	step: StepData;
	onChange: (index: number, step: StepData) => void;
	onRemove: (index: number) => void;
	teams: Array<{ id: string; name: string }>;
	schedules: Array<{ id: string; name: string }>;
	users: Array<{ userId: string; userName: string | null; userEmail: string | null }>;
	disabled?: boolean;
}

export function EscalationStepCard({
	id,
	index,
	step,
	onChange,
	onRemove,
	teams,
	schedules,
	users,
	disabled = false,
}: EscalationStepCardProps) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id, disabled });

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	const handleFieldChange = <K extends keyof StepData>(
		field: K,
		value: StepData[K],
	) => {
		const updatedStep = { ...step, [field]: value };
		// Reset targetId when targetType changes
		if (field === "targetType") {
			updatedStep.targetId = "";
		}
		onChange(index, updatedStep);
	};

	// Get targets based on target type
	const getTargetOptions = () => {
		switch (step.targetType) {
			case "team":
				return teams.map((t) => ({ id: t.id, label: t.name }));
			case "schedule":
				return schedules.map((s) => ({ id: s.id, label: s.name }));
			case "user":
				return users.map((u) => ({
					id: u.userId,
					label: u.userName ?? u.userEmail ?? u.userId,
				}));
		}
	};

	const targetOptions = getTargetOptions();

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={cn(
				"relative flex gap-4 rounded-lg border bg-card p-4 transition-all",
				isDragging && "opacity-50 shadow-lg",
			)}
		>
			{/* Drag handle */}
			<button
				type="button"
				className={cn(
					"flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:cursor-grabbing",
					disabled && "cursor-not-allowed opacity-30",
				)}
				disabled={disabled}
				{...attributes}
				{...listeners}
			>
				<GripVertical className="size-4" />
			</button>

			{/* Step content */}
			<div className="flex flex-1 flex-col gap-4">
				{/* Step number badge */}
				<div className="flex items-center justify-between">
					<span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary">
						Step {index + 1}
					</span>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="size-8 text-muted-foreground hover:text-destructive"
						onClick={() => onRemove(index)}
						disabled={disabled}
					>
						<X className="size-4" />
						<span className="sr-only">Remove step</span>
					</Button>
				</div>

				{/* Form fields */}
				<div className="grid gap-4 sm:grid-cols-2">
					{/* Target Type */}
					<div className="space-y-2">
						<Label htmlFor={`${id}-target-type`}>Notify</Label>
						<Select
							value={step.targetType}
							onValueChange={(value) =>
								handleFieldChange("targetType", value as StepData["targetType"])
							}
							disabled={disabled}
						>
							<SelectTrigger id={`${id}-target-type`}>
								<SelectValue placeholder="Select type" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="team">Team</SelectItem>
								<SelectItem value="schedule">Schedule</SelectItem>
								<SelectItem value="user">User</SelectItem>
							</SelectContent>
						</Select>
					</div>

					{/* Target Selection */}
					<div className="space-y-2">
						<Label htmlFor={`${id}-target`}>
							{step.targetType === "team"
								? "Team"
								: step.targetType === "schedule"
									? "Schedule"
									: "User"}
						</Label>
						<Select
							value={step.targetId}
							onValueChange={(value) => handleFieldChange("targetId", value)}
							disabled={disabled}
						>
							<SelectTrigger id={`${id}-target`}>
								<SelectValue placeholder={`Select ${step.targetType}`} />
							</SelectTrigger>
							<SelectContent>
								{targetOptions.length > 0 ? (
									targetOptions.map((option) => (
										<SelectItem key={option.id} value={option.id}>
											{option.label}
										</SelectItem>
									))
								) : (
									<SelectItem value="none" disabled>
										No {step.targetType}s available
									</SelectItem>
								)}
							</SelectContent>
						</Select>
					</div>

					{/* Timeout */}
					<div className="space-y-2">
						<Label htmlFor={`${id}-timeout`}>Timeout (minutes)</Label>
						<div className="flex items-center gap-2">
							<Input
								id={`${id}-timeout`}
								type="number"
								min={1}
								max={1440}
								value={step.timeoutMinutes}
								onChange={(e) =>
									handleFieldChange("timeoutMinutes", Number(e.target.value) || 15)
								}
								disabled={disabled}
								className="w-full"
							/>
						</div>
						<p className="text-xs text-muted-foreground">
							Escalate to next step if not acknowledged within this time
						</p>
					</div>

					{/* Notification Tier */}
					<div className="space-y-2">
						<Label htmlFor={`${id}-tier`}>Notification Tier</Label>
						<Select
							value={step.notificationTier}
							onValueChange={(value) =>
								handleFieldChange(
									"notificationTier",
									value as StepData["notificationTier"],
								)
							}
							disabled={disabled}
						>
							<SelectTrigger id={`${id}-tier`}>
								<SelectValue placeholder="Select tier" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="standard">Standard</SelectItem>
								<SelectItem value="important">Important</SelectItem>
								<SelectItem value="critical">Critical</SelectItem>
							</SelectContent>
						</Select>
						<p className="text-xs text-muted-foreground">
							Higher tiers use more urgent notification channels
						</p>
					</div>
				</div>
			</div>
		</div>
	);
}
