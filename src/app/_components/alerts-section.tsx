"use client";

import { MoreHorizontal, Plus, Send } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/trpc/react";

const severityOptions = ["info", "low", "medium", "high", "critical"] as const;

const severityColors: Record<(typeof severityOptions)[number], string> = {
	info: "bg-blue-500/20 text-blue-700 border-blue-500/30",
	low: "bg-severity-low/20 text-severity-low-foreground border-severity-low/30",
	medium:
		"bg-severity-medium/20 text-severity-medium-foreground border-severity-medium/30",
	high: "bg-severity-high/20 text-severity-high-foreground border-severity-high/30",
	critical:
		"bg-severity-critical/20 text-severity-critical-foreground border-severity-critical/30",
};

const severityDescriptions: Record<(typeof severityOptions)[number], string> = {
	info: "Informational, no action needed",
	low: "Minor issue, no immediate action needed",
	medium: "Moderate issue, should be addressed soon",
	high: "Serious issue, requires prompt attention",
	critical: "Emergency, immediate action required",
};

interface AlertsSectionProps {
	organizationId: string;
	onSelectAlert?: (alertId: string) => void;
}

export function AlertsSection({
	organizationId,
	onSelectAlert,
}: AlertsSectionProps) {
	const alertsQuery = api.alert.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const sendAlert = api.delivery.send.useMutation({
		onSuccess: () => {
			toast.success("Alert sent to all targets");
		},
		onError: () => {
			toast.error("Failed to send alert");
		},
	});

	const handleSendAlert = (alertId: string) => {
		sendAlert.mutate({ organizationId, alertId });
		onSelectAlert?.(alertId);
	};

	const alertRows = alertsQuery.data ?? [];
	const displayedAlerts = alertRows.slice(0, 5);

	return (
		<Card id="alerts">
			<Tabs className="space-y-4" defaultValue="all">
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle className="flex items-center gap-2">
						Alerts
						<Badge className="ml-2" variant="secondary">
							{alertRows.length}
						</Badge>
					</CardTitle>
					<TabsList>
						<TabsTrigger value="all">All Alerts</TabsTrigger>
						<TabsTrigger value="create">
							<Plus className="mr-1 h-4 w-4" />
							Create
						</TabsTrigger>
					</TabsList>
				</CardHeader>
				<CardContent>
					<TabsContent className="space-y-4" value="all">
						{alertsQuery.isPending ? (
							<div className="space-y-2">
								{[...Array(3)].map((_, i) => (
									<Skeleton
										className="h-12 w-full"
										// biome-ignore lint/suspicious/noArrayIndexKey: Loading skeleton placeholders
										key={i}
									/>
								))}
							</div>
						) : alertRows.length === 0 ? (
							<div className="flex flex-col items-center justify-center py-8 text-center">
								<p className="text-muted-foreground">No alerts yet.</p>
								<p className="text-muted-foreground text-sm">
									Create your first alert to get started.
								</p>
							</div>
						) : (
							<>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Title</TableHead>
											<TableHead>Severity</TableHead>
											<TableHead>Created</TableHead>
											<TableHead className="w-[100px]">Actions</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{displayedAlerts.map(
											(alert: (typeof displayedAlerts)[number]) => (
												<TableRow key={alert.id}>
													<TableCell className="font-medium">
														{alert.alertname}
													</TableCell>
													<TableCell>
														<Tooltip>
															<TooltipTrigger asChild>
																<Badge
																	className={
																		severityColors[
																			alert.severity as keyof typeof severityColors
																		]
																	}
																	variant="outline"
																>
																	{alert.severity}
																</Badge>
															</TooltipTrigger>
															<TooltipContent>
																{
																	severityDescriptions[
																		alert.severity as keyof typeof severityDescriptions
																	]
																}
															</TooltipContent>
														</Tooltip>
													</TableCell>
													<TableCell className="text-muted-foreground">
														{new Date(alert.createdAt).toLocaleDateString()}
													</TableCell>
													<TableCell>
														<DropdownMenu>
															<DropdownMenuTrigger asChild>
																<Button size="icon-sm" variant="ghost">
																	<MoreHorizontal className="h-4 w-4" />
																	<span className="sr-only">Actions</span>
																</Button>
															</DropdownMenuTrigger>
															<DropdownMenuContent align="end">
																<DropdownMenuItem
																	onClick={() => handleSendAlert(alert.id)}
																>
																	<Send className="mr-2 h-4 w-4" />
																	Send alert
																</DropdownMenuItem>
																<DropdownMenuItem
																	onClick={() => onSelectAlert?.(alert.id)}
																>
																	View deliveries
																</DropdownMenuItem>
															</DropdownMenuContent>
														</DropdownMenu>
													</TableCell>
												</TableRow>
											),
										)}
									</TableBody>
								</Table>
								{alertRows.length > 5 && (
									<div className="flex justify-center border-t pt-3">
										<Link
											className="text-muted-foreground text-sm transition-colors hover:text-foreground"
											href="/dashboard/alerts"
										>
											View all {alertRows.length} alerts
										</Link>
									</div>
								)}
							</>
						)}
					</TabsContent>

					<TabsContent className="space-y-4" value="create">
						<div className="flex flex-col items-center justify-center py-12 text-center">
							<p className="font-medium text-lg text-muted-foreground">
								Alerts are created via webhook integrations
							</p>
							<p className="mt-2 text-muted-foreground text-sm">
								Configure Grafana or generic webhook integrations to send alerts
								to this system.
							</p>
						</div>
					</TabsContent>
				</CardContent>
			</Tabs>
		</Card>
	);
}
