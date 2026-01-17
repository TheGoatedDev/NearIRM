"use client";

import { MoreHorizontal, Plus, Send } from "lucide-react";
import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/trpc/react";

const severityOptions = ["low", "medium", "high", "critical"] as const;

const severityColors: Record<(typeof severityOptions)[number], string> = {
	low: "bg-severity-low/20 text-severity-low-foreground border-severity-low/30",
	medium:
		"bg-severity-medium/20 text-severity-medium-foreground border-severity-medium/30",
	high: "bg-severity-high/20 text-severity-high-foreground border-severity-high/30",
	critical:
		"bg-severity-critical/20 text-severity-critical-foreground border-severity-critical/30",
};

const severityDescriptions: Record<(typeof severityOptions)[number], string> = {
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
	const [alertTitle, setAlertTitle] = useState("");
	const [alertBody, setAlertBody] = useState("");
	const [alertSeverity, setAlertSeverity] =
		useState<(typeof severityOptions)[number]>("low");

	const alertsQuery = api.alert.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const createAlert = api.alert.create.useMutation({
		onSuccess: async () => {
			await alertsQuery.refetch();
			setAlertTitle("");
			setAlertBody("");
			toast.success("Alert created successfully");
		},
		onError: () => {
			toast.error("Failed to create alert");
		},
	});

	const sendAlert = api.delivery.send.useMutation({
		onSuccess: () => {
			toast.success("Alert sent to all targets");
		},
		onError: () => {
			toast.error("Failed to send alert");
		},
	});

	const handleCreateAlert = () => {
		if (!organizationId || !alertTitle || !alertBody) return;
		createAlert.mutate({
			organizationId,
			title: alertTitle,
			body: alertBody,
			severity: alertSeverity,
		});
	};

	const handleSendAlert = (alertId: string) => {
		sendAlert.mutate({ organizationId, alertId });
		onSelectAlert?.(alertId);
	};

	const alertRows = alertsQuery.data ?? [];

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
									<Skeleton className="h-12 w-full" key={i} />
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
									{alertRows.map((alert) => (
										<TableRow key={alert.id}>
											<TableCell className="font-medium">
												{alert.title}
											</TableCell>
											<TableCell>
												<Tooltip>
													<TooltipTrigger asChild>
														<Badge
															className={severityColors[alert.severity]}
															variant="outline"
														>
															{alert.severity}
														</Badge>
													</TooltipTrigger>
													<TooltipContent>
														{severityDescriptions[alert.severity]}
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
									))}
								</TableBody>
							</Table>
						)}
					</TabsContent>

					<TabsContent className="space-y-4" value="create">
						<div className="grid gap-4 md:grid-cols-2">
							<div className="space-y-2">
								<Label htmlFor="alert-title">Title</Label>
								<Input
									id="alert-title"
									onChange={(e) => setAlertTitle(e.target.value)}
									placeholder="Database latency spike"
									value={alertTitle}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="alert-severity">Severity</Label>
								<Select
									onValueChange={(value) =>
										setAlertSeverity(value as (typeof severityOptions)[number])
									}
									value={alertSeverity}
								>
									<SelectTrigger id="alert-severity">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{severityOptions.map((severity) => (
											<SelectItem key={severity} value={severity}>
												<div className="flex items-center gap-2">
													<span
														className={`h-2 w-2 rounded-full ${
															severity === "low"
																? "bg-severity-low"
																: severity === "medium"
																	? "bg-severity-medium"
																	: severity === "high"
																		? "bg-severity-high"
																		: "bg-severity-critical"
														}`}
													/>
													{severity}
												</div>
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>
						<div className="space-y-2">
							<Label htmlFor="alert-body">Body</Label>
							<Textarea
								id="alert-body"
								onChange={(e) => setAlertBody(e.target.value)}
								placeholder="Describe the incident..."
								rows={4}
								value={alertBody}
							/>
						</div>
						<Button
							disabled={
								!organizationId ||
								!alertTitle ||
								!alertBody ||
								createAlert.isPending
							}
							onClick={handleCreateAlert}
						>
							{createAlert.isPending ? "Creating..." : "Create alert"}
						</Button>
					</TabsContent>
				</CardContent>
			</Tabs>
		</Card>
	);
}
