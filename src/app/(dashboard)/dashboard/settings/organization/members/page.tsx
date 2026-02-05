"use client";

import { Plus, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { InviteMemberDialog } from "../../_components/invite-member-dialog";
import { MemberList } from "../../_components/member-list";

interface Member {
	id: string;
	userId: string;
	role: string;
	user: {
		id: string;
		name: string;
		email: string;
		image: string | null;
	};
}

interface FullOrganization {
	id: string;
	name: string;
	slug: string;
	members: Member[];
}

export default function MembersPage() {
	const { data: session } = authClient.useSession();
	const { data: activeOrg, isPending: isOrgPending } =
		authClient.useActiveOrganization();

	const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
	const [fullOrg, setFullOrg] = useState<FullOrganization | null>(null);
	const [isLoadingMembers, setIsLoadingMembers] = useState(false);

	const fetchFullOrganization = useCallback(async () => {
		if (!activeOrg?.id) return;

		setIsLoadingMembers(true);
		try {
			const result = await authClient.organization.getFullOrganization({
				query: {
					organizationId: activeOrg.id,
				},
			});

			if (result.data) {
				// Type assertion for the response
				const data = result.data as unknown as FullOrganization;
				setFullOrg(data);
			}
		} finally {
			setIsLoadingMembers(false);
		}
	}, [activeOrg?.id]);

	useEffect(() => {
		fetchFullOrganization();
	}, [fetchFullOrganization]);

	const handleMemberChanged = () => {
		fetchFullOrganization();
	};

	const isPending = isOrgPending || isLoadingMembers;

	// No organization selected
	if (!isOrgPending && !activeOrg) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Select an organization to manage members.
					</p>
				</div>
			</div>
		);
	}

	const members: Member[] = fullOrg?.members ?? [];

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h2 className="font-semibold text-lg">Members</h2>
					<p className="text-muted-foreground text-sm">
						Manage who has access to this organization.
					</p>
				</div>
				<Button onClick={() => setInviteDialogOpen(true)}>
					<Plus className="mr-2 size-4" />
					Invite Member
				</Button>
			</div>

			{/* Members Card */}
			{isPending ? (
				<Card>
					<CardHeader>
						<Skeleton className="h-6 w-48" />
					</CardHeader>
					<CardContent>
						<div className="space-y-4">
							<Skeleton className="h-16" />
							<Skeleton className="h-16" />
							<Skeleton className="h-16" />
						</div>
					</CardContent>
				</Card>
			) : (
				<Card>
					<CardHeader>
						<div className="flex items-center gap-2">
							<Users className="size-5 text-muted-foreground" />
							<CardTitle>Organization Members</CardTitle>
							<Badge variant="secondary">{members.length}</Badge>
						</div>
						<CardDescription>
							People with access to {fullOrg?.name}
						</CardDescription>
					</CardHeader>
					<CardContent>
						{members.length === 0 ? (
							<p className="text-muted-foreground text-sm">
								No members found. Invite someone to get started.
							</p>
						) : (
							<MemberList
								currentUserId={session?.user?.id ?? ""}
								members={members}
								onMemberRemoved={handleMemberChanged}
								organizationId={fullOrg?.id ?? ""}
							/>
						)}
					</CardContent>
				</Card>
			)}

			{/* Invite Dialog */}
			<InviteMemberDialog
				onInvited={handleMemberChanged}
				onOpenChange={setInviteDialogOpen}
				open={inviteDialogOpen}
				organizationId={fullOrg?.id ?? ""}
			/>
		</div>
	);
}
