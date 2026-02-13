"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/trpc/react";

interface AddMemberDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	teamId: string;
	organizationId: string;
}

export function AddMemberDialog({
	open,
	onOpenChange,
	teamId,
	organizationId,
}: AddMemberDialogProps) {
	const [searchQuery, setSearchQuery] = useState("");
	const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
	const [selectedRole, setSelectedRole] = useState<"member" | "admin">(
		"member",
	);
	const utils = api.useUtils();

	// Query org members excluding current team members
	const { data: orgMembers, isPending } = api.teams.listOrgMembers.useQuery(
		{
			organizationId,
			excludeTeamId: teamId,
		},
		{
			enabled: open && Boolean(organizationId),
		},
	);

	const addMemberMutation = api.teams.addMember.useMutation({
		onSuccess: () => {
			toast.success("Member added to team");
			void utils.teams.get.invalidate({ organizationId, teamId });
			// Reset form and close
			setSelectedUserId(null);
			setSearchQuery("");
			setSelectedRole("member");
			onOpenChange(false);
		},
		onError: (error) => {
			toast.error(error.message || "Failed to add member");
		},
	});

	const handleSubmit = () => {
		if (!selectedUserId) {
			toast.error("Please select a member");
			return;
		}

		addMemberMutation.mutate({
			organizationId,
			teamId,
			userId: selectedUserId,
			role: selectedRole,
		});
	};

	// Filter members by search query
	const filteredMembers =
		orgMembers?.filter(
			(member: NonNullable<typeof orgMembers>[number]) =>
				member.userName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
				member.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()),
		) ?? [];

	return (
		<Dialog onOpenChange={onOpenChange} open={open}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Add team member</DialogTitle>
					<DialogDescription>
						Add an organization member to this team.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					{/* Search input */}
					<div className="space-y-2">
						<Label>Search members</Label>
						<Input
							onChange={(e) => setSearchQuery(e.target.value)}
							placeholder="Search by name or email..."
							value={searchQuery}
						/>
					</div>

					{/* Member list */}
					<div className="space-y-2">
						<Label>Select member</Label>
						{isPending ? (
							<div className="space-y-2">
								<Skeleton className="h-16 w-full" />
								<Skeleton className="h-16 w-full" />
								<Skeleton className="h-16 w-full" />
							</div>
						) : filteredMembers.length === 0 ? (
							<div className="flex items-center justify-center rounded-lg border border-dashed p-8">
								<p className="text-muted-foreground text-sm">
									{searchQuery
										? "No members found"
										: "All organization members are already in this team"}
								</p>
							</div>
						) : (
							<ScrollArea className="h-64 rounded-md border">
								<div className="space-y-1 p-2">
									{filteredMembers.map(
										(member: (typeof filteredMembers)[number]) => (
											<button
												className={`flex w-full items-center gap-3 rounded-md p-3 text-left transition-colors hover:bg-accent ${
													selectedUserId === member.userId ? "bg-accent" : ""
												}`}
												key={member.userId}
												onClick={() => setSelectedUserId(member.userId)}
												type="button"
											>
												<Avatar>
													<AvatarImage
														alt={member.userName ?? ""}
														src={member.userImage ?? ""}
													/>
													<AvatarFallback>
														{member.userName?.charAt(0).toUpperCase() ?? "?"}
													</AvatarFallback>
												</Avatar>
												<div className="flex-1">
													<p className="font-medium text-sm">
														{member.userName}
													</p>
													<p className="text-muted-foreground text-xs">
														{member.userEmail}
													</p>
												</div>
											</button>
										),
									)}
								</div>
							</ScrollArea>
						)}
					</div>

					{/* Role selector */}
					<div className="space-y-2">
						<Label>Role</Label>
						<Select
							onValueChange={(value: "member" | "admin") =>
								setSelectedRole(value)
							}
							value={selectedRole}
						>
							<SelectTrigger>
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="member">Member</SelectItem>
								<SelectItem value="admin">Admin</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</div>

				<DialogFooter>
					<Button
						disabled={addMemberMutation.isPending}
						onClick={() => onOpenChange(false)}
						variant="outline"
					>
						Cancel
					</Button>
					<Button
						disabled={!selectedUserId || addMemberMutation.isPending}
						onClick={handleSubmit}
					>
						Add Member
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
