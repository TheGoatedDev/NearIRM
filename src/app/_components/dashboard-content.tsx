"use client";

import { useState } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";

import { AlertsSection } from "./alerts-section";
import { DeliveriesSection } from "./deliveries-section";
import { StatsCards } from "./stats-cards";
import { TargetsSection } from "./targets-section";

interface DashboardContentProps {
	user: {
		name?: string | null;
		email?: string | null;
		image?: string | null;
	};
	signOutAction: () => Promise<void>;
}

export function DashboardContent({
	user,
	signOutAction,
}: DashboardContentProps) {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const organizationId = activeOrganization?.id ?? "";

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

	return (
		<SidebarProvider>
			<AppSidebar onSignOut={signOutAction} user={user} />
			<SidebarInset>
				<header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
					<SidebarTrigger className="-ml-1" />
					<Separator className="mr-2 h-4" orientation="vertical" />
					<div className="flex flex-1 items-center justify-between">
						<div>
							<h1 className="font-semibold text-lg">Dashboard</h1>
							{activeOrganization && (
								<p className="text-muted-foreground text-sm">
									{activeOrganization.name}
								</p>
							)}
						</div>
					</div>
				</header>

				<main className="flex min-h-0 flex-1 flex-col gap-6 p-6">
					{!organizationId ? (
						<div className="flex flex-col items-center justify-center py-16 text-center">
							<h2 className="font-semibold text-xl">Welcome to IRM Alerts</h2>
							<p className="mt-2 text-muted-foreground">
								Select or create an organization from the sidebar to get
								started.
							</p>
						</div>
					) : (
						<>
							<StatsCards
								alertsCount={alertsCount}
								failedCount={failedCount}
								isLoading={isLoading}
								sentCount={sentCount}
								targetsCount={targetsCount}
							/>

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
						</>
					)}
				</main>
			</SidebarInset>
		</SidebarProvider>
	);
}
