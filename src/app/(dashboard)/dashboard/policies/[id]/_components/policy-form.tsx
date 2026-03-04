"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type {
	EscalationTargetType,
	NotificationTier,
} from "@/lib/schemas/enums";
import { api } from "@/trpc/react";
import { EscalationTimeline } from "./escalation-timeline";
import { MatchingRulesInput } from "./matching-rules-input";

// Step data structure used in form
export interface StepData {
	targetType: EscalationTargetType;
	targetId: string;
	timeoutMinutes: number;
	notificationTier: NotificationTier;
}

interface PolicyFormProps {
	mode: "create" | "edit";
	organizationId: string;
	policy?: {
		id: string;
		name: string;
		description: string | null;
		repeatIntervalMinutes: number | null;
		matchingRules: {
			severity?: string[];
			sources?: string[];
			labels?: Array<{
				key: string;
				operator: "equals" | "exists";
				value: string;
			}>;
		} | null;
		escalationSteps: Array<{
			id: string;
			stepNumber: number;
			escalationTargetType: EscalationTargetType;
			targetTeamId: string | null;
			targetScheduleId: string | null;
			targetUserId: string | null;
			targetNotificationTargetId: string | null;
			timeoutMinutes: number;
			notificationTier: NotificationTier;
		}>;
	};
}

// Validation schemas
const nameSchema = z
	.string()
	.min(3, "Name must be at least 3 characters")
	.max(100, "Name must be at most 100 characters");

// Convert stored label format to display format
function labelsToStrings(
	labels?: Array<{ key: string; operator: "equals" | "exists"; value: string }>,
): string[] {
	if (!labels) return [];
	return labels.map((l) =>
		l.operator === "exists" ? `${l.key}:*` : `${l.key}:${l.value}`,
	);
}

// Convert display format back to stored format
function stringsToLabels(
	strings: string[],
): Array<{ key: string; operator: "equals" | "exists"; value: string }> {
	return strings.map((s) => {
		const colonIndex = s.indexOf(":");
		const key = s.slice(0, colonIndex);
		const value = s.slice(colonIndex + 1);
		if (value === "*") {
			return { key, operator: "exists" as const, value: "" };
		}
		return { key, operator: "equals" as const, value };
	});
}

// Convert escalation steps to StepData format
function escalationStepsToStepData(
	steps?: NonNullable<PolicyFormProps["policy"]>["escalationSteps"],
): StepData[] {
	if (!steps || steps.length === 0) return [];
	return steps.map((step) => ({
		targetType: step.escalationTargetType,
		targetId:
			step.escalationTargetType === "team"
				? (step.targetTeamId ?? "")
				: step.escalationTargetType === "schedule"
					? (step.targetScheduleId ?? "")
					: step.escalationTargetType === "user"
						? (step.targetUserId ?? "")
						: (step.targetNotificationTargetId ?? ""),
		timeoutMinutes: step.timeoutMinutes,
		notificationTier: step.notificationTier,
	}));
}

// Convert StepData to API format
function stepDataToApiFormat(steps: StepData[]) {
	return steps.map((step) => ({
		targetType: step.targetType,
		targetTeamId: step.targetType === "team" ? step.targetId : undefined,
		targetScheduleId:
			step.targetType === "schedule" ? step.targetId : undefined,
		targetUserId: step.targetType === "user" ? step.targetId : undefined,
		targetNotificationTargetId:
			step.targetType === "target" ? step.targetId : undefined,
		timeoutMinutes: step.timeoutMinutes,
		notificationTier: step.notificationTier,
	}));
}

