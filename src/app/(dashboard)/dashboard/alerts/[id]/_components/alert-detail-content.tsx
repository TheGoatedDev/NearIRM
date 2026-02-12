"use client";

import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { usePageHeader } from "../../../../_components/page-header-context";
import { SeverityBadge } from "../../_components/severity-badge";
import { StatusDot } from "../../_components/status-dot";
import { AlertActions } from "./alert-actions";
import {
	AlertTimeline,
	formatActionTitle,
	mapActionToEventType,
	type TimelineEvent,
} from "./alert-timeline";

interface AlertDetailContentProps {
	alertId: string;
}

/**
 * Card to display the current on-call team for a schedule
 */
function CurrentOnCallCard({
	scheduleId,
	organizationId,
}: {
	scheduleId: string;
	organizationId: string;
}) {
	const { data: onCallTeamId, isPending: onCallPending } =
		api.schedules.getCurrentOnCall.useQuery(
			{ scheduleId, organizationId },
			{ enabled: Boolean(scheduleId) && Boolean(organizationId) },
		);

	const { data: teams } = api.teams.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const teamName = teams?.find(
		(t: { id: string; name: string }) => t.id === onCallTeamId,
	)?.name;

	// Don't render if loading or no on-call team
	if (onCallPending) {
		return (
			<Card>
				<CardHeader>
					<CardTitle>Current On-Call</CardTitle>
				</CardHeader>
				<CardContent>
					<Skeleton className="h-5 w-32" />
				</CardContent>
			</Card>
		);
	}

	if (!onCallTeamId) return null;

	return (
		<Card>
			<CardHeader>
				<CardTitle>Current On-Call</CardTitle>
			</CardHeader>
			<CardContent>
				<p className="font-medium">{teamName ?? "Unknown team"}</p>
				<p className="mt-1 text-muted-foreground text-sm">
					From schedule rotation
				</p>
			</CardContent>
		</Card>
	);
}

