"use client";

import { type ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface ScheduleListItem {
	id: string;
	name: string;
	description: string | null;
	timezone: string;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date | null;
	layerCount: number;
	teamCount: number;
}

// Extend TanStack Table's meta type for column metadata
declare module "@tanstack/react-table" {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	interface ColumnMeta<TData, TValue> {
		className?: string;
	}
}

export const scheduleColumns: ColumnDef<ScheduleListItem>[] = [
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
			return (
				<div>
					<div className="font-medium">{row.getValue("name")}</div>
					{row.original.description && (
						<div className="text-muted-foreground text-sm">
							{row.original.description}
						</div>
					)}
				</div>
			);
		},
	},
	{
		accessorKey: "timezone",
		header: "Timezone",
		cell: ({ row }) => {
			const timezone = row.getValue("timezone") as string;
			return <span className="text-muted-foreground text-sm">{timezone}</span>;
		},
		// Hidden on mobile
		meta: {
			className: "hidden md:table-cell",
		},
	},
	{
		accessorKey: "teamCount",
		header: "Teams",
		cell: ({ row }) => {
			const count = row.getValue("teamCount") as number;
			return (
				<Badge variant="secondary">
					{count} {count === 1 ? "team" : "teams"}
				</Badge>
			);
		},
	},
	{
		accessorKey: "isActive",
		header: "Status",
		cell: ({ row }) => {
			const isActive = row.getValue("isActive") as boolean;
			return (
				<Badge variant={isActive ? "default" : "outline"}>
					{isActive ? "Active" : "Inactive"}
				</Badge>
			);
		},
	},
	{
		id: "actions",
		header: "",
		cell: ({ row }) => {
			return (
				<ScheduleActions
					scheduleId={row.original.id}
					scheduleName={row.original.name}
				/>
			);
		},
	},
];

function ScheduleActions({
	scheduleId,
	scheduleName,
}: {
	scheduleId: string;
	scheduleName: string;
}) {
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					className="size-8 p-0"
					onClick={(e) => {
						// Stop propagation to prevent row click
						e.stopPropagation();
					}}
					variant="ghost"
				>
					<span className="sr-only">Open menu for {scheduleName}</span>
					<MoreHorizontal className="size-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem>Edit</DropdownMenuItem>
				<DropdownMenuItem className="text-destructive">
					Delete
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
