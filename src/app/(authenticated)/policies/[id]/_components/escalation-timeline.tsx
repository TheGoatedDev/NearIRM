"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { StepData } from "./policy-form";

interface EscalationTimelineProps {
	steps: StepData[];
	onChange: (steps: StepData[]) => void;
	organizationId: string;
}

export function EscalationTimeline({
	steps,
	onChange,
	organizationId,
}: EscalationTimelineProps) {
	const addStep = () => {
		onChange([
			...steps,
			{
				targetType: "team",
				targetId: "",
				timeoutMinutes: 15,
				notificationTier: "standard",
			},
		]);
	};

	// Placeholder - will be fully implemented in Task 3
	return (
		<div className="space-y-4">
			{steps.length === 0 ? (
				<div className="rounded-lg border border-dashed p-8 text-center">
					<p className="text-muted-foreground">No escalation steps defined.</p>
					<p className="text-sm text-muted-foreground mt-1">
						Add at least one step to define who gets notified.
					</p>
				</div>
			) : (
				<div className="space-y-2">
					{steps.map((step, index) => (
						<div
							key={index}
							className="rounded-lg border p-4 text-sm"
						>
							Step {index + 1}: {step.targetType} - {step.targetId || "Not selected"} - {step.timeoutMinutes}min - {step.notificationTier}
						</div>
					))}
				</div>
			)}
			<Button type="button" variant="outline" onClick={addStep}>
				<Plus className="mr-2 size-4" />
				Add Escalation Step
			</Button>
		</div>
	);
}
