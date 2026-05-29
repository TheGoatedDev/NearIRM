"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { useSetPageHeader } from "../../../_components/page-header-context";
import { CreateTargetDialog } from "./create-target-dialog";
import { TargetsTable } from "./targets-table";

export function TargetsPageContent() {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const [dialogOpen, setDialogOpen] = useState(false);

	// Set page header
	useSetPageHeader({
		breadcrumbs: [
			{ label: "Dashboard", href: "/dashboard" },
			{ label: "Notification Targets" },
		],
		title: "Notification Targets",
	});

	const { data: targets, isPending } = api.target.list.useQuery(
		{ organizationId: activeOrganization?.id ?? "" },
		{ enabled: Boolean(activeOrganization?.id) },
	);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Please select an organization from the sidebar to view notification
						targets.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Header with create button */}
			<div className="flex items-center justify-end">
				<Button onClick={() => setDialogOpen(true)}>
					<Plus className="mr-2 size-4" />
					Create Target
				</Button>
			</div>

			{/* Content */}
			{isPending ? (
				<div className="space-y-2">
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
				</div>
			) : targets && targets.length > 0 ? (
				<TargetsTable data={targets} />
			) : (
				<div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-12">
					<div className="text-center">
						<h2 className="font-semibold text-xl">
							No notification targets yet
						</h2>
						<p className="mt-2 mb-4 text-muted-foreground">
							Create notification targets for email, Slack, Discord, Pushover,
							webhook, or push notifications.
						</p>
						<Button onClick={() => setDialogOpen(true)}>
							<Plus className="mr-2 size-4" />
							Create Target
						</Button>
					</div>
				</div>
			)}

			{/* Create target dialog */}
			<CreateTargetDialog
				onOpenChange={setDialogOpen}
				open={dialogOpen}
				organizationId={activeOrganization.id}
			/>
		</div>
	);
}
