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
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { toast } from "sonner";
import { logger } from "@/lib/logger";
import { api } from "@/trpc/react";
import { PolicyRow } from "./policy-row";

interface Policy {
	id: string;
	name: string;
	description: string | null;
	position: number;
	isActive: boolean;
	isDefault: boolean;
	stepCount: number;
}

interface PoliciesListProps {
	organizationId: string;
	policies: Policy[];
}

export function PoliciesList({ organizationId, policies }: PoliciesListProps) {
	const utils = api.useUtils();

	// Configure sensors with touch support
	const sensors = useSensors(
		useSensor(PointerSensor),
		useSensor(TouchSensor, {
			activationConstraint: {
				delay: 250,
				tolerance: 5,
			},
		}),
	);

	// Reorder mutation with optimistic update
	const reorderMutation = api.policies.reorder.useMutation({
		onMutate: async ({ policyId, newPosition }) => {
			// Cancel outgoing queries
			await utils.policies.list.cancel();

			// Snapshot current data
			const previousPolicies = utils.policies.list.getData({ organizationId });

			// Optimistically update
			if (previousPolicies) {
				const updatedPolicies = [...previousPolicies];
				const oldIndex = updatedPolicies.findIndex((p) => p.id === policyId);

				if (oldIndex !== -1) {
					const [movedPolicy] = updatedPolicies.splice(oldIndex, 1);
					if (movedPolicy) {
						updatedPolicies.splice(newPosition, 0, movedPolicy);
						// Update positions
						const reorderedPolicies = updatedPolicies.map((p, index) => ({
							...p,
							position: index,
						}));
						utils.policies.list.setData({ organizationId }, reorderedPolicies);
					}
				}
			}

			return { previousPolicies };
		},
		onError: (err, _vars, context) => {
			// Rollback on error
			if (context?.previousPolicies) {
				utils.policies.list.setData(
					{ organizationId },
					context.previousPolicies,
				);
			}
			toast.error("Failed to reorder policy");
			logger.error("Reorder error:", err);
		},
		onSettled: () => {
			// Refetch to ensure consistency
			void utils.policies.list.invalidate();
		},
		onSuccess: () => {
			toast.success("Policy order updated");
		},
	});

	function handleDragEnd(event: DragEndEvent) {
		const { active, over } = event;

		if (!over || active.id === over.id) {
			return;
		}

		const activeId = active.id as string;
		const overId = over.id as string;

		// Find indices
		const oldIndex = policies.findIndex((p) => p.id === activeId);
		const newIndex = policies.findIndex((p) => p.id === overId);

		if (oldIndex === -1 || newIndex === -1) {
			return;
		}

		// Call mutation
		reorderMutation.mutate({
			organizationId,
			policyId: activeId,
			newPosition: newIndex,
		});
	}

	return (
		<DndContext
			collisionDetection={closestCenter}
			onDragEnd={handleDragEnd}
			sensors={sensors}
		>
			<SortableContext
				items={policies.map((p) => p.id)}
				strategy={verticalListSortingStrategy}
			>
				<div className="space-y-2">
					{policies.map((policy) => (
						<PolicyRow
							id={policy.id}
							isActive={policy.isActive}
							isDefault={policy.isDefault}
							key={policy.id}
							name={policy.name}
							stepCount={policy.stepCount}
						/>
					))}
				</div>
			</SortableContext>
		</DndContext>
	);
}
