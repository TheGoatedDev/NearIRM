"use client";

import { Crown, Trash2 } from "lucide-react";
import { useState } from "react";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authClient } from "@/server/better-auth/client";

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

interface MemberListProps {
	members: Member[];
	currentUserId: string;
	organizationId: string;
	onMemberRemoved: () => void;
}

function getInitials(name: string | undefined): string {
	if (!name) return "?";
	return name
		.split(" ")
		.map((part) => part[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);
}

export function MemberList({
	members,
	currentUserId,
	organizationId,
	onMemberRemoved,
}: MemberListProps) {
	const [removingMemberId, setRemovingMemberId] = useState<string | null>(null);
	const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
	const [memberToDelete, setMemberToDelete] = useState<Member | null>(null);

	const handleOpenDeleteDialog = (member: Member) => {
		setMemberToDelete(member);
		setDeleteDialogOpen(true);
	};

	const handleRemoveMember = async () => {
		if (!memberToDelete) return;

		setRemovingMemberId(memberToDelete.id);
		setDeleteDialogOpen(false);

		try {
			const result = await authClient.organization.removeMember({
				memberIdOrEmail: memberToDelete.userId,
				organizationId,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to remove member");
			} else {
				toast.success("Member removed");
				onMemberRemoved();
			}
		} catch {
			toast.error("Failed to remove member");
		} finally {
			setRemovingMemberId(null);
			setMemberToDelete(null);
		}
	};

	const handleCancelDelete = () => {
		setDeleteDialogOpen(false);
		setMemberToDelete(null);
	};

	return (
		<>
			<ul className="divide-y">
				{members.map((member) => {
					const canRemove =
						currentUserId !== member.userId && member.role !== "owner";

					return (
						<li
							className="flex items-center justify-between py-4 first:pt-0 last:pb-0"
							key={member.id}
						>
							<div className="flex items-center gap-3">
								<Avatar>
									{member.user?.image && (
										<AvatarImage
											alt={member.user?.name}
											src={member.user?.image}
										/>
									)}
									<AvatarFallback>
										{getInitials(member.user?.name)}
									</AvatarFallback>
								</Avatar>
								<div>
									<p className="font-medium">{member.user?.name}</p>
									<p className="text-muted-foreground text-sm">
										{member.user?.email}
									</p>
								</div>
							</div>
							<div className="flex items-center gap-3">
								{member.role === "owner" ? (
									<Badge
										className="flex items-center gap-1"
										variant="secondary"
									>
										<Crown className="size-3" />
										Owner
									</Badge>
								) : member.role === "admin" ? (
									<Badge variant="secondary">Admin</Badge>
								) : (
									<Badge variant="outline">Member</Badge>
								)}
								{canRemove && (
									<Button
										disabled={removingMemberId === member.id}
										onClick={() => handleOpenDeleteDialog(member)}
										size="icon"
										variant="ghost"
									>
										<Trash2 className="size-4 text-destructive" />
										<span className="sr-only">Remove member</span>
									</Button>
								)}
							</div>
						</li>
					);
				})}
			</ul>

			<AlertDialog onOpenChange={setDeleteDialogOpen} open={deleteDialogOpen}>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remove Member</AlertDialogTitle>
						<AlertDialogDescription>
							Remove {memberToDelete?.user?.name} from this organization? They
							will lose access immediately.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel onClick={handleCancelDelete}>
							Cancel
						</AlertDialogCancel>
						<AlertDialogAction
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
							onClick={handleRemoveMember}
						>
							Remove
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