export function AlertDetailContent({ alertId }: AlertDetailContentProps) {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const { setHeader } = usePageHeader();

	const organizationId = activeOrganization?.id ?? "";

	const {
		data: alert,
		isPending: alertPending,
		error: alertError,
	} = api.alert.get.useQuery(
		{ id: alertId, organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const { data: auditLog, isPending: auditLogPending } =
		api.alert.getAuditLog.useQuery(
			{ alertId, organizationId },
			{ enabled: Boolean(organizationId) && Boolean(alert) },
		);

	// Build timeline events from alert and audit log
	const timelineEvents = useMemo<TimelineEvent[]>(() => {
		if (!alert) return [];

		const events: TimelineEvent[] = [];

		// Add created event from alert's firstSeenAt
		events.push({
			id: "created",
			type: "created",
			title: "Alert Fired",
			description: `Source: ${alert.source}`,
			timestamp: new Date(alert.firstSeenAt),
		});

		// Add audit log entries
		if (auditLog) {
			for (const entry of auditLog) {
				// Parse metadata if it exists
				let description: string | undefined;
				if (entry.metadata) {
					try {
						const meta = JSON.parse(entry.metadata) as Record<string, unknown>;
						if (typeof meta.comment === "string" && meta.comment) {
							description = meta.comment;
						} else if (typeof meta.reason === "string" && meta.reason) {
							description = meta.reason;
						}
					} catch {
						// Ignore parse errors
					}
				}

				events.push({
					id: entry.id,
					type: mapActionToEventType(entry.action),
					title: formatActionTitle(entry.action),
					description,
					timestamp: new Date(entry.createdAt),
					actorName: entry.actor?.name ?? entry.actor?.email,
				});
			}
		}

		// Sort by timestamp descending (newest first)
		events.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

		return events;
	}, [alert, auditLog]);

	// Update page header when alert data loads
	useEffect(() => {
		if (alert) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Alerts", href: "/dashboard/alerts" },
					{ label: alert.alertname },
				],
				title: alert.alertname,
			});
		} else if (alertPending) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Alerts", href: "/dashboard/alerts" },
				],
				title: "Loading...",
			});
		}
	}, [alert, alertPending, setHeader]);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Please select an organization from the sidebar.
					</p>
				</div>
			</div>
		);
	}

	// Loading state
	if (alertPending) {
		return (
			<div className="flex flex-col gap-6">
				<div className="flex items-start justify-between">
					<div className="space-y-2">
						<Skeleton className="h-6 w-32" />
						<Skeleton className="h-4 w-48" />
					</div>
					<Skeleton className="h-10 w-32" />
				</div>
				<div className="grid gap-4 md:grid-cols-2">
					<Skeleton className="h-32" />
					<Skeleton className="h-32" />
				</div>
				<Skeleton className="h-48" />
				<Skeleton className="h-64" />
			</div>
		);
	}

	// Not found or error
	if (!alert || alertError) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">Alert not found</h2>
					<p className="mt-2 mb-4 text-muted-foreground">
						The alert you are looking for does not exist.
					</p>
					<Button asChild>
						<Link href="/dashboard/alerts">Back to Alerts</Link>
					</Button>
				</div>
			</div>
		);
	}

	// Parse labels safely
	const labels =
		typeof alert.labels === "object" && alert.labels !== null
			? (alert.labels as Record<string, string>)
			: {};

	// Extract matched policy and escalation from alert data
	const matchedEscalation = alert.escalations?.[0];
	const matchedPolicy = matchedEscalation?.policy;

	// Find the first escalation step with a schedule target
	const scheduleStep = matchedPolicy?.escalationSteps?.find(
		(step: { targetScheduleId?: string | null }) => step.targetScheduleId,
	);
	const scheduleId = scheduleStep?.targetScheduleId;

	return (
		<div className="space-y-6">
			{/* Header with status and actions */}
			<div className="flex items-start justify-between">
				<div>
					<div className="flex items-center gap-3">
						<StatusDot state={alert.state} />
						<SeverityBadge severity={alert.severity} />
					</div>
					<p className="mt-2 text-muted-foreground">
						First seen{" "}
						{formatDistanceToNow(new Date(alert.firstSeenAt), {
							addSuffix: true,
						})}
					</p>
					{alert.occurrenceCount > 1 && (
						<p className="text-muted-foreground text-sm">
							{alert.occurrenceCount} occurrences
						</p>
					)}
				</div>
				<AlertActions
					alertId={alertId}
					currentState={alert.state}
					organizationId={organizationId}
				/>
			</div>

			{/* Context cards */}
			<div className="grid gap-4 md:grid-cols-2">
				<Card>
					<CardHeader>
						<CardTitle>Source</CardTitle>
					</CardHeader>
					<CardContent>
						<p className="font-mono text-sm">{alert.source}</p>
						<p className="mt-2 text-muted-foreground text-sm">
							Integration: {alert.integrationId}
						</p>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle>Labels</CardTitle>
					</CardHeader>
					<CardContent>
						{Object.keys(labels).length > 0 ? (
							<div className="space-y-1">
								{Object.entries(labels).map(([key, value]) => (
									<div className="flex gap-2" key={key}>
										<span className="font-mono text-muted-foreground text-sm">
											{key}:
										</span>
										<span className="font-mono text-sm">{String(value)}</span>
									</div>
								))}
							</div>
						) : (
							<p className="text-muted-foreground text-sm">No labels</p>
						)}
					</CardContent>
				</Card>

				{/* Matched Policy card */}
				{matchedPolicy && (
					<Card>
						<CardHeader>
							<CardTitle>Matched Policy</CardTitle>
						</CardHeader>
						<CardContent>
							<Link
								className="font-medium text-primary hover:underline"
								href={`/dashboard/policies/${matchedPolicy.id}`}
							>
								{matchedPolicy.name}
							</Link>
							{matchedEscalation && (
								<p className="mt-2 text-muted-foreground text-sm">
									Escalation status: {matchedEscalation.escalationStatus}
								</p>
							)}
						</CardContent>
					</Card>
				)}

				{/* Current On-Call card */}
				{scheduleId && (
					<CurrentOnCallCard
						organizationId={organizationId}
						scheduleId={scheduleId}
					/>
				)}
			</div>

			{/* Annotations card (if present) */}
			{alert.annotations &&
				Object.keys(alert.annotations as object).length > 0 && (
					<Card>
						<CardHeader>
							<CardTitle>Annotations</CardTitle>
						</CardHeader>
						<CardContent>
							<div className="space-y-2">
								{Object.entries(
									alert.annotations as Record<string, string>,
								).map(([key, value]) => (
									<div key={key}>
										<p className="font-medium text-muted-foreground text-sm">
											{key}
										</p>
										<p className="text-sm">{String(value)}</p>
									</div>
								))}
							</div>
						</CardContent>
					</Card>
				)}

			{/* Raw payload (if present) */}
			{alert.rawPayload && (
				<Card>
					<CardHeader>
						<CardTitle>Raw Payload</CardTitle>
					</CardHeader>
					<CardContent>
						<pre className="max-h-96 overflow-auto rounded-md bg-muted p-4 text-sm">
							{JSON.stringify(alert.rawPayload, null, 2)}
						</pre>
					</CardContent>
				</Card>
			)}

			{/* Timeline */}
			<Card>
				<CardHeader>
					<CardTitle>Timeline</CardTitle>
				</CardHeader>
				<CardContent>
					{auditLogPending ? (
						<div className="space-y-4">
							<Skeleton className="h-16" />
							<Skeleton className="h-16" />
						</div>
					) : (
						<AlertTimeline events={timelineEvents} />
					)}
				</CardContent>
			</Card>
		</div>
	);
}
