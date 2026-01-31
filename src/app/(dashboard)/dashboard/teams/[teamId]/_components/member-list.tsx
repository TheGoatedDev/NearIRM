"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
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
import { api } from "@/trpc/react";

interface Member {
	id: string;
	userId: string;
	userName: string;
	userEmail: string;
	role: string;
	addedAt: Date;
}

interface MemberListProps {
	members: Member[];
	teamId: string;
	organizationId: string;
}

export function MemberList({
	members,
	teamId,
	organizationId,
}: MemberListProps) {
	const [memberToRemove, setMemberToRemove] = useState<Member | null>(null);
	const utils = api.useUtils();

	const updateRoleMutation = api.teams.updateMemberRole.useMutation({
		onSuccess: () => {
			toast.success("Member role updated");
			void utils.teams.get.invalidate({ organizationId, teamId });
		},
		onError: (error) => {
			toast.error(error.message || "Failed to update member role");
		},
	});

	const removeMemberMutation = api.teams.removeMember.useMutation({
		onSuccess: () => {
			toast.success("Member removed from team");
			void utils.teams.get.invalidate({ organizationId, teamId });
			setMemberToRemove(null);
		},
		onError: (error) => {
			toast.error(error.message || "Failed to remove member");
			setMemberToRemove(null);
		},
	});

	const handleRoleChange = (userId: string, newRole: string) => {
		if (newRole !== "member" && newRole !== "admin") return;

		updateRoleMutation.mutate({
			organizationId,
			teamId,
			userId,
			newRole: newRole as "member" | "admin",
		});
	};

	const handleRemoveMember = () => {
		if (!memberToRemove) return;

		removeMemberMutation.mutate({
			organizationId,
			teamId,
			userId: memberToRemove.userId,
		});
	};

	if (members.length === 0) {
		return (
			<div className="flex items-center justify-center rounded-lg border border-dashed p-12">
				<div className="text-center">
					<p className="text-muted-foreground">No members yet</p>
				</div>
			</div>
		);
	}

	return (
		<>
			<div className="space-y-2">
				{members.map((member) => (
					<div
						key={member.id}
						className="flex items-center justify-between rounded-lg border p-4"
					>
						<div className="flex items-center gap-3">
							<Avatar>
								<AvatarImage src={""} alt={member.userName ?? ""} />
								<AvatarFallback>
									{member.userName?.charAt(0).toUpperCase() ?? "?"}
								</AvatarFallback>
							</Avatar>
							<div>
								<p className="font-medium">{member.userName}</p>
								<p className="text-muted-foreground text-sm">
									{member.userEmail}
								</p>
								<p className="text-muted-foreground text-xs">
									Joined{" "}
									{new Date(member.addedAt).toLocaleDateString("en-US", {
										year: "numeric",
										month: "short",
										day: "numeric",
									})}
								</p>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<Select
								value={member.role}
								onValueChange={(value) =>
									handleRoleChange(member.userId, value)
								}
								disabled={updateRoleMutation.isPending}
							>
								<SelectTrigger className="w-32">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="member">Member</SelectItem>
									<SelectItem value="admin">Admin</SelectItem>
								</SelectContent>
							</Select>
							<Button
								variant="ghost"
								size="icon"
								onClick={() => setMemberToRemove(member)}
								disabled={removeMemberMutation.isPending}
							>
								<Trash2 className="size-4 text-destructive" />
							</Button>
						</div>
					</div>
				))}
			</div>

			{/* Remove member confirmation dialog */}
			<AlertDialog
				open={Boolean(memberToRemove)}
				onOpenChange={(open) => {
					if (!open) setMemberToRemove(null);
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remove team member</AlertDialogTitle>
						<AlertDialogDescription>
							Are you sure you want to remove{" "}
							<span className="font-semibold">
								{memberToRemove?.userName}
							</span>{" "}
							from this team? They will lose access to team resources.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleRemoveMember}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Remove
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
