"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Shield, Workflow } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface PolicyRowProps {
	id: string;
	name: string;
	isActive: boolean;
	isDefault: boolean;
	stepCount: number;
}

export function PolicyRow({
	id,
	name,
	isActive,
	isDefault,
	stepCount,
}: PolicyRowProps) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({
		id,
		disabled: isDefault,
	});

	const style = {
		transform: CSS.Transform.toString(transform),
		transition,
	};

	return (
		<div
			ref={setNodeRef}
			style={style}
			className={cn(
				"group relative flex items-center gap-3 rounded-lg border bg-card p-4 transition-colors hover:bg-accent/50",
				isDragging && "opacity-50 shadow-lg",
				isDefault && "border-dashed"
			)}
		>
			{/* Drag handle */}
			<button
				type="button"
				className={cn(
					"flex size-8 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent hover:text-foreground active:cursor-grabbing",
					isDefault && "cursor-not-allowed opacity-30 hover:bg-transparent hover:text-muted-foreground"
				)}
				disabled={isDefault}
				{...attributes}
				{...listeners}
			>
				<GripVertical className="size-4" />
			</button>

			{/* Policy info - clickable to detail page */}
			<Link
				href={`/dashboard/policies/${id}`}
				className="flex flex-1 items-center gap-4"
			>
				{/* Name and badges */}
				<div className="flex flex-1 flex-col gap-1">
					<div className="flex items-center gap-2">
						<span className="font-medium">{name}</span>
						{isDefault && (
							<Badge variant="outline" className="text-xs">
								<Shield className="mr-1 size-3" />
								Default
							</Badge>
						)}
					</div>
				</div>

				{/* Status badge */}
				<Badge
					variant={isActive ? "default" : "secondary"}
					className={cn(
						"shrink-0",
						isActive && "bg-green-500/10 text-green-600 hover:bg-green-500/20"
					)}
				>
					{isActive ? "Active" : "Inactive"}
				</Badge>

				{/* Step count */}
				<div className="flex shrink-0 items-center gap-1 text-sm text-muted-foreground">
					<Workflow className="size-4" />
					<span>
						{stepCount} {stepCount === 1 ? "step" : "steps"}
					</span>
				</div>
			</Link>
		</div>
	);
}
