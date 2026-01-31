"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

interface ResolveDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	onResolve: (comment: string) => void;
	isPending: boolean;
}

export function ResolveDialog({
	open,
	onOpenChange,
	onResolve,
	isPending,
}: ResolveDialogProps) {
	const [comment, setComment] = useState("");

	const handleResolve = () => {
		onResolve(comment);
		// Don't reset comment here - let parent handle dialog close
	};

	const handleOpenChange = (newOpen: boolean) => {
		if (!newOpen) {
			// Reset comment when closing
			setComment("");
		}
		onOpenChange(newOpen);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Resolve Alert</DialogTitle>
					<DialogDescription>
						Mark this alert as resolved. You can optionally add a comment
						explaining why this alert is being resolved.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-2">
					<Textarea
						placeholder="Add a comment (optional)..."
						value={comment}
						onChange={(e) => setComment(e.target.value)}
						className="min-h-24"
					/>
					<p className="text-muted-foreground text-xs">
						Add a comment explaining why this alert is being resolved (optional)
					</p>
				</div>

				<DialogFooter>
					<Button
						variant="outline"
						onClick={() => handleOpenChange(false)}
						disabled={isPending}
					>
						Cancel
					</Button>
					<Button onClick={handleResolve} disabled={isPending}>
						{isPending ? "Resolving..." : "Resolve Alert"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
