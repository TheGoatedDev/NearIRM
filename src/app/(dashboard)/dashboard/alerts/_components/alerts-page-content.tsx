"use client";

import type { ColumnFiltersState } from "@tanstack/react-table";
import { useEffect, useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { useSetPageHeader } from "../../../_components/page-header-context";
import type { AlertListItem } from "./alert-columns";
import { AlertFilters } from "./alert-filters";
import { AlertsTable } from "./alerts-table";
import { NewAlertsBanner } from "./new-alerts-banner";

type AlertStatus = "all" | "firing" | "acknowledged" | "resolved";
type AlertSeverity = "all" | "critical" | "high" | "medium" | "low" | "info";

// Simple debounce hook
function useDebounce<T>(value: T, delay: number): T {
	const [debouncedValue, setDebouncedValue] = useState(value);

	useEffect(() => {
		const handler = setTimeout(() => {
			setDebouncedValue(value);
		}, delay);

		return () => {
			clearTimeout(handler);
		};
	}, [value, delay]);

	return debouncedValue;
}

export function AlertsPageContent() {
	const { data: activeOrganization } = authClient.useActiveOrganization();

	// Set page header
	useSetPageHeader({
		breadcrumbs: [
			{ label: "Dashboard", href: "/dashboard" },
			{ label: "Alerts" },
		],
		title: "Alerts",
	});

	// Filter state
	const [statusFilter, setStatusFilter] = useState<AlertStatus>("firing");
	const [severityFilter, setSeverityFilter] = useState<AlertSeverity>("all");
	const [searchQuery, setSearchQuery] = useState("");
	const debouncedSearchQuery = useDebounce(searchQuery, 300);

	// Track when we last saw alerts (for new alerts banner)
	const [lastSeenTimestamp, setLastSeenTimestamp] = useState(() => Date.now());

	// Query alerts with 30-second polling
	const {
		data: alerts,
		isPending,
		refetch,
	} = api.alert.list.useQuery(
		{ organizationId: activeOrganization?.id ?? "" },
		{
			enabled: Boolean(activeOrganization?.id),
			refetchInterval: 30000,
			refetchIntervalInBackground: false,
		},
	);

	// Transform data to match AlertListItem type
	const alertsData: AlertListItem[] = useMemo(() => {
		if (!alerts) return [];
		return alerts.map((alert: NonNullable<typeof alerts>[number]) => ({
			id: alert.id,
			state: alert.state,
			severity: alert.severity,
			alertname: alert.alertname,
			source: alert.source,
			firstSeenAt: alert.firstSeenAt,
			labels: alert.labels ?? {},
		}));
	}, [alerts]);

	// Calculate new alerts count (alerts created after lastSeenTimestamp)
	const newAlertsCount = useMemo(() => {
		if (!alertsData.length) return 0;
		return alertsData.filter(
			(alert) => new Date(alert.firstSeenAt).getTime() > lastSeenTimestamp,
		).length;
	}, [alertsData, lastSeenTimestamp]);

	// Handle refresh from banner click
	const handleRefresh = () => {
		setLastSeenTimestamp(Date.now());
		refetch();
	};

	// Build column filters from status and severity
	const columnFilters: ColumnFiltersState = useMemo(() => {
		const filters: ColumnFiltersState = [];

		if (statusFilter !== "all") {
			filters.push({ id: "state", value: statusFilter });
		}

		if (severityFilter !== "all") {
			filters.push({ id: "severity", value: severityFilter });
		}

		return filters;
	}, [statusFilter, severityFilter]);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Please select an organization from the sidebar to view alerts.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* New alerts banner */}
			<NewAlertsBanner newCount={newAlertsCount} onRefresh={handleRefresh} />

			{/* Filters */}
			<AlertFilters
				onSearchChange={setSearchQuery}
				onSeverityChange={setSeverityFilter}
				onStatusChange={setStatusFilter}
				searchQuery={searchQuery}
				severityFilter={severityFilter}
				statusFilter={statusFilter}
			/>

			{/* Content */}
			{isPending ? (
				<div className="space-y-2">
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
				</div>
			) : alertsData.length > 0 ? (
				<AlertsTable
					columnFilters={columnFilters}
					data={alertsData}
					globalFilter={debouncedSearchQuery}
					onRefresh={handleRefresh}
				/>
			) : (
				<div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-12">
					<div className="text-center">
						<h2 className="font-semibold text-xl">No alerts yet</h2>
						<p className="mt-2 text-muted-foreground">
							Alerts will appear here when your integrations send them.
						</p>
					</div>
				</div>
			)}
		</div>
	);
}
