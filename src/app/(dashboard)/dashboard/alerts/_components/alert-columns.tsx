"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { formatDistanceToNow } from "date-fns";
import { SeverityBadge } from "./severity-badge";
import { StatusDot } from "./status-dot";

export type AlertListItem = {
	id: string;
	state: "firing" | "acknowledged" | "resolved";
	severity: "critical" | "high" | "medium" | "low" | "info";
	alertname: string;
	source: string;
	firstSeenAt: Date;
	labels: Record<string, string>;
};

export const alertColumns: ColumnDef<AlertListItem>[] = [
	{
		accessorKey: "state",
		header: "Status",
		cell: ({ row }) => <StatusDot state={row.getValue("state")} />,
		filterFn: (row, columnId, filterValue) => {
			if (filterValue === "all" || !filterValue) return true;
			return row.getValue(columnId) === filterValue;
		},
	},
	{
		accessorKey: "severity",
		header: "Severity",
		cell: ({ row }) => <SeverityBadge severity={row.getValue("severity")} />,
		filterFn: (row, columnId, filterValue) => {
			if (filterValue === "all" || !filterValue) return true;
			return row.getValue(columnId) === filterValue;
		},
	},
	{
		accessorKey: "alertname",
		header: "Title",
		cell: ({ row }) => (
			<div className="font-medium">{row.getValue("alertname")}</div>
		),
	},
	{
		accessorKey: "source",
		header: "Source",
		cell: ({ row }) => (
			<span className="text-muted-foreground text-sm">
				{row.getValue("source")}
			</span>
		),
	},
	{
		accessorKey: "firstSeenAt",
		header: "Time",
		cell: ({ row }) => {
			const date = row.getValue("firstSeenAt") as Date;
			return (
				<span className="text-muted-foreground text-sm">
					{formatDistanceToNow(new Date(date), { addSuffix: true })}
				</span>
			);
		},
	},
];
