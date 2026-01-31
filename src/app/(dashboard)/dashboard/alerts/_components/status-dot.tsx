"use client";

import { cn } from "@/lib/utils";

type AlertState = "firing" | "acknowledged" | "resolved";

interface StatusDotProps {
	state: AlertState;
}

export function StatusDot({ state }: StatusDotProps) {
	return (
		<div className="flex items-center gap-2">
			<span
				className={cn(
					"size-2 rounded-full",
					state === "firing" && "bg-red-500",
					state === "acknowledged" && "bg-amber-500",
					state === "resolved" && "bg-green-500",
				)}
			/>
			<span className="text-sm capitalize">{state}</span>
		</div>
	);
}
