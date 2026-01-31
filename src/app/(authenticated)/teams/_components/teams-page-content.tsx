"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { CreateTeamDialog } from "./create-team-dialog";
import { TeamsTable } from "./teams-table";

export function TeamsPageContent() {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const [dialogOpen, setDialogOpen] = useState(false);

	const { data: teams, isPending } = api.teams.list.useQuery(
		{ organizationId: activeOrganization?.id ?? "" },
		{ enabled: Boolean(activeOrganization?.id) },
	);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="text-xl font-semibold">No organization selected</h2>
					<p className="text-muted-foreground mt-2">
						Please select an organization from the sidebar to view teams.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Header with breadcrumbs and create button */}
			<div className="flex items-center justify-between">
				<div>
					<Breadcrumb>
						<BreadcrumbList>
							<BreadcrumbItem>
								<BreadcrumbLink asChild>
									<Link href="/">Dashboard</Link>
								</BreadcrumbLink>
							</BreadcrumbItem>
							<BreadcrumbSeparator />
							<BreadcrumbItem>
								<BreadcrumbPage>Teams</BreadcrumbPage>
							</BreadcrumbItem>
						</BreadcrumbList>
					</Breadcrumb>
					<h1 className="mt-2 text-2xl font-semibold">Teams</h1>
				</div>
				<Button onClick={() => setDialogOpen(true)}>
					<Plus className="mr-2 size-4" />
					Create Team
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
			) : teams && teams.length > 0 ? (
				<TeamsTable data={teams} />
			) : (
				<div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-12">
					<div className="text-center">
						<h2 className="text-xl font-semibold">No teams yet</h2>
						<p className="text-muted-foreground mt-2 mb-4">
							Get started by creating your first team.
						</p>
						<Button onClick={() => setDialogOpen(true)}>
							<Plus className="mr-2 size-4" />
							Create Team
						</Button>
					</div>
				</div>
			)}

			{/* Create team dialog */}
			<CreateTeamDialog
				onOpenChange={setDialogOpen}
				open={dialogOpen}
				organizationId={activeOrganization.id}
			/>
		</div>
	);
}
