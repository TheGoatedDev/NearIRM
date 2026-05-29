"use client";

import {
	Mail,
	MoreHorizontal,
	Plus,
	Slack,
	Smartphone,
	Trash2,
	Webhook,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";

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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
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
import {
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { api } from "@/trpc/react";

const targetTypes = [
	"email",
	"webpush",
	"slack",
	"webhook",
	"pushover",
] as const;
type TargetType = (typeof targetTypes)[number];

const targetTypeIcons: Record<TargetType, typeof Mail> = {
	email: Mail,
	webpush: Mail,
	slack: Slack,
	webhook: Webhook,
	pushover: Smartphone,
};

const targetTypeDescriptions: Record<TargetType, string> = {
	email: "Send alerts via email",
	webpush: "Browser push notifications",
	slack: "Post to Slack channel",
	webhook: "HTTP webhook endpoint",
	pushover: "Pushover mobile push",
};

const toUint8Array = (base64String: string) => {
	const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
	const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
	const rawData = atob(base64);
	const outputArray = new Uint8Array(rawData.length);
	for (let i = 0; i < rawData.length; i += 1) {
		outputArray[i] = rawData.charCodeAt(i);
	}
	return outputArray;
};

interface TargetsSectionProps {
	organizationId: string;
}

export function TargetsSection({ organizationId }: TargetsSectionProps) {
	const [dialogOpen, setDialogOpen] = useState(false);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [targetToDelete, setTargetToDelete] = useState<{
		id: string;
		name: string;
	} | null>(null);

	const [targetName, setTargetName] = useState("");
	const [targetType, setTargetType] = useState<TargetType>("email");
	const [targetValue, setTargetValue] = useState("");
	const [pushoverUserKey, setPushoverUserKey] = useState("");

	const targetsQuery = api.target.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const createTarget = api.target.create.useMutation({
		onSuccess: async () => {
			await targetsQuery.refetch();
			setTargetName("");
			setTargetValue("");
			setPushoverUserKey("");
			setDialogOpen(false);
			toast.success("Target added successfully");
		},
		onError: () => {
			toast.error("Failed to add target");
		},
	});

	const deleteTarget = api.target.delete.useMutation({
		onSuccess: async () => {
			await targetsQuery.refetch();
			setDeleteDialogOpen(false);
			setTargetToDelete(null);
			toast.success("Target deleted");
		},
		onError: () => {
			toast.error("Failed to delete target");
		},
	});

	const targetValueLabel = useMemo(() => {
		switch (targetType) {
			case "email":
				return "Email address";
			case "slack":
				return "Slack webhook URL";
			case "webhook":
				return "Webhook URL";
			case "pushover":
				return "Pushover app token";
			default:
				return "Value";
		}
	}, [targetType]);

	const handleCreateTarget = async () => {
		if (!organizationId || !targetName.trim()) return;

		if (targetType === "email") {
			if (!targetValue.trim()) return;
			createTarget.mutate({
				organizationId,
				name: targetName.trim(),
				type: "email",
				config: { email: targetValue.trim() },
			});
			return;
		}

		if (targetType === "slack") {
			if (!targetValue.trim()) return;
			createTarget.mutate({
				organizationId,
				name: targetName.trim(),
				type: "slack",
				config: { webhookUrl: targetValue.trim() },
			});
			return;
		}

		if (targetType === "webhook") {
			if (!targetValue.trim()) return;
			createTarget.mutate({
				organizationId,
				name: targetName.trim(),
				type: "webhook",
				config: { url: targetValue.trim() },
			});
			return;
		}

		if (targetType === "pushover") {
			if (!targetValue.trim() || !pushoverUserKey.trim()) return;
			createTarget.mutate({
				organizationId,
				name: targetName.trim(),
				type: "pushover",
				config: {
					appToken: targetValue.trim(),
					userKey: pushoverUserKey.trim(),
				},
			});
			return;
		}

		if (targetType === "webpush") {
			await subscribeToWebPush();
		}
	};

	const subscribeToWebPush = async () => {
		if (!organizationId) return;
		const publicKey = process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY;
		if (!publicKey) {
			toast.error("Web push not configured");
			return;
		}

		const permission = await Notification.requestPermission();
		if (permission !== "granted") {
			toast.error("Notification permission denied");
			return;
		}

		const registration = await navigator.serviceWorker.ready;
		const subscription = await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: toUint8Array(publicKey),
		});

		const json = subscription.toJSON();
		if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
			toast.error("Failed to get push subscription");
			return;
		}

		createTarget.mutate({
			organizationId,
			name: targetName.trim() || "Browser push",
			type: "webpush",
			config: {
				endpoint: json.endpoint,
				keys: {
					p256dh: json.keys.p256dh,
					auth: json.keys.auth,
				},
			},
		});
	};

	const handleDeleteClick = (target: { id: string; name: string }) => {
		setTargetToDelete(target);
		setDeleteDialogOpen(true);
	};

	const handleConfirmDelete = () => {
		if (!targetToDelete) return;
		deleteTarget.mutate({
			organizationId,
			id: targetToDelete.id,
		});
	};

	const targetRows = targetsQuery.data ?? [];
	const displayedTargets = targetRows.slice(0, 5);

	return (
		<>
			<Card id="targets">
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle className="flex items-center gap-2">
						Targets
						<Badge className="ml-2" variant="secondary">
							{targetRows.length}
						</Badge>
					</CardTitle>
					<Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
						<DialogTrigger asChild>
							<Button size="sm">
								<Plus className="mr-1 h-4 w-4" />
								Add target
							</Button>
						</DialogTrigger>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Add notification target</DialogTitle>
								<DialogDescription>
									Configure where alerts should be sent.
								</DialogDescription>
							</DialogHeader>
							<div className="grid gap-4 py-4">
								<div className="grid gap-2">
									<Label htmlFor="target-name">Name</Label>
									<Input
										id="target-name"
										onChange={(e) => setTargetName(e.target.value)}
										placeholder="On-call email"
										value={targetName}
									/>
								</div>
								<div className="grid gap-2">
									<Label htmlFor="target-type">Type</Label>
									<Select
										onValueChange={(v) => setTargetType(v as TargetType)}
										value={targetType}
									>
										<SelectTrigger id="target-type">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											{targetTypes.map((type) => {
												const Icon = targetTypeIcons[type];
												return (
													<SelectItem key={type} value={type}>
														<div className="flex items-center gap-2">
															<Icon className="h-4 w-4" />
															{type}
														</div>
													</SelectItem>
												);
											})}
										</SelectContent>
									</Select>
								</div>
								{targetType !== "webpush" && (
									<div className="grid gap-2">
										<Label htmlFor="target-value">{targetValueLabel}</Label>
										<Input
											id="target-value"
											onChange={(e) => setTargetValue(e.target.value)}
											placeholder={targetValueLabel}
											type={targetType === "pushover" ? "password" : "text"}
											value={targetValue}
										/>
									</div>
								)}
								{targetType === "pushover" && (
									<div className="grid gap-2">
										<Label htmlFor="pushover-user-key">
											Pushover user/group key
										</Label>
										<Input
											id="pushover-user-key"
											onChange={(e) => setPushoverUserKey(e.target.value)}
											placeholder="30-character user or group key"
											value={pushoverUserKey}
										/>
									</div>
								)}
							</div>
							<DialogFooter>
								<Button onClick={() => setDialogOpen(false)} variant="outline">
									Cancel
								</Button>
								<Button
									disabled={
										!organizationId ||
										!targetName.trim() ||
										(targetType !== "webpush" && !targetValue.trim()) ||
										(targetType === "pushover" && !pushoverUserKey.trim()) ||
										createTarget.isPending
									}
									onClick={handleCreateTarget}
								>
									{createTarget.isPending
										? "Adding..."
										: targetType === "webpush"
											? "Subscribe browser"
											: "Add target"}
								</Button>
							</DialogFooter>
						</DialogContent>
					</Dialog>
				</CardHeader>
				<CardContent>
					{targetsQuery.isPending ? (
						<div className="space-y-2">
							{[...Array(3)].map((_, i) => (
								<Skeleton
									className="h-12 w-full"
									// biome-ignore lint/suspicious/noArrayIndexKey: Loading skeleton placeholders
									key={i}
								/>
							))}
						</div>
					) : targetRows.length === 0 ? (
						<div className="flex flex-col items-center justify-center py-8 text-center">
							<p className="text-muted-foreground">No targets configured.</p>
							<p className="text-muted-foreground text-sm">
								Add a target to start sending alerts.
							</p>
						</div>
					) : (
						<>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Name</TableHead>
										<TableHead>Type</TableHead>
										<TableHead>Status</TableHead>
										<TableHead className="w-[80px]">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{displayedTargets.map(
										(target: (typeof displayedTargets)[number]) => {
											const Icon =
												targetTypeIcons[target.type as TargetType] ?? Mail;
											return (
												<TableRow key={target.id}>
													<TableCell className="font-medium">
														{target.name}
													</TableCell>
													<TableCell>
														<Tooltip>
															<TooltipTrigger asChild>
																<div className="flex items-center gap-2">
																	<Icon className="h-4 w-4 text-muted-foreground" />
																	{target.type}
																</div>
															</TooltipTrigger>
															<TooltipContent>
																{
																	targetTypeDescriptions[
																		target.type as TargetType
																	]
																}
															</TooltipContent>
														</Tooltip>
													</TableCell>
													<TableCell>
														{target.enabled ? (
															<Badge className="border-status-success/30 bg-status-success/20 text-status-success-foreground">
																Active
															</Badge>
														) : (
															<Badge variant="secondary">Disabled</Badge>
														)}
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
																	className="text-destructive focus:text-destructive"
																	onClick={() =>
																		handleDeleteClick({
																			id: target.id,
																			name: target.name,
																		})
																	}
																>
																	<Trash2 className="mr-2 h-4 w-4" />
																	Delete
																</DropdownMenuItem>
															</DropdownMenuContent>
														</DropdownMenu>
													</TableCell>
												</TableRow>
											);
										},
									)}
								</TableBody>
							</Table>
							{targetRows.length > 5 && (
								<div className="flex justify-center border-t pt-3">
									<Link
										className="text-muted-foreground text-sm transition-colors hover:text-foreground"
										href="/dashboard/targets"
									>
										View all {targetRows.length} targets
									</Link>
								</div>
							)}
						</>
					)}
				</CardContent>
			</Card>

			<AlertDialog onOpenChange={setDeleteDialogOpen} open={deleteDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Delete target</AlertDialogTitle>
						<AlertDialogDescription>
							Are you sure you want to delete &quot;{targetToDelete?.name}
							&quot;? This action cannot be undone.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
							onClick={handleConfirmDelete}
						>
							{deleteTarget.isPending ? "Deleting..." : "Delete"}
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
