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

interface CreateTeamDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
}

const teamNameSchema = z
	.string()
	.min(3, "Name must be at least 3 characters")
	.max(100, "Name must be at most 100 characters");

export function CreateTeamDialog({
	open,
	onOpenChange,
	organizationId,
}: CreateTeamDialogProps) {
	const [name, setName] = useState("");
	const [nameError, setNameError] = useState("");
	const [description, setDescription] = useState("");

	const utils = api.useUtils();

	const createTeam = api.teams.create.useMutation({
		onMutate: async (newTeam) => {
			// Cancel any outgoing refetches
			await utils.teams.list.cancel();

			// Snapshot the previous value
			const previousTeams = utils.teams.list.getData({ organizationId });

			// Optimistically update to the new value
			utils.teams.list.setData({ organizationId }, (old) => [
				...(old ?? []),
				{
					id: `temp-${Date.now()}`,
					name: newTeam.name,
					description: newTeam.description ?? null,
					memberCount: 1,
					createdAt: new Date(),
					updatedAt: new Date(),
				},
			]);

			return { previousTeams };
		},
		onError: (_err, _newTeam, context) => {
			// Rollback on error
			utils.teams.list.setData({ organizationId }, context?.previousTeams);
			toast.error("Failed to create team");
		},
		onSuccess: () => {
			// Reset form
			setName("");
			setDescription("");
			setNameError("");
			onOpenChange(false);
			toast.success("Team created");
		},
		onSettled: () => {
			// Always refetch after error or success
			void utils.teams.list.invalidate();
		},
	});

	const validateName = (value: string) => {
		const result = teamNameSchema.safeParse(value);
		if (!result.success) {
			const firstError = result.error.issues[0];
			setNameError(firstError?.message ?? "Invalid name");
			return false;
		}
		setNameError("");
		return true;
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		// Validate name
		if (!validateName(name)) {
			return;
		}

		// Submit mutation
		createTeam.mutate({
			organizationId,
			name: name.trim(),
			description: description.trim() || undefined,
		});
	};

	const handleNameBlur = () => {
		if (name) {
			validateName(name);
		}
	};

	const handleDialogOpenChange = (newOpen: boolean) => {
		if (!newOpen && !createTeam.isPending) {
			// Reset form when closing
			setName("");
			setDescription("");
			setNameError("");
		}
		onOpenChange(newOpen);
	};

	return (
		<Dialog onOpenChange={handleDialogOpenChange} open={open}>
			<DialogContent>
				<form onSubmit={handleSubmit}>
					<DialogHeader>
						<DialogTitle>Create Team</DialogTitle>
						<DialogDescription>
							Add a new team to organize members for on-call rotations.
						</DialogDescription>
					</DialogHeader>

					<div className="grid gap-4 py-4">
						{/* Name field */}
						<div className="grid gap-2">
							<Label htmlFor="team-name">
								Name <span className="text-destructive">*</span>
							</Label>
							<Input
								disabled={createTeam.isPending}
								id="team-name"
								onBlur={handleNameBlur}
								onChange={(e) => setName(e.target.value)}
								placeholder="Engineering Team"
								value={name}
							/>
							{nameError && (
								<p className="text-destructive text-sm">{nameError}</p>
							)}
						</div>

						{/* Description field */}
						<div className="grid gap-2">
							<Label htmlFor="team-description">Description</Label>
							<Textarea
								disabled={createTeam.isPending}
								id="team-description"
								onChange={(e) => setDescription(e.target.value)}
								placeholder="Handles backend services and infrastructure"
								value={description}
							/>
						</div>
					</div>

					<DialogFooter>
						<Button
							disabled={createTeam.isPending}
							onClick={() => handleDialogOpenChange(false)}
							type="button"
							variant="outline"
						>
							Cancel
						</Button>
						<Button
							disabled={!name.trim() || createTeam.isPending}
							type="submit"
						>
							{createTeam.isPending ? "Creating..." : "Create"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
