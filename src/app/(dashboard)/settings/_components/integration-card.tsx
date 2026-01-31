"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
	Copy,
	MoreVertical,
	RefreshCw,
	Trash2,
	Activity,
	Webhook,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardHeader,
	CardTitle,
	CardDescription,
	CardContent,
	CardFooter,
} from "@/components/ui/card";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface IntegrationCardProps {
	integration: {
		id: string;
		name: string;
		type: "grafana" | "generic";
		webhookUrl: string;
		apiKeyPrefix: string;
		isEnabled: boolean;
		createdAt: Date;
		alertStats: {
			total: number;
			today: number;
			week: number;
			month: number;
		};
	};
	organizationId: string;
	onDeleted: () => void;
}

function truncateUrl(url: string): string {
	if (url.length <= 40) return url;
	return `${url.slice(0, 20)}...${url.slice(-10)}`;
}

function getTypeBadgeStyles(type: "grafana" | "generic"): string {
	if (type === "grafana") {
		return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800";
	}
	return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800";
}

export function IntegrationCard({
	integration,
	organizationId,
	onDeleted,
}: IntegrationCardProps) {
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [regenerateDialogOpen, setRegenerateDialogOpen] = useState(false);

	const fullUrl =
		typeof window !== "undefined"
			? `${window.location.origin}${integration.webhookUrl}`
			: integration.webhookUrl;

	const regenerateMutation = api.integrations.regenerateKey.useMutation({
		onSuccess: (data) => {
			toast.success(
				`New API key: ${data.apiKey}. Save this - it cannot be retrieved again.`,
				{ duration: 15000 },
			);
		},
		onError: (err) => {
			toast.error(err.message);
		},
	});

	const deleteMutation = api.integrations.delete.useMutation({
		onSuccess: () => {
			toast.success("Integration deleted");
			onDeleted();
		},
		onError: (err) => {
			toast.error(err.message);
		},
	});

	const handleCopyToClipboard = async () => {
		try {
			await navigator.clipboard.writeText(fullUrl);
			toast.success("Webhook URL copied");
		} catch {
			toast.error("Failed to copy URL");
		}
	};

	const handleRegenerate = () => {
		regenerateMutation.mutate({
			organizationId,
			id: integration.id,
		});
		setRegenerateDialogOpen(false);
	};

	const handleDelete = () => {
		deleteMutation.mutate({
			organizationId,
			id: integration.id,
		});
		setDeleteDialogOpen(false);
	};

	const { alertStats } = integration;
	const hasRecentActivity = alertStats.today > 0 || alertStats.week > 0;

	return (
		<>
			<Card>
				<CardHeader>
					<div className="flex items-start justify-between">
						<div className="flex items-center gap-2">
							<Webhook className="size-5 text-muted-foreground" />
							<Badge
								variant="outline"
								className={getTypeBadgeStyles(integration.type)}
							>
								{integration.type === "grafana" ? "Grafana" : "Generic"}
							</Badge>
						</div>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="ghost" size="icon-sm">
									<MoreVertical className="size-4" />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuItem
									onClick={() => setRegenerateDialogOpen(true)}
								>
									<RefreshCw className="size-4" />
									Regenerate API Key
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem
									variant="destructive"
									onClick={() => setDeleteDialogOpen(true)}
								>
									<Trash2 className="size-4" />
									Delete
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
					<CardTitle className="mt-2">{integration.name}</CardTitle>
					<CardDescription>
						Created{" "}
						{formatDistanceToNow(new Date(integration.createdAt), {
							addSuffix: true,
						})}
					</CardDescription>
				</CardHeader>

				<CardContent className="space-y-4">
					<div className="flex items-center gap-2 text-sm text-muted-foreground">
						<Activity className="size-4" />
						{hasRecentActivity ? (
							<span>
								{alertStats.today} today / {alertStats.week} this week
							</span>
						) : (
							<span>{alertStats.total} alerts total</span>
						)}
					</div>

					<div className="space-y-1">
						<p className="text-sm font-medium">Webhook URL</p>
						<div className="flex items-center gap-2">
							<code className="flex-1 truncate rounded bg-muted px-2 py-1 text-xs font-mono">
								{truncateUrl(fullUrl)}
							</code>
							<Button
								variant="ghost"
								size="icon-sm"
								onClick={handleCopyToClipboard}
								title="Copy webhook URL"
							>
								<Copy className="size-4" />
							</Button>
						</div>
					</div>

					<div className="space-y-1">
						<p className="text-sm font-medium">API Key Prefix</p>
						<code className="block rounded bg-muted px-2 py-1 text-xs font-mono">
							{integration.apiKeyPrefix}...
						</code>
					</div>
				</CardContent>

				<CardFooter>
					<Button
						variant="outline"
						size="sm"
						onClick={() => toast.info("Test webhooks coming soon")}
					>
						Test
					</Button>
				</CardFooter>
			</Card>

			<AlertDialog open={regenerateDialogOpen} onOpenChange={setRegenerateDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Regenerate API Key</AlertDialogTitle>
						<AlertDialogDescription>
							This will invalidate the current API key immediately. Any
							services using the old key will stop working. Are you sure?
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleRegenerate}
							disabled={regenerateMutation.isPending}
						>
							{regenerateMutation.isPending ? "Regenerating..." : "Regenerate"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete Integration</AlertDialogTitle>
						<AlertDialogDescription>
							This will permanently delete &quot;{integration.name}&quot;.
							Alerts sent to this webhook will no longer be received.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleDelete}
							disabled={deleteMutation.isPending}
							className="bg-destructive text-white hover:bg-destructive/90"
						>
							{deleteMutation.isPending ? "Deleting..." : "Delete"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
