"use client";

import { Mail, Plus, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useReducer } from "react";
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

interface PageState {
	inviteDialogOpen: boolean;
	fullOrg: FullOrganization | null;
	isLoadingMembers: boolean;
	invitations: Invitation[];
	isLoadingInvitations: boolean;
	cancelDialogOpen: boolean;
	invitationToCancel: Invitation | null;
	cancellingInvitationId: string | null;
}

type PageAction =
	| { type: "SET_INVITE_DIALOG_OPEN"; value: boolean }
	| { type: "FETCH_ORG_START" }
	| { type: "FETCH_ORG_SUCCESS"; data: FullOrganization }
	| { type: "FETCH_ORG_DONE" }
	| { type: "FETCH_INVITATIONS_START" }
	| { type: "FETCH_INVITATIONS_SUCCESS"; data: Invitation[] }
	| { type: "FETCH_INVITATIONS_DONE" }
	| { type: "OPEN_CANCEL_DIALOG"; invitation: Invitation }
	| { type: "CLOSE_CANCEL_DIALOG" }
	| { type: "SET_CANCELLING_ID"; id: string | null };

const initialState: PageState = {
	inviteDialogOpen: false,
	fullOrg: null,
	isLoadingMembers: false,
	invitations: [],
	isLoadingInvitations: false,
	cancelDialogOpen: false,
	invitationToCancel: null,
	cancellingInvitationId: null,
};

function pageReducer(state: PageState, action: PageAction): PageState {
	switch (action.type) {
		case "SET_INVITE_DIALOG_OPEN":
			return { ...state, inviteDialogOpen: action.value };
		case "FETCH_ORG_START":
			return { ...state, isLoadingMembers: true };
		case "FETCH_ORG_SUCCESS":
			return { ...state, fullOrg: action.data };
		case "FETCH_ORG_DONE":
			return { ...state, isLoadingMembers: false };
		case "FETCH_INVITATIONS_START":
			return { ...state, isLoadingInvitations: true };
		case "FETCH_INVITATIONS_SUCCESS":
			return { ...state, invitations: action.data };
		case "FETCH_INVITATIONS_DONE":
			return { ...state, isLoadingInvitations: false };
		case "OPEN_CANCEL_DIALOG":
			return {
				...state,
				cancelDialogOpen: true,
				invitationToCancel: action.invitation,
			};
		case "CLOSE_CANCEL_DIALOG":
			return {
				...state,
				cancelDialogOpen: false,
				invitationToCancel: null,
			};
		case "SET_CANCELLING_ID":
			return { ...state, cancellingInvitationId: action.id };
	}
}

export default function MembersPage() {
	const { data: session } = authClient.useSession();
	const { data: activeOrg, isPending: isOrgPending } =
		authClient.useActiveOrganization();

	const [state, dispatch] = useReducer(pageReducer, initialState);

	const fetchFullOrganization = useCallback(async () => {
		if (!activeOrg?.id) return;

		dispatch({ type: "FETCH_ORG_START" });
		try {
			const result = await authClient.organization.getFullOrganization({
				query: {
					organizationId: activeOrg.id,
				},
			});

			if (result.data) {
				// Type assertion for the response
				const data = result.data as unknown as FullOrganization;
				dispatch({ type: "FETCH_ORG_SUCCESS", data });
			}
		} finally {
			dispatch({ type: "FETCH_ORG_DONE" });
		}
	}, [activeOrg?.id]);

	const fetchInvitations = useCallback(async () => {
		if (!activeOrg?.id) return;

		dispatch({ type: "FETCH_INVITATIONS_START" });
		try {
			const result = await authClient.organization.listInvitations({
				query: {
					organizationId: activeOrg.id,
				},
			});

			if (result.data) {
				const data = result.data as unknown as Invitation[];
				// Only show pending invitations
				dispatch({
					type: "FETCH_INVITATIONS_SUCCESS",
					data: data.filter((inv) => inv.status === "pending"),
				});
			}
		} finally {
			dispatch({ type: "FETCH_INVITATIONS_DONE" });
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

	const handleCancelInvitation = async () => {
		if (!state.invitationToCancel) return;

		const invitationId = state.invitationToCancel.id;
		dispatch({ type: "SET_CANCELLING_ID", id: invitationId });
		dispatch({ type: "CLOSE_CANCEL_DIALOG" });

		try {
			const result = await authClient.organization.cancelInvitation({
				invitationId,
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
			dispatch({ type: "SET_CANCELLING_ID", id: null });
		}
	};

	const isPending = isOrgPending || state.isLoadingMembers;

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

	const members: Member[] = state.fullOrg?.members ?? [];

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
				<Button
					onClick={() =>
						dispatch({ type: "SET_INVITE_DIALOG_OPEN", value: true })
					}
				>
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
							People with access to {state.fullOrg?.name}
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
								organizationId={state.fullOrg?.id ?? ""}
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
			) : state.invitations.length > 0 ? (
				<Card>
					<CardHeader>
						<div className="flex items-center gap-2">
							<Mail className="size-5 text-muted-foreground" />
							<CardTitle>Pending Invitations</CardTitle>
							<Badge variant="secondary">{state.invitations.length}</Badge>
						</div>
						<CardDescription>
							Invitations that haven't been accepted yet
						</CardDescription>
					</CardHeader>
					<CardContent>
						<ul className="divide-y">
							{state.invitations.map((invitation) => (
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
											disabled={state.cancellingInvitationId === invitation.id}
											onClick={() =>
												dispatch({
													type: "OPEN_CANCEL_DIALOG",
													invitation,
												})
											}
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
				onOpenChange={(value) =>
					dispatch({ type: "SET_INVITE_DIALOG_OPEN", value })
				}
				open={state.inviteDialogOpen}
				organizationId={state.fullOrg?.id ?? ""}
			/>

			{/* Cancel Invitation Dialog */}
			<AlertDialog
				onOpenChange={(value) =>
					!value && dispatch({ type: "CLOSE_CANCEL_DIALOG" })
				}
				open={state.cancelDialogOpen}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Cancel Invitation</AlertDialogTitle>
						<AlertDialogDescription>
							Cancel the invitation for {state.invitationToCancel?.email}? They
							will not be able to accept it.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel
							onClick={() => dispatch({ type: "CLOSE_CANCEL_DIALOG" })}
						>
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
