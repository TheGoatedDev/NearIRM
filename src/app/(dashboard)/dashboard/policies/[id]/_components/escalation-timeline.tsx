"use client";

import {
	DndContext,
	closestCenter,
	PointerSensor,
	TouchSensor,
	useSensor,
	useSensors,
	type DragEndEvent,
} from "@dnd-kit/core";
import {
	SortableContext,
	verticalListSortingStrategy,
	arrayMove,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";
import type { StepData } from "./policy-form";
import { EscalationStepCard } from "./escalation-step-card";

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
	// Fetch teams, schedules, and org members for target selects
	const { data: teams, isPending: teamsLoading } = api.teams.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const { data: schedules, isPending: schedulesLoading } =
		api.schedules.list.useQuery(
			{ organizationId },
			{ enabled: Boolean(organizationId) },
		);

	const { data: users, isPending: usersLoading } =
		api.teams.listOrgMembers.useQuery(
			{ organizationId },
			{ enabled: Boolean(organizationId) },
		);

	const isLoading = teamsLoading || schedulesLoading || usersLoading;

	// Configure dnd-kit sensors (same as Plan 01)
	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(TouchSensor, {
			activationConstraint: {
				delay: 250,
				tolerance: 5,
			},
		}),
	);

	const handleDragEnd = (event: DragEndEvent) => {
		const { active, over } = event;
		if (over && active.id !== over.id) {
			const oldIndex = steps.findIndex((_, i) => `step-${i}` === active.id);
			const newIndex = steps.findIndex((_, i) => `step-${i}` === over.id);
			onChange(arrayMove(steps, oldIndex, newIndex));
		}
	};

	const handleStepChange = (index: number, step: StepData) => {
		const newSteps = [...steps];
		newSteps[index] = step;
		onChange(newSteps);
	};

	const handleStepRemove = (index: number) => {
		onChange(steps.filter((_, i) => i !== index));
	};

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

	if (isLoading) {
		return (
			<div className="space-y-4">
				<Skeleton className="h-40 w-full" />
				<Skeleton className="h-10 w-40" />
			</div>
		);
	}

	return (
		<div className="space-y-4">
			{steps.length === 0 ? (
				<div className="rounded-lg border border-dashed p-8 text-center">
					<p className="text-muted-foreground">No escalation steps defined.</p>
					<p className="mt-1 text-sm text-muted-foreground">
						Add at least one step to define who gets notified.
					</p>
				</div>
			) : (
				<div className="relative">
					{/* Vertical connecting line */}
					{steps.length > 1 && (
						<div className="absolute bottom-16 left-7 top-12 w-0.5 bg-border" />
					)}

					<DndContext
						sensors={sensors}
						collisionDetection={closestCenter}
						onDragEnd={handleDragEnd}
					>
						<SortableContext
							items={steps.map((_, i) => `step-${i}`)}
							strategy={verticalListSortingStrategy}
						>
							<div className="space-y-4">
								{steps.map((step, index) => (
									<EscalationStepCard
										key={`step-${index}`}
										id={`step-${index}`}
										index={index}
										step={step}
										onChange={handleStepChange}
										onRemove={handleStepRemove}
										teams={teams ?? []}
										schedules={schedules ?? []}
										users={users ?? []}
									/>
								))}
							</div>
						</SortableContext>
					</DndContext>
				</div>
			)}

			<Button type="button" variant="outline" onClick={addStep}>
				<Plus className="mr-2 size-4" />
				Add Escalation Step
			</Button>
		</div>
	);
}
