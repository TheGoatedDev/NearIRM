"use client";

import { useState } from "react";
import { AlertsSection } from "@/app/_components/alerts-section";
import { DeliveriesSection } from "@/app/_components/deliveries-section";
import { StatsCards } from "@/app/_components/stats-cards";
import { TargetsSection } from "@/app/_components/targets-section";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { OnCallWidget } from "../_components/on-call-widget";
import { useSetPageHeader } from "../_components/page-header-context";

export default function DashboardPage() {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const organizationId = activeOrganization?.id ?? "";

	// Set page header - Dashboard has no breadcrumbs (it's the root)
	useSetPageHeader({
		breadcrumbs: [],
		title: "Dashboard",
	});

	const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);

	const alertsQuery = api.alert.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);
	const targetsQuery = api.target.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);
	const deliveriesQuery = api.delivery.list.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const alertsCount = alertsQuery.data?.length ?? 0;
	const targetsCount =
		targetsQuery.data?.filter((t: { enabled: boolean }) => t.enabled).length ??
		0;
	const sentCount =
		deliveriesQuery.data?.filter((d: { status: string }) => d.status === "sent")
			.length ?? 0;
	const failedCount =
		deliveriesQuery.data?.filter(
			(d: { status: string }) => d.status === "failed",
		).length ?? 0;

	const isLoading =
		alertsQuery.isPending ||
		targetsQuery.isPending ||
		deliveriesQuery.isPending;

	if (!organizationId) {
		return (
			<div className="flex flex-col items-center justify-center py-16 text-center">
				<h2 className="font-semibold text-xl">Welcome to IRM Alerts</h2>
				<p className="mt-2 text-muted-foreground">
					Select or create an organization from the sidebar to get started.
				</p>
			</div>
		);
	}

	return (
		<>
			<StatsCards
				alertsCount={alertsCount}
				failedCount={failedCount}
				isLoading={isLoading}
				sentCount={sentCount}
				targetsCount={targetsCount}
			/>

			<div className="grid gap-6 lg:grid-cols-3">
				{/* Main content - 2 columns */}
				<div className="space-y-6 lg:col-span-2">
					<div className="grid gap-6 lg:grid-cols-2">
						<AlertsSection
							onSelectAlert={setSelectedAlertId}
							organizationId={organizationId}
						/>
						<TargetsSection organizationId={organizationId} />
					</div>

					<DeliveriesSection
						onSelectAlert={setSelectedAlertId}
						organizationId={organizationId}
						selectedAlertId={selectedAlertId}
					/>
				</div>

				{/* Sidebar - 1 column */}
				<div className="space-y-6">
					<OnCallWidget organizationId={organizationId} />
				</div>
			</div>
		</>
	);
}
