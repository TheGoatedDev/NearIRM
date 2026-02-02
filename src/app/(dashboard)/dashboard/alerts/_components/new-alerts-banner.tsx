"use client";

import { Info } from "lucide-react";

interface NewAlertsBannerProps {
	newCount: number;
	onRefresh: () => void;
}

export function NewAlertsBanner({ newCount, onRefresh }: NewAlertsBannerProps) {
	if (newCount === 0) return null;

	return (
		<button
			className="sticky top-0 z-10 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-primary p-2 text-primary-foreground"
			onClick={onRefresh}
			type="button"
		>
			<Info className="size-4" />
			<span className="font-medium text-sm">
				{newCount} new {newCount === 1 ? "alert" : "alerts"}
			</span>
			<span className="text-xs opacity-80">Click to refresh</span>
		</button>
	);
}
