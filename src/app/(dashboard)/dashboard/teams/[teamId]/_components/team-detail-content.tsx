"use client";

import { UserPlus, Archive } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { usePageHeader } from "../../../../_components/page-header-context";
import { MemberList } from "./member-list";
import { AddMemberDialog } from "./add-member-dialog";
import { ArchiveTeamDialog } from "./archive-team-dialog";

interface TeamDetailContentProps {
	teamId: string;
}

export function TeamDetailContent({ teamId }: TeamDetailContentProps) {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const [addMemberOpen, setAddMemberOpen] = useState(false);
	const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
	const { setHeader } = usePageHeader();

	const { data: team, isPending } = api.teams.get.useQuery(
		{
			organizationId: activeOrganization?.id ?? "",
			teamId,
		},
		{ enabled: Boolean(activeOrganization?.id) },
	);

	// Update page header when team data loads
	useEffect(() => {
		if (team) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Teams", href: "/dashboard/teams" },
					{ label: team.name },
				],
				title: team.name,
			});
		} else if (isPending) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Teams", href: "/dashboard/teams" },
				],
				title: "Loading...",
			});
		}
	}, [team, isPending, setHeader]);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="text-xl font-semibold">No organization selected</h2>
					<p className="text-muted-foreground mt-2">
						Please select an organization from the sidebar.
					</p>
				</div>
			</div>
		);
	}

	if (isPending) {
		return (
			<div className="flex flex-col gap-6">
				<Skeleton className="h-32 w-full" />
				<Skeleton className="h-64 w-full" />
			</div>
		);
	}

	if (!team) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="text-xl font-semibold">Team not found</h2>
					<p className="text-muted-foreground mt-2 mb-4">
						The team you are looking for does not exist.
					</p>
					<Button asChild>
						<Link href="/dashboard/teams">Back to Teams</Link>
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Team info card */}
			<Card>
				<CardHeader>
					<CardTitle>Team Information</CardTitle>
				</CardHeader>
				<CardContent className="space-y-2">
					<div>
						<p className="text-muted-foreground text-sm">Description</p>
						<p className="text-sm">
							{team.description || "No description provided"}
						</p>
					</div>
					<div>
						<p className="text-muted-foreground text-sm">Created</p>
						<p className="text-sm">
							{new Date(team.createdAt).toLocaleDateString("en-US", {
								year: "numeric",
								month: "long",
								day: "numeric",
							})}
						</p>
					</div>
				</CardContent>
			</Card>

			{/* Members section */}
			<div className="space-y-4">
				<div className="flex items-center justify-between">
					<h2 className="text-xl font-semibold">
						Members ({team.members.length})
					</h2>
					<Button onClick={() => setAddMemberOpen(true)}>
						<UserPlus className="mr-2 size-4" />
						Add Member
					</Button>
				</div>
				<MemberList
					members={team.members}
					teamId={teamId}
					organizationId={activeOrganization.id}
				/>
			</div>

			{/* Danger zone */}
			<Card className="border-destructive">
				<CardHeader>
					<CardTitle className="text-destructive">Danger Zone</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="flex items-center justify-between">
						<div>
							<p className="font-medium">Archive this team</p>
							<p className="text-muted-foreground text-sm">
								Once archived, this team will be hidden from view. This action
								can be reversed by an administrator.
							</p>
						</div>
						<Button
							variant="destructive"
							onClick={() => setArchiveDialogOpen(true)}
						>
							<Archive className="mr-2 size-4" />
							Archive Team
						</Button>
					</div>
				</CardContent>
			</Card>

			{/* Dialogs */}
			<AddMemberDialog
				open={addMemberOpen}
				onOpenChange={setAddMemberOpen}
				teamId={teamId}
				organizationId={activeOrganization.id}
			/>
			<ArchiveTeamDialog
				open={archiveDialogOpen}
				onOpenChange={setArchiveDialogOpen}
				teamId={teamId}
				teamName={team.name}
				organizationId={activeOrganization.id}
			/>
		</div>
	);
}
