"use client";

import { formatDistanceToNow } from "date-fns";
import { Calendar, Clock, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

interface OnCallWidgetProps {
	organizationId: string;
}

export function OnCallWidget({ organizationId }: OnCallWidgetProps) {
	const [countdown, setCountdown] = useState("");

	// Fetch schedules list to get primary (first active) schedule
	const schedulesQuery = api.schedules.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const primarySchedule = schedulesQuery.data?.[0];

	// Fetch full schedule details (includes layers and teams)
	const scheduleDetailQuery = api.schedules.get.useQuery(
		{ organizationId, scheduleId: primarySchedule?.id ?? "" },
		{ enabled: Boolean(primarySchedule?.id) },
	);

	// Fetch current on-call team for primary schedule
	const onCallQuery = api.schedules.getCurrentOnCall.useQuery(
		{ organizationId, scheduleId: primarySchedule?.id ?? "" },
		{ enabled: Boolean(primarySchedule?.id) },
	);

	// Fetch team members for the current on-call team
	const teamId = onCallQuery.data ?? "";
	const teamMembersQuery = api.teams.getMembers.useQuery(
		{ organizationId, teamId },
		{ enabled: Boolean(teamId) },
	);

	// Fetch team details for name
	const teamQuery = api.teams.get.useQuery(
		{ organizationId, teamId },
		{ enabled: Boolean(teamId) },
	);

	// Calculate countdown to next rotation
	useEffect(() => {
		if (!scheduleDetailQuery.data?.layers?.[0]) return;

		const layer = scheduleDetailQuery.data.layers[0];
		const _scheduleTimezone = scheduleDetailQuery.data.timezone;

		const updateCountdown = () => {
			const now = new Date();

			// Calculate next rotation based on schedule
			const rotationStartDate = new Date(layer.rotationStartDate);
			const rotationLengthSeconds = layer.rotationLengthSeconds;
			const rotationLengthMs = rotationLengthSeconds * 1000;

			// Calculate how many milliseconds have elapsed since rotation start
			const elapsedMs = now.getTime() - rotationStartDate.getTime();

			if (elapsedMs < 0) {
				// Rotation hasn't started yet
				setCountdown(
					formatDistanceToNow(rotationStartDate, { addSuffix: true }),
				);
				return;
			}

			// Calculate position in current rotation cycle
			const msIntoCurrentRotation = elapsedMs % rotationLengthMs;
			const msUntilNextRotation = rotationLengthMs - msIntoCurrentRotation;

			const nextRotation = new Date(now.getTime() + msUntilNextRotation);
			setCountdown(formatDistanceToNow(nextRotation, { addSuffix: true }));
		};

		updateCountdown();
		const interval = setInterval(updateCountdown, 60000); // Update every minute

		return () => clearInterval(interval);
	}, [scheduleDetailQuery.data]);

	// Loading state
	if (schedulesQuery.isPending) {
		return (
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Users className="size-5" />
						On-Call Now
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					<Skeleton className="h-6 w-32" />
					<div className="flex -space-x-2">
						<Skeleton className="size-8 rounded-full" />
						<Skeleton className="size-8 rounded-full" />
						<Skeleton className="size-8 rounded-full" />
					</div>
					<Skeleton className="h-4 w-24" />
				</CardContent>
				<CardFooter>
					<Skeleton className="h-9 w-full" />
				</CardFooter>
			</Card>
		);
	}

	// Empty state - no schedules
	if (!primarySchedule) {
		return (
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Users className="size-5" />
						On-Call Now
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="flex flex-col items-center justify-center py-4 text-center">
						<Calendar className="mb-3 size-10 text-muted-foreground" />
						<p className="text-muted-foreground text-sm">
							No schedules configured
						</p>
						<p className="mt-1 text-muted-foreground text-xs">
							Create a schedule to see on-call status
						</p>
					</div>
				</CardContent>
				<CardFooter>
					<Button asChild className="w-full" size="sm" variant="outline">
						<Link href="/dashboard/schedules">Configure Schedules</Link>
					</Button>
				</CardFooter>
			</Card>
		);
	}

	// Error state
	if (onCallQuery.isError) {
		return (
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center justify-between">
						<span className="flex items-center gap-2">
							<Users className="size-5" />
							On-Call Now
						</span>
						<Badge variant="outline">{primarySchedule.name}</Badge>
					</CardTitle>
				</CardHeader>
				<CardContent>
					<p className="text-muted-foreground text-sm">
						Unable to load on-call status
					</p>
				</CardContent>
				<CardFooter>
					<Button asChild className="w-full" size="sm" variant="outline">
						<Link href="/dashboard/schedules">View All Schedules</Link>
					</Button>
				</CardFooter>
			</Card>
		);
	}

	// Loading on-call data
	if (
		onCallQuery.isPending ||
		teamQuery.isPending ||
		teamMembersQuery.isPending
	) {
		return (
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center justify-between">
						<span className="flex items-center gap-2">
							<Users className="size-5" />
							On-Call Now
						</span>
						<Badge variant="outline">{primarySchedule.name}</Badge>
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					<Skeleton className="h-6 w-32" />
					<div className="flex -space-x-2">
						<Skeleton className="size-8 rounded-full" />
						<Skeleton className="size-8 rounded-full" />
					</div>
					<Skeleton className="h-4 w-24" />
				</CardContent>
				<CardFooter>
					<Skeleton className="h-9 w-full" />
				</CardFooter>
			</Card>
		);
	}

	const currentTeam = teamQuery.data;
	const teamMembers = teamMembersQuery.data ?? [];

	// No team resolved (schedule might be empty)
	if (!currentTeam) {
		return (
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center justify-between">
						<span className="flex items-center gap-2">
							<Users className="size-5" />
							On-Call Now
						</span>
						<Badge variant="outline">{primarySchedule.name}</Badge>
					</CardTitle>
				</CardHeader>
				<CardContent>
					<p className="text-muted-foreground text-sm">
						No team currently on-call
					</p>
					<p className="mt-1 text-muted-foreground text-xs">
						Configure rotation teams in the schedule
					</p>
				</CardContent>
				<CardFooter>
					<Button asChild className="w-full" size="sm" variant="outline">
						<Link href={`/dashboard/schedules/${primarySchedule.id}`}>
							Configure Schedule
						</Link>
					</Button>
				</CardFooter>
			</Card>
		);
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center justify-between">
					<span className="flex items-center gap-2">
						<Users className="size-5" />
						On-Call Now
					</span>
					<Badge variant="outline">{primarySchedule.name}</Badge>
				</CardTitle>
			</CardHeader>
			<CardContent>
				{/* Team name */}
				<div className="mb-3 font-semibold text-lg">{currentTeam.name}</div>

				{/* Team member avatars */}
				{teamMembers.length > 0 && (
					<div className="mb-3 flex -space-x-2">
						{teamMembers
							.slice(0, 5)
							.map((member: (typeof teamMembers)[number]) => (
								<Avatar
									className="size-8 border-2 border-background"
									key={member.id}
								>
									<AvatarImage src={member.userImage ?? undefined} />
									<AvatarFallback>
										{(member.userName ?? member.userEmail ?? "?")
											.slice(0, 2)
											.toUpperCase()}
									</AvatarFallback>
								</Avatar>
							))}
						{teamMembers.length > 5 && (
							<div className="flex size-8 items-center justify-center rounded-full border-2 border-background bg-muted font-medium text-xs">
								+{teamMembers.length - 5}
							</div>
						)}
					</div>
				)}

				{/* Member names */}
				<div className="mb-3 text-muted-foreground text-sm">
					{teamMembers
						.slice(0, 3)
						.map((m: (typeof teamMembers)[number]) => m.userName ?? m.userEmail)
						.join(", ")}
					{teamMembers.length > 3 && ` +${teamMembers.length - 3} more`}
				</div>

				{/* Countdown */}
				{countdown && (
					<div className="flex items-center gap-2 text-muted-foreground text-sm">
						<Clock className="size-4" />
						<span>Rotates {countdown}</span>
					</div>
				)}
			</CardContent>
			<CardFooter>
				<Button asChild className="w-full" size="sm" variant="outline">
					<Link href="/dashboard/schedules">View All Schedules</Link>
				</Button>
			</CardFooter>
		</Card>
	);
}
