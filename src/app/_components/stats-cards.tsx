"use client";

import {
	AlertTriangle,
	CheckCircle,
	Send,
	Target,
	XCircle,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface StatsCardsProps {
	alertsCount: number;
	targetsCount: number;
	sentCount: number;
	failedCount: number;
	isLoading?: boolean;
}

export function StatsCards({
	alertsCount,
	targetsCount,
	sentCount,
	failedCount,
	isLoading,
}: StatsCardsProps) {
	if (isLoading) {
		return (
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				{[...Array(4)].map((_, i) => (
					<Card
						// biome-ignore lint/suspicious/noArrayIndexKey: Loading skeleton placeholders
						key={i}
					>
						<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
							<Skeleton className="h-4 w-24" />
							<Skeleton className="h-4 w-4" />
						</CardHeader>
						<CardContent>
							<Skeleton className="h-8 w-16" />
							<Skeleton className="mt-1 h-3 w-32" />
						</CardContent>
					</Card>
				))}
			</div>
		);
	}

	const totalDeliveries = sentCount + failedCount;
	const successRate =
		totalDeliveries > 0 ? Math.round((sentCount / totalDeliveries) * 100) : 0;

	return (
		<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
			<Card>
				<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
					<CardTitle className="font-medium text-sm">Total Alerts</CardTitle>
					<AlertTriangle className="h-4 w-4 text-muted-foreground" />
				</CardHeader>
				<CardContent>
					<div className="font-bold text-2xl">{alertsCount}</div>
					<p className="text-muted-foreground text-xs">
						Active incident alerts
					</p>
				</CardContent>
			</Card>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
					<CardTitle className="font-medium text-sm">Active Targets</CardTitle>
					<Target className="h-4 w-4 text-muted-foreground" />
				</CardHeader>
				<CardContent>
					<div className="font-bold text-2xl">{targetsCount}</div>
					<p className="text-muted-foreground text-xs">
						Notification endpoints
					</p>
				</CardContent>
			</Card>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
					<CardTitle className="font-medium text-sm">Sent</CardTitle>
					<CheckCircle className="h-4 w-4 text-status-success" />
				</CardHeader>
				<CardContent>
					<div className="font-bold text-2xl">{sentCount}</div>
					<p className="text-muted-foreground text-xs">
						Successfully delivered
					</p>
				</CardContent>
			</Card>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
					<CardTitle className="font-medium text-sm">Success Rate</CardTitle>
					{successRate >= 90 ? (
						<CheckCircle className="h-4 w-4 text-status-success" />
					) : successRate >= 70 ? (
						<Send className="h-4 w-4 text-status-pending" />
					) : (
						<XCircle className="h-4 w-4 text-status-error" />
					)}
				</CardHeader>
				<CardContent>
					<div className="font-bold text-2xl">{successRate}%</div>
					<p className="text-muted-foreground text-xs">
						{failedCount > 0
							? `${failedCount} failed`
							: "All deliveries successful"}
					</p>
				</CardContent>
			</Card>
		</div>
	);
}
