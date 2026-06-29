"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/trpc/react";

export interface TargetListItem {
	id: string;
	name: string;
	type: "email" | "webpush" | "slack" | "webhook" | "discord" | "pushover";
	config: unknown;
	enabled: boolean;
	createdAt: Date;
	organizationId: string;
}

interface GetTargetColumnsParams {
	onEdit: (targetId: string) => void;
}

export function getTargetColumns(
	params: GetTargetColumnsParams,
): ColumnDef<TargetListItem>[] {
	return [
		{
			accessorKey: "name",
			header: ({ column }) => {
				return (
					<Button
						className="h-auto p-0 hover:bg-transparent"
						onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
						variant="ghost"
					>
						Name
						<ArrowUpDown className="ml-2 size-4" />
					</Button>
				);
			},
			cell: ({ row }) => {
				return <div className="font-medium">{row.getValue("name")}</div>;
			},
		},
		{
			accessorKey: "type",
			header: "Type",
			cell: ({ row }) => {
				const type = row.getValue("type") as string;
				return (
					<Badge variant="secondary">
						{type.charAt(0).toUpperCase() + type.slice(1)}
					</Badge>
				);
			},
		},
		{
			id: "destination",
			header: "Destination",
			cell: ({ row }) => {
				const type = row.original.type;
				const config = row.original.config as Record<string, unknown>;
				let destination = "";

				switch (type) {
					case "email":
						destination = (config as { email: string }).email;
						break;
					case "slack":
						destination = "(Slack Webhook)";
						break;
					case "discord":
						destination = "(Discord Webhook)";
						break;
					case "webhook":
						destination =
							((config as { url: string }).url || "").substring(0, 50) +
							(((config as { url: string }).url || "").length > 50
								? "..."
								: "");
						break;
					case "webpush":
						destination = "(Web Push)";
						break;
					case "pushover": {
						const userKey = (config as { userKey?: string }).userKey ?? "";
						destination = userKey
							? `${userKey.slice(0, 4)}...${userKey.slice(-4)}`
							: "(Pushover)";
						break;
					}
				}

				return (
					<span className="text-muted-foreground text-sm">{destination}</span>
				);
			},
			meta: {
				className: "hidden md:table-cell",
			},
		},
		{
			accessorKey: "enabled",
			header: "Status",
			cell: ({ row }) => {
				const enabled = row.getValue("enabled") as boolean;
				return (
					<Badge variant={enabled ? "default" : "outline"}>
						{enabled ? "Active" : "Inactive"}
					</Badge>
				);
			},
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) => {
				return (
					<TargetActions
						enabled={row.original.enabled}
						onEdit={params.onEdit}
						organizationId={row.original.organizationId}
						targetId={row.original.id}
						targetName={row.original.name}
					/>
				);
			},
		},
	];
}

function TargetActions({
	targetId,
	targetName,
	enabled,
	organizationId,
	onEdit,
}: {
	targetId: string;
	targetName: string;
	enabled: boolean;
	organizationId: string;
	onEdit: (targetId: string) => void;
}) {
	const utils = api.useUtils();

	const sendTestMutation = api.target.sendTest.useMutation({
		onSuccess: () => {
			toast.success("Test notification sent successfully");
		},
		onError: (err) => {
			toast.error(err.message || "Failed to send test notification");
		},
	});

	const toggleMutation = api.target.update.useMutation({
		onSuccess: () => {
			toast.success(enabled ? "Target disabled" : "Target enabled");
			void utils.target.list.invalidate();
		},
		onError: (err) => {
			toast.error(err.message || "Failed to update target");
		},
	});

	const deleteMutation = api.target.delete.useMutation({
		onSuccess: () => {
			toast.success("Target deleted");
			void utils.target.list.invalidate();
		},
		onError: (err) => {
			toast.error(err.message || "Failed to delete target");
		},
	});

	const handleSendTest = (e: React.MouseEvent) => {
		e.stopPropagation();
		sendTestMutation.mutate({ organizationId, id: targetId });
	};

	const handleToggle = (e: React.MouseEvent) => {
		e.stopPropagation();
		toggleMutation.mutate({
			organizationId,
			id: targetId,
			enabled: !enabled,
		});
	};

	const handleEdit = (e: React.MouseEvent) => {
		e.stopPropagation();
		onEdit(targetId);
	};

	const handleDelete = (e: React.MouseEvent) => {
		e.stopPropagation();
		if (
			window.confirm(
				`Are you sure you want to delete "${targetName}"? This action cannot be undone.`,
			)
		) {
			deleteMutation.mutate({
				organizationId,
				id: targetId,
			});
		}
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					className="size-8 p-0"
					onClick={(e) => e.stopPropagation()}
					variant="ghost"
				>
					<span className="sr-only">Open menu for {targetName}</span>
					<MoreHorizontal className="size-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem onClick={handleEdit}>Edit</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem
					disabled={sendTestMutation.isPending}
					onClick={handleSendTest}
				>
					{sendTestMutation.isPending ? "Sending..." : "Send Test"}
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem onClick={handleToggle}>
					{enabled ? "Disable" : "Enable"}
				</DropdownMenuItem>
				<DropdownMenuItem className="text-destructive" onClick={handleDelete}>
					Delete
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
