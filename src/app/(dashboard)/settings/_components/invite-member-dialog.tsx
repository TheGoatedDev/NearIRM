"use client";

import { useState } from "react";
import { toast } from "sonner";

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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { authClient } from "@/server/better-auth/client";

interface InviteMemberDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	organizationId: string;
	onInvited: () => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function InviteMemberDialog({
	open,
	onOpenChange,
	organizationId,
	onInvited,
}: InviteMemberDialogProps) {
	const [email, setEmail] = useState("");
	const [role, setRole] = useState<"member" | "admin">("member");
	const [emailError, setEmailError] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const validateEmail = (value: string): boolean => {
		if (!value) {
			setEmailError("Email is required");
			return false;
		}
		if (!EMAIL_REGEX.test(value)) {
			setEmailError("Invalid email address");
			return false;
		}
		setEmailError("");
		return true;
	};

	const handleEmailBlur = () => {
		if (email) {
			validateEmail(email);
		}
	};

	const handleInvite = async () => {
		if (!validateEmail(email)) {
			return;
		}

		setIsSubmitting(true);

		try {
			const result = await authClient.organization.inviteMember({
				organizationId,
				email,
				role,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to send invitation");
			} else {
				toast.success(`Invitation sent to ${email}`);
				onInvited();
				handleClose();
			}
		} catch {
			toast.error("Failed to send invitation");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleClose = () => {
		setEmail("");
		setRole("member");
		setEmailError("");
		setIsSubmitting(false);
		onOpenChange(false);
	};

	const handleOpenChange = (newOpen: boolean) => {
		if (!newOpen) {
			handleClose();
		} else {
			onOpenChange(true);
		}
	};

	return (
		<Dialog onOpenChange={handleOpenChange} open={open}>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Invite Member</DialogTitle>
					<DialogDescription>
						Send an invitation to join this organization.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="email">Email address</Label>
						<Input
							id="email"
							onBlur={handleEmailBlur}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="colleague@example.com"
							type="email"
							value={email}
						/>
						{emailError && (
							<p className="text-sm text-destructive">{emailError}</p>
						)}
					</div>

					<div className="space-y-2">
						<Label htmlFor="role">Role</Label>
						<Select
							onValueChange={(value) =>
								setRole(value as "member" | "admin")
							}
							value={role}
						>
							<SelectTrigger className="w-full" id="role">
								<SelectValue placeholder="Select a role" />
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
						disabled={isSubmitting}
						onClick={() => handleClose()}
						variant="outline"
					>
						Cancel
					</Button>
					<Button disabled={isSubmitting || !email} onClick={handleInvite}>
						{isSubmitting ? "Sending..." : "Send Invitation"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
