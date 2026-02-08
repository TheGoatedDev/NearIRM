"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type AlertStatus = "all" | "firing" | "acknowledged" | "resolved";
type AlertSeverity = "all" | "critical" | "high" | "medium" | "low" | "info";

interface AlertFiltersProps {
	statusFilter: AlertStatus;
	onStatusChange: (status: AlertStatus) => void;
	severityFilter: AlertSeverity;
	onSeverityChange: (severity: AlertSeverity) => void;
	searchQuery: string;
	onSearchChange: (query: string) => void;
}

export function AlertFilters({
	statusFilter,
	onStatusChange,
	severityFilter,
	onSeverityChange,
	searchQuery,
	onSearchChange,
}: AlertFiltersProps) {
	return (
		<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
			<Tabs
				onValueChange={(value) => onStatusChange(value as AlertStatus)}
				value={statusFilter}
			>
				<TabsList>
					<TabsTrigger value="all">All</TabsTrigger>
					<TabsTrigger value="firing">Firing</TabsTrigger>
					<TabsTrigger value="acknowledged">Acknowledged</TabsTrigger>
					<TabsTrigger value="resolved">Resolved</TabsTrigger>
				</TabsList>
			</Tabs>

			<div className="flex items-center gap-2">
				<Select
					onValueChange={(value) => onSeverityChange(value as AlertSeverity)}
					value={severityFilter}
				>
					<SelectTrigger aria-label="Severity" className="w-32">
						<SelectValue placeholder="Severity" />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All</SelectItem>
						<SelectItem value="critical">Critical</SelectItem>
						<SelectItem value="high">High</SelectItem>
						<SelectItem value="medium">Medium</SelectItem>
						<SelectItem value="low">Low</SelectItem>
						<SelectItem value="info">Info</SelectItem>
					</SelectContent>
				</Select>

				<div className="relative w-full sm:w-64">
					<Search className="absolute top-2.5 left-2 size-4 text-muted-foreground" />
					<Input
						className="pl-8"
						onChange={(e) => onSearchChange(e.target.value)}
						placeholder="Search alerts..."
						value={searchQuery}
					/>
				</div>
			</div>
		</div>
	);
}
