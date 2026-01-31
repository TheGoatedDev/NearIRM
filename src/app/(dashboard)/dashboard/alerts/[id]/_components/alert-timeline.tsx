"use client";

import { formatDistanceToNow } from "date-fns";
import {
	AlertCircle,
	Bell,
	CheckCircle,
	Clock,
	MessageSquare,
	UserCheck,
	Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TimelineEventType =
	| "created"
	| "acknowledged"
	| "resolved"
	| "notification"
	| "escalation"
	| "comment"
	| "default";

export interface TimelineEvent {
	id: string;
	type: TimelineEventType;
	title: string;
	description?: string;
	timestamp: Date;
	actorName?: string;
}

interface AlertTimelineProps {
	events: TimelineEvent[];
}

const eventConfig: Record<
	TimelineEventType,
	{
		icon: typeof AlertCircle;
		bgColor: string;
		borderColor: string;
		iconColor: string;
	}
> = {
	created: {
		icon: Zap,
		bgColor: "bg-red-100 dark:bg-red-950",
		borderColor: "border-red-500",
		iconColor: "text-red-600 dark:text-red-400",
	},
	acknowledged: {
		icon: UserCheck,
		bgColor: "bg-amber-100 dark:bg-amber-950",
		borderColor: "border-amber-500",
		iconColor: "text-amber-600 dark:text-amber-400",
	},
	resolved: {
		icon: CheckCircle,
		bgColor: "bg-green-100 dark:bg-green-950",
		borderColor: "border-green-500",
		iconColor: "text-green-600 dark:text-green-400",
	},
	notification: {
		icon: Bell,
		bgColor: "bg-blue-100 dark:bg-blue-950",
		borderColor: "border-blue-500",
		iconColor: "text-blue-600 dark:text-blue-400",
	},
	escalation: {
		icon: Clock,
		bgColor: "bg-purple-100 dark:bg-purple-950",
		borderColor: "border-purple-500",
		iconColor: "text-purple-600 dark:text-purple-400",
	},
	comment: {
		icon: MessageSquare,
		bgColor: "bg-gray-100 dark:bg-gray-900",
		borderColor: "border-gray-400",
		iconColor: "text-gray-600 dark:text-gray-400",
	},
	default: {
		icon: AlertCircle,
		bgColor: "bg-gray-100 dark:bg-gray-900",
		borderColor: "border-gray-400",
		iconColor: "text-gray-600 dark:text-gray-400",
	},
};

function mapActionToEventType(action: string): TimelineEventType {
	const lowerAction = action.toLowerCase();
	if (lowerAction.includes("acknowledged") || lowerAction.includes("ack")) {
		return "acknowledged";
	}
	if (lowerAction.includes("resolved") || lowerAction.includes("resolve")) {
		return "resolved";
	}
	if (
		lowerAction.includes("notification") ||
		lowerAction.includes("notified")
	) {
		return "notification";
	}
	if (lowerAction.includes("escalat")) {
		return "escalation";
	}
	if (lowerAction.includes("comment")) {
		return "comment";
	}
	if (lowerAction.includes("created") || lowerAction.includes("fired")) {
		return "created";
	}
	return "default";
}

function formatActionTitle(action: string): string {
	// Make action strings human-readable
	return action
		.replace(/_/g, " ")
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/\b\w/g, (l) => l.toUpperCase());
}

export function AlertTimeline({ events }: AlertTimelineProps) {
	if (events.length === 0) {
		return (
			<div className="py-8 text-center text-muted-foreground">
				No timeline events to display.
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			{events.map((event, index) => {
				const config = eventConfig[event.type];
				const Icon = config.icon;
				const isLast = index === events.length - 1;

				return (
					<div className="relative flex gap-4" key={event.id}>
						{/* Icon circle with connecting line */}
						<div className="flex flex-col items-center">
							<div
								className={cn(
									"flex size-10 items-center justify-center rounded-full border-2",
									config.bgColor,
									config.borderColor,
								)}
							>
								<Icon className={cn("size-5", config.iconColor)} />
							</div>
							{/* Vertical line (except for last item) */}
							{!isLast && <div className="mt-2 w-0.5 flex-1 bg-border" />}
						</div>

						{/* Content */}
						<div className={cn("flex-1 pb-4", isLast && "pb-0")}>
							<p className="font-medium">{event.title}</p>
							<p className="text-muted-foreground text-sm">
								{formatDistanceToNow(event.timestamp, { addSuffix: true })}
							</p>
							{event.description && (
								<p className="mt-1 text-muted-foreground text-sm">
									{event.description}
								</p>
							)}
							{event.actorName && (
								<p className="mt-1 text-muted-foreground text-sm">
									by {event.actorName}
								</p>
							)}
						</div>
					</div>
				);
			})}
		</div>
	);
}

export { mapActionToEventType, formatActionTitle };
