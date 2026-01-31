"use client";

import { type ColumnDef } from "@tanstack/react-table";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export type TeamListItem = {
	id: string;
	name: string;
	description: string | null;
	createdAt: Date;
	updatedAt: Date | null;
	memberCount: number;
};

// Extend TanStack Table's meta type for column metadata
declare module "@tanstack/react-table" {
	// eslint-disable-next-line @typescript-eslint/no-unused-vars
	interface ColumnMeta<TData, TValue> {
		className?: string;
	}
}

export const teamColumns: ColumnDef<TeamListItem>[] = [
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
		accessorKey: "memberCount",
		header: "Members",
		cell: ({ row }) => {
			const count = row.getValue("memberCount") as number;
			return (
				<div className="flex items-center gap-2">
					<Avatar className="size-6">
						<AvatarFallback className="text-xs">{count}</AvatarFallback>
					</Avatar>
					<span className="text-muted-foreground text-sm">
						{count} {count === 1 ? "member" : "members"}
					</span>
				</div>
			);
		},
	},
	{
		accessorKey: "createdAt",
		header: ({ column }) => {
			return (
				<Button
					className="h-auto p-0 hover:bg-transparent"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
					variant="ghost"
				>
					Created
					<ArrowUpDown className="ml-2 size-4" />
				</Button>
			);
		},
		cell: ({ row }) => {
			const date = row.getValue("createdAt") as Date;
			return (
				<span className="text-muted-foreground text-sm">
					{new Date(date).toLocaleDateString()}
				</span>
			);
		},
		// Hidden on mobile
		meta: {
			className: "hidden md:table-cell",
		},
	},
	{
		id: "actions",
		header: "",
		cell: ({ row }) => {
			return (
				<TeamActions
					teamId={row.original.id}
					teamName={row.original.name}
				/>
			);
		},
	},
];

function TeamActions({
	teamId,
	teamName,
}: {
	teamId: string;
	teamName: string;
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
					<span className="sr-only">Open menu for {teamName}</span>
					<MoreHorizontal className="size-4" />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end">
				<DropdownMenuItem>Edit</DropdownMenuItem>
				<DropdownMenuItem className="text-destructive">
					Archive
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