export function PolicyForm({ mode, organizationId, policy }: PolicyFormProps) {
	const router = useRouter();
	const utils = api.useUtils();

	// Form state (controlled, per 06-02 decision)
	const [name, setName] = useState(policy?.name ?? "");
	const [nameError, setNameError] = useState("");
	const [description, setDescription] = useState(policy?.description ?? "");
	const [matchingRules, setMatchingRules] = useState({
		severity: policy?.matchingRules?.severity ?? [],
		sources: policy?.matchingRules?.sources ?? [],
		labels: labelsToStrings(policy?.matchingRules?.labels),
	});
	const [steps, setSteps] = useState<StepData[]>(() =>
		escalationStepsToStepData(policy?.escalationSteps),
	);
	const [repeatEnabled, setRepeatEnabled] = useState(
		policy?.repeatIntervalMinutes != null,
	);
	const [repeatIntervalMinutes, setRepeatIntervalMinutes] = useState(
		policy?.repeatIntervalMinutes ?? 5,
	);

	// Create mutation
	const createMutation = api.policies.create.useMutation({
		onSuccess: () => {
			toast.success("Policy created successfully");
			void utils.policies.list.invalidate();
			router.push("/dashboard/policies");
		},
		onError: (err) => {
			toast.error(err.message || "Failed to create policy");
		},
	});

	// Update mutation (for name/description/matching rules)
	const updateMutation = api.policies.update.useMutation({
		onSuccess: () => {
			// Steps are updated separately
		},
		onError: (err) => {
			toast.error(err.message || "Failed to update policy");
		},
	});

	// Update steps mutation
	const updateStepsMutation = api.policies.updateSteps.useMutation({
		onSuccess: () => {
			toast.success("Policy updated successfully");
			void utils.policies.list.invalidate();
			void utils.policies.get.invalidate();
			router.push("/dashboard/policies");
		},
		onError: (err) => {
			toast.error(err.message || "Failed to update escalation steps");
		},
	});

	// Validation
	const validateName = (value: string): boolean => {
		const result = nameSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			setNameError(firstError?.message ?? "Invalid name");
			return false;
		}
		setNameError("");
		return true;
	};

	// Form validation state
	const isFormValid = useMemo(() => {
		const isNameValid = name.trim().length >= 3;
		const hasSteps = steps.length > 0;
		const allStepsValid = steps.every(
			(step) =>
				step.targetId &&
				step.timeoutMinutes >= 0 &&
				step.timeoutMinutes <= 1440,
		);
		return isNameValid && hasSteps && allStepsValid;
	}, [name, steps]);

	const isPending =
		createMutation.isPending ||
		updateMutation.isPending ||
		updateStepsMutation.isPending;

	// Submit handler
	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Validate name
		if (!validateName(name)) {
			return;
		}

		// Validate steps
		if (steps.length === 0) {
			toast.error("At least one escalation step is required");
			return;
		}

		const invalidStep = steps.find(
			(step) =>
				!step.targetId || step.timeoutMinutes < 0 || step.timeoutMinutes > 1440,
		);
		if (invalidStep) {
			toast.error(
				"All escalation steps must have a target and valid timeout (0-1440 minutes)",
			);
			return;
		}

		// Prepare matching rules (filter out empty arrays)
		const preparedMatchingRules = {
			severity:
				matchingRules.severity.length > 0
					? (matchingRules.severity as (
							| "critical"
							| "high"
							| "medium"
							| "low"
							| "info"
						)[])
					: undefined,
			sources:
				matchingRules.sources.length > 0 ? matchingRules.sources : undefined,
			labels:
				matchingRules.labels.length > 0
					? stringsToLabels(matchingRules.labels)
					: undefined,
		};

		const repeatValue = repeatEnabled ? repeatIntervalMinutes : null;

		if (mode === "create") {
			createMutation.mutate({
				organizationId,
				name: name.trim(),
				description: description.trim() || undefined,
				matchingRules: preparedMatchingRules,
				escalationSteps: stepDataToApiFormat(steps),
				repeatIntervalMinutes: repeatValue,
			});
		} else if (policy) {
			// Update policy metadata and steps separately
			updateMutation.mutate(
				{
					organizationId,
					policyId: policy.id,
					name: name.trim(),
					description: description.trim() || null,
					matchingRules: preparedMatchingRules,
					repeatIntervalMinutes: repeatValue,
				},
				{
					onSuccess: () => {
						// After metadata update, update steps
						updateStepsMutation.mutate({
							organizationId,
							policyId: policy.id,
							escalationSteps: stepDataToApiFormat(steps),
						});
					},
				},
			);
		}
	};

	return (
		<form className="space-y-6" onSubmit={handleSubmit}>
			{/* Basic Info */}
			<Card>
				<CardHeader>
					<CardTitle>Policy Details</CardTitle>
					<CardDescription>
						Configure the basic information for this notification policy.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="name">
							Name <span className="text-destructive">*</span>
						</Label>
						<Input
							disabled={isPending}
							id="name"
							onBlur={() => name && validateName(name)}
							onChange={(e) => setName(e.target.value)}
							placeholder="Production Alerts Policy"
							value={name}
						/>
						{nameError && (
							<p className="text-destructive text-sm">{nameError}</p>
						)}
					</div>
					<div className="space-y-2">
						<Label htmlFor="description">Description</Label>
						<Textarea
							disabled={isPending}
							id="description"
							onChange={(e) => setDescription(e.target.value)}
							placeholder="Optional description for this policy"
							value={description}
						/>
					</div>
				</CardContent>
			</Card>

			{/* Matching Rules */}
			<Card>
				<CardHeader>
					<CardTitle>Matching Rules</CardTitle>
					<CardDescription>
						Define which alerts this policy should match. Leave empty to match
						all alerts.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-2">
						<Label>Severity</Label>
						<MatchingRulesInput
							onChange={(value) =>
								setMatchingRules((prev) => ({ ...prev, severity: value }))
							}
							placeholder="Match alerts with these severity levels"
							type="severity"
							value={matchingRules.severity}
						/>
						<p className="text-muted-foreground text-xs">
							Select severity levels to match. Multiple selections are OR&apos;d
							together.
						</p>
					</div>
					<div className="space-y-2">
						<Label>Source</Label>
						<MatchingRulesInput
							onChange={(value) =>
								setMatchingRules((prev) => ({ ...prev, sources: value }))
							}
							placeholder="Match alerts from these sources"
							type="source"
							value={matchingRules.sources}
						/>
						<p className="text-muted-foreground text-xs">
							Select or type custom sources. Multiple selections are OR&apos;d
							together.
						</p>
					</div>
					<div className="space-y-2">
						<Label>Labels</Label>
						<MatchingRulesInput
							onChange={(value) =>
								setMatchingRules((prev) => ({ ...prev, labels: value }))
							}
							placeholder="Match alerts with these labels"
							type="label"
							value={matchingRules.labels}
						/>
						<p className="text-muted-foreground text-xs">
							Type key:value pairs. Use key:* to match any value (exists
							operator).
						</p>
					</div>
				</CardContent>
			</Card>

			{/* Escalation Steps */}
			<Card>
				<CardHeader>
					<CardTitle>
						Escalation Steps <span className="text-destructive">*</span>
					</CardTitle>
					<CardDescription>
						Define the escalation chain. If an alert is not acknowledged within
						the timeout, it escalates to the next step.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<EscalationTimeline
						onChange={setSteps}
						organizationId={organizationId}
						steps={steps}
					/>
				</CardContent>
			</Card>

			{/* Repeat Last Step */}
			<Card>
				<CardHeader>
					<CardTitle>Repeat Until Acknowledged</CardTitle>
					<CardDescription>
						When enabled, the last escalation step will repeat at a fixed
						interval until the alert is acknowledged.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="flex items-center gap-3">
						<Switch
							checked={repeatEnabled}
							disabled={isPending}
							id="repeat-enabled"
							onCheckedChange={setRepeatEnabled}
						/>
						<Label htmlFor="repeat-enabled">
							Repeat last step until acknowledged
						</Label>
					</div>
					{repeatEnabled && (
						<div className="space-y-2">
							<Label htmlFor="repeat-interval">Repeat interval (minutes)</Label>
							<Input
								disabled={isPending}
								id="repeat-interval"
								max={1440}
								min={1}
								onChange={(e) =>
									setRepeatIntervalMinutes(Number(e.target.value))
								}
								type="number"
								value={repeatIntervalMinutes}
							/>
							<p className="text-muted-foreground text-xs">
								How often to re-notify the last step&apos;s targets (1–1440
								minutes).
							</p>
						</div>
					)}
				</CardContent>
			</Card>

			{/* Actions */}
			<div className="flex justify-end gap-4">
				<Button
					disabled={isPending}
					onClick={() => router.push("/dashboard/policies")}
					type="button"
					variant="outline"
				>
					Cancel
				</Button>
				<Button disabled={!isFormValid || isPending} type="submit">
					{isPending
						? mode === "create"
							? "Creating..."
							: "Saving..."
						: mode === "create"
							? "Create Policy"
							: "Save Changes"}
				</Button>
			</div>
		</form>
	);
}
