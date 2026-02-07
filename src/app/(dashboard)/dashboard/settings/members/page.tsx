"use client";

import { Mail, Plus, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
import { InviteMemberDialog } from "../_components/invite-member-dialog";
import { MemberList } from "../_components/member-list";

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

interface Invitation {
	id: string;
	email: string;
	role: string | null;
	status: string;
	expiresAt: Date;
}

export default function MembersPage() {
	const { data: session } = authClient.useSession();
	const { data: activeOrg, isPending: isOrgPending } =
		authClient.useActiveOrganization();

	const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
	const [fullOrg, setFullOrg] = useState<FullOrganization | null>(null);
	const [isLoadingMembers, setIsLoadingMembers] = useState(false);
	const [invitations, setInvitations] = useState<Invitation[]>([]);
	const [isLoadingInvitations, setIsLoadingInvitations] = useState(false);
	const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
	const [invitationToCancel, setInvitationToCancel] =
		useState<Invitation | null>(null);
	const [cancellingInvitationId, setCancellingInvitationId] = useState<
		string | null
	>(null);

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

	const fetchInvitations = useCallback(async () => {
		if (!activeOrg?.id) return;

		setIsLoadingInvitations(true);
		try {
			const result = await authClient.organization.listInvitations({
				query: {
					organizationId: activeOrg.id,
				},
			});

			if (result.data) {
				const data = result.data as unknown as Invitation[];
				// Only show pending invitations
				setInvitations(data.filter((inv) => inv.status === "pending"));
			}
		} finally {
			setIsLoadingInvitations(false);
		}
	}, [activeOrg?.id]);

	useEffect(() => {
		fetchFullOrganization();
		fetchInvitations();
	}, [fetchFullOrganization, fetchInvitations]);

	const handleMemberChanged = () => {
		fetchFullOrganization();
		fetchInvitations();
	};

	const handleOpenCancelDialog = (invitation: Invitation) => {
		setInvitationToCancel(invitation);
		setCancelDialogOpen(true);
	};

	const handleCancelInvitation = async () => {
		if (!invitationToCancel) return;

		setCancellingInvitationId(invitationToCancel.id);
		setCancelDialogOpen(false);

		try {
			const result = await authClient.organization.cancelInvitation({
				invitationId: invitationToCancel.id,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to cancel invitation");
			} else {
				toast.success("Invitation canceled");
				fetchInvitations();
			}
		} catch {
			toast.error("Failed to cancel invitation");
		} finally {
			setCancellingInvitationId(null);
			setInvitationToCancel(null);
		}
	};

	const handleCancelCancelDialog = () => {
		setCancelDialogOpen(false);
		setInvitationToCancel(null);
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

			{/* Pending Invitations */}
			{isPending ? (
				<Card>
					<CardHeader>
						<Skeleton className="h-6 w-48" />
					</CardHeader>
					<CardContent>
						<Skeleton className="h-16" />
					</CardContent>
				</Card>
			) : invitations.length > 0 ? (
				<Card>
					<CardHeader>
						<div className="flex items-center gap-2">
							<Mail className="size-5 text-muted-foreground" />
							<CardTitle>Pending Invitations</CardTitle>
							<Badge variant="secondary">{invitations.length}</Badge>
						</div>
						<CardDescription>
							Invitations that haven't been accepted yet
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ul className="divide-y">
							{invitations.map((invitation) => (
								<li
									className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
									key={invitation.id}
								>
									<div>
										<p className="font-medium">{invitation.email}</p>
										<p className="text-muted-foreground text-sm">
											Invited as {invitation.role ?? "member"}
										</p>
									</div>
									<div className="flex items-center gap-3">
										<Badge variant="outline">Pending</Badge>
										<Button
											disabled={cancellingInvitationId === invitation.id}
											onClick={() => handleOpenCancelDialog(invitation)}
											size="icon"
											variant="ghost"
										>
											<Trash2 className="size-4 text-destructive" />
											<span className="sr-only">Cancel invitation</span>
										</Button>
									</div>
								</li>
							))}
						</ul>
					</CardContent>
				</Card>
			) : null}

			{/* Invite Dialog */}
			<InviteMemberDialog
				onInvited={handleMemberChanged}
				onOpenChange={setInviteDialogOpen}
				open={inviteDialogOpen}
				organizationId={fullOrg?.id ?? ""}
			/>

			{/* Cancel Invitation Dialog */}
			<AlertDialog onOpenChange={setCancelDialogOpen} open={cancelDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Cancel Invitation</AlertDialogTitle>
						<AlertDialogDescription>
							Cancel the invitation for {invitationToCancel?.email}? They will
							not be able to accept it.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel onClick={handleCancelCancelDialog}>
							Keep Invitation
						</AlertDialogCancel>
						<AlertDialogAction
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
							onClick={handleCancelInvitation}
						>
							Cancel Invitation
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</div>
	);
}
