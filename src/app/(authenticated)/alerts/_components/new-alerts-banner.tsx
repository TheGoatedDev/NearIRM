"use client";

import { Info } from "lucide-react";

interface NewAlertsBannerProps {
	newCount: number;
	onRefresh: () => void;
}

export function NewAlertsBanner({ newCount, onRefresh }: NewAlertsBannerProps) {
	if (newCount === 0) return null;

	return (
		<div
			className="sticky top-0 z-10 flex cursor-pointer items-center justify-center gap-2 rounded-md bg-primary p-2 text-primary-foreground"
			onClick={onRefresh}
		>
			<Info className="size-4" />
			<span className="text-sm font-medium">
				{newCount} new {newCount === 1 ? "alert" : "alerts"}
			</span>
			<span className="text-xs opacity-80">Click to refresh</span>
		</div>
	);
}
