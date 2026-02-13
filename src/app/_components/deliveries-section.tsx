"use client";

import { CheckCircle, Clock, XCircle } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/trpc/react";

const statusConfig = {
	pending: {
		icon: Clock,
		className:
			"bg-status-pending/20 text-status-pending-foreground border-status-pending/30",
		label: "Pending",
	},
	sent: {
		icon: CheckCircle,
		className:
			"bg-status-success/20 text-status-success-foreground border-status-success/30",
		label: "Sent",
	},
	failed: {
		icon: XCircle,
		className:
			"bg-status-error/20 text-status-error-foreground border-status-error/30",
		label: "Failed",
	},
} as const;

interface DeliveriesSectionProps {
	organizationId: string;
	selectedAlertId: string | null;
	onSelectAlert: (alertId: string | null) => void;
}

export function DeliveriesSection({
	organizationId,
	selectedAlertId,
	onSelectAlert,
}: DeliveriesSectionProps) {
	const alertsQuery = api.alert.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const deliveriesQuery = api.delivery.list.useQuery(
		{
			organizationId,
			alertId: selectedAlertId ?? undefined,
		},
		{ enabled: Boolean(organizationId) },
	);

	const deliveryRows = deliveriesQuery.data ?? [];
	const displayedDeliveries = deliveryRows.slice(0, 5);
	const alertRows = alertsQuery.data ?? [];

	const sentCount = deliveryRows.filter(
		(d: { status: string }) => d.status === "sent",
	).length;
	const failedCount = deliveryRows.filter(
		(d: { status: string }) => d.status === "failed",
	).length;

	return (
		<Card className="flex min-h-0 flex-1 flex-col" id="deliveries">
			<CardHeader className="flex flex-row items-center justify-between">
				<CardTitle className="flex items-center gap-2">
					Deliveries
					{deliveryRows.length > 0 && (
						<Badge className="ml-2" variant="secondary">
							{sentCount} sent / {failedCount} failed
						</Badge>
					)}
				</CardTitle>
				<Select
					onValueChange={(value) =>
						onSelectAlert(value === "all" ? null : value)
					}
					value={selectedAlertId ?? "all"}
				>
					<SelectTrigger className="w-[200px]">
						<SelectValue placeholder="Filter by alert" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All alerts</SelectItem>
						{alertRows.map((alert: (typeof alertRows)[number]) => (
							<SelectItem key={alert.id} value={alert.id}>
								{alert.alertname}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</CardHeader>
			<CardContent className="flex min-h-0 flex-1 flex-col">
				{deliveriesQuery.isPending ? (
					<div className="space-y-2">
						{[...Array(3)].map((_, i) => (
							<Skeleton
								className="h-12 w-full"
								// biome-ignore lint/suspicious/noArrayIndexKey: Loading skeleton placeholders
								key={i}
							/>
						))}
					</div>
				) : deliveryRows.length === 0 ? (
					<div className="flex flex-col items-center justify-center py-8 text-center">
						<p className="text-muted-foreground">No deliveries yet.</p>
						<p className="text-muted-foreground text-sm">
							Send an alert to see delivery status.
						</p>
					</div>
				) : (
					<>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Alert</TableHead>
									<TableHead>Target</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Time</TableHead>
									<TableHead>Error</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{displayedDeliveries.map(
									(delivery: (typeof displayedDeliveries)[number]) => {
										const status =
											statusConfig[
												delivery.status as keyof typeof statusConfig
											];
										const StatusIcon = status?.icon ?? Clock;
										return (
											<TableRow key={delivery.id}>
												<TableCell className="max-w-[150px] truncate font-medium">
													{delivery.alert?.alertname ?? delivery.alertId}
												</TableCell>
												<TableCell className="max-w-[150px] truncate">
													{delivery.target?.name ?? delivery.targetId}
												</TableCell>
												<TableCell>
													<Badge
														className={status?.className}
														variant="outline"
													>
														<StatusIcon className="mr-1 h-3 w-3" />
														{status?.label ?? delivery.status}
													</Badge>
												</TableCell>
												<TableCell className="text-muted-foreground">
													{delivery.sentAt
														? new Date(delivery.sentAt).toLocaleString()
														: new Date(delivery.createdAt).toLocaleString()}
												</TableCell>
												<TableCell>
													{delivery.error ? (
														<Tooltip>
															<TooltipTrigger asChild>
																<span className="block max-w-[150px] cursor-help truncate text-destructive text-sm">
																	{delivery.error}
																</span>
															</TooltipTrigger>
															<TooltipContent className="max-w-[300px]">
																{delivery.error}
															</TooltipContent>
														</Tooltip>
													) : (
														<span className="text-muted-foreground">-</span>
													)}
												</TableCell>
											</TableRow>
										);
									},
								)}
							</TableBody>
						</Table>
						{deliveryRows.length > 5 && (
							<div className="flex justify-center border-t pt-3">
								<Link
									className="text-muted-foreground text-sm transition-colors hover:text-foreground"
									href="/dashboard/alerts"
								>
									View all {deliveryRows.length} deliveries
								</Link>
							</div>
						)}
					</>
				)}
			</CardContent>
		</Card>
	);
}
