"use client";

import { formatDistanceToNow } from "date-fns";
import { Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";

interface IntegrationEventLogProps {
	integrationId: string;
	integrationName: string;
	organizationId: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

function getActionColor(action: string): string {
	const lowerAction = action.toLowerCase();

	// Created/fired alerts
	if (lowerAction.includes("created") || lowerAction.includes("fired")) {
		return "bg-red-500";
	}

	// Deduplicated
	if (lowerAction.includes("deduplicated")) {
		return "bg-amber-500";
	}

	// Acknowledged
	if (lowerAction.includes("acknowledged")) {
		return "bg-green-500";
	}

	// Resolved
	if (
		lowerAction.includes("resolved") ||
		lowerAction.includes("auto_resolved")
	) {
		return "bg-emerald-500";
	}

	// Escalation/policy matching
	if (
		lowerAction.includes("escalation") ||
		lowerAction.includes("matched_policy")
	) {
		return "bg-purple-500";
	}

	// Suppressed
	if (lowerAction.includes("suppressed")) {
		return "bg-gray-500";
	}

	// Errors/failures
	if (lowerAction.includes("failed") || lowerAction.includes("error")) {
		return "bg-red-600";
	}

	// Default
	return "bg-blue-500";
}

function formatActionName(action: string): string {
	return action
		.replace(/_/g, " ")
		.replace(/\b\w/g, (char) => char.toUpperCase());
}

function extractMetadataSnippet(
	action: string,
	metadata: unknown,
): string | null {
	if (!metadata || typeof metadata !== "object") return null;

	const meta = metadata as Record<string, unknown>;

	// Show occurrence count for dedup
	if (
		action.includes("deduplicated") &&
		typeof meta.occurrenceCount === "number"
	) {
		return `Count: ${meta.occurrenceCount}`;
	}

	// Show severity for created
	if (action.includes("created") && typeof meta.severity === "string") {
		return `Severity: ${meta.severity}`;
	}

	// Show error for failures
	if (
		(action.includes("failed") || action.includes("error")) &&
		typeof meta.error === "string"
	) {
		return meta.error;
	}

	return null;
}

export function IntegrationEventLog({
	integrationId,
	integrationName,
	organizationId,
	open,
	onOpenChange,
}: IntegrationEventLogProps) {
	const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } =
		api.integrations.eventLog.useInfiniteQuery(
			{
				organizationId,
				integrationId,
				limit: 50,
			},
			{
				enabled: open,
				getNextPageParam: (lastPage) => lastPage.nextCursor,
			},
		);

	const events = data?.pages.flatMap((page) => page.events) ?? [];

	return (
		<Sheet onOpenChange={onOpenChange} open={open}>
			<SheetContent className="w-full sm:max-w-2xl">
				<SheetHeader>
					<SheetTitle>{integrationName} Event Log</SheetTitle>
					<SheetDescription>
						Recent webhook events and audit trail
					</SheetDescription>
				</SheetHeader>

				<ScrollArea className="mt-6 h-[calc(100vh-12rem)]">
					{isLoading ? (
						<div className="space-y-4 px-4">
							{Array.from({ length: 5 }).map((_, i) => (
								// biome-ignore lint/suspicious/noArrayIndexKey: skeleton loading state
								<div className="flex gap-3" key={i}>
									<Skeleton className="size-8 shrink-0 rounded-full" />
									<div className="flex-1 space-y-2">
										<Skeleton className="h-4 w-3/4" />
										<Skeleton className="h-3 w-1/2" />
									</div>
								</div>
							))}
						</div>
					) : events.length === 0 ? (
						<div className="px-4 py-8 text-center text-muted-foreground">
							No events recorded yet
						</div>
					) : (
						<div className="space-y-3 px-4 pb-4">
							{events.map((event) => {
								const colorClass = getActionColor(event.action);
								const actionName = formatActionName(event.action);
								const metadataSnippet = extractMetadataSnippet(
									event.action,
									event.metadata,
								);

								return (
									<div className="flex gap-3" key={event.id}>
										{/* Status dot */}
										<div className="shrink-0 pt-1">
											<div className={cn("size-3 rounded-full", colorClass)} />
										</div>

										{/* Content */}
										<div className="min-w-0 flex-1">
											<div className="flex items-start justify-between gap-2">
												<div className="min-w-0 flex-1">
													<p className="font-medium text-sm">{actionName}</p>
													<p className="truncate text-muted-foreground text-xs">
														{event.alert.alertname}
													</p>
													{metadataSnippet && (
														<p className="mt-1 text-muted-foreground text-xs">
															{metadataSnippet}
														</p>
													)}
												</div>
												<div className="shrink-0 text-right">
													<p className="text-muted-foreground text-xs">
														{formatDistanceToNow(new Date(event.createdAt), {
															addSuffix: true,
														})}
													</p>
													<Badge
														className="mt-1"
														variant={
															event.alert.severity === "critical"
																? "destructive"
																: event.alert.severity === "high"
																	? "default"
																	: "secondary"
														}
													>
														{event.alert.severity}
													</Badge>
												</div>
											</div>
											{event.actor && (
												<p className="mt-1 text-muted-foreground text-xs">
													by {event.actor.name}
												</p>
											)}
										</div>
									</div>
								);
							})}

							{hasNextPage && (
								<div className="pt-4 text-center">
									<Button
										disabled={isFetchingNextPage}
										onClick={() => fetchNextPage()}
										size="sm"
										variant="outline"
									>
										{isFetchingNextPage ? (
											<>
												<Loader2 className="size-4 animate-spin" />
												Loading...
											</>
										) : (
											"Load more"
										)}
									</Button>
								</div>
							)}
						</div>
					)}
				</ScrollArea>
			</SheetContent>
		</Sheet>
	);
}
