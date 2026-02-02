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
		<Dialog onOpenChange={handleOpenChange} open={open}>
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
						className="min-h-24"
						onChange={(e) => setComment(e.target.value)}
						placeholder="Add a comment (optional)..."
						value={comment}
					/>
					<p className="text-muted-foreground text-xs">
						Add a comment explaining why this alert is being resolved (optional)
					</p>
				</div>

				<DialogFooter>
					<Button
						disabled={isPending}
						onClick={() => handleOpenChange(false)}
						variant="outline"
					>
						Cancel
					</Button>
					<Button disabled={isPending} onClick={handleResolve}>
						{isPending ? "Resolving..." : "Resolve Alert"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
