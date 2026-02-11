"use client";

import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	PointerSensor,
	TouchSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";
import { EscalationStepCard } from "./escalation-step-card";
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

	const { data: targets, isPending: targetsLoading } = api.target.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const isLoading =
		teamsLoading || schedulesLoading || usersLoading || targetsLoading;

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
					<p className="mt-1 text-muted-foreground text-sm">
						Add at least one step to define who gets notified.
					</p>
				</div>
			) : (
				<div className="relative">
					{/* Vertical connecting line */}
					{steps.length > 1 && (
						<div className="absolute top-12 bottom-16 left-7 w-0.5 bg-border" />
					)}

					<DndContext
						collisionDetection={closestCenter}
						onDragEnd={handleDragEnd}
						sensors={sensors}
					>
						<SortableContext
							items={steps.map((_, i) => `step-${i}`)}
							strategy={verticalListSortingStrategy}
						>
							<div className="space-y-4">
								{steps.map((step, index) => (
									<EscalationStepCard
										id={`step-${index}`}
										index={index}
										// biome-ignore lint/suspicious/noArrayIndexKey: dnd-kit requires stable id pattern matching SortableContext items
										key={`step-${index}`}
										onChange={handleStepChange}
										onRemove={handleStepRemove}
										schedules={schedules ?? []}
										step={step}
										targets={targets ?? []}
										teams={teams ?? []}
										users={users ?? []}
									/>
								))}
							</div>
						</SortableContext>
					</DndContext>
				</div>
			)}

			<Button onClick={addStep} type="button" variant="outline">
				<Plus className="mr-2 size-4" />
				Add Escalation Step
			</Button>
		</div>
	);
}
