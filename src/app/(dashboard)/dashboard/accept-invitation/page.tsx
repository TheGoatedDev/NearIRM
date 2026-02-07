"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";

interface Invitation {
	id: string;
	organizationId: string;
	email: string;
	role: string | null;
	status: string;
	expiresAt: Date;
	organization: {
		id: string;
		name: string;
		slug: string;
	};
}

function AcceptInvitationContent() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const invitationId = searchParams.get("id");

	const [invitation, setInvitation] = useState<Invitation | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [isAccepting, setIsAccepting] = useState(false);
	const [isDeclining, setIsDeclining] = useState(false);

	useEffect(() => {
		const fetchInvitation = async () => {
			if (!invitationId) {
				setError("No invitation ID provided");
				setLoading(false);
				return;
			}

			try {
				const result = await authClient.organization.getInvitation({
					query: { id: invitationId },
				});

				if (result.error) {
					if (result.error.status === 404) {
						setError("Invitation not found or has expired");
					} else {
						setError(result.error.message ?? "Failed to load invitation");
					}
				} else if (result.data) {
					const data = result.data as unknown as Invitation;
					setInvitation(data);
				}
			} catch {
				setError("Failed to load invitation");
			} finally {
				setLoading(false);
			}
		};

		fetchInvitation();
	}, [invitationId]);

	const handleAccept = async () => {
		if (!invitationId) return;

		setIsAccepting(true);

		try {
			const result = await authClient.organization.acceptInvitation({
				invitationId,
			});

			if (result.error) {
				if (result.error.message?.includes("YOU_ARE_NOT_THE_RECIPIENT")) {
					toast.error("This invitation was sent to a different email address");
				} else {
					toast.error(result.error.message ?? "Failed to accept invitation");
				}
			} else {
				// Set the newly joined org as active before navigating
				if (invitation?.organizationId) {
					await authClient.organization.setActive({
						organizationId: invitation.organizationId,
					});
				}
				toast.success(
					`Joined ${invitation?.organization?.name ?? "the organization"}!`,
				);
				router.push("/dashboard");
			}
		} catch {
			toast.error("Failed to accept invitation");
		} finally {
			setIsAccepting(false);
		}
	};

	const handleDecline = async () => {
		if (!invitationId) return;

		setIsDeclining(true);

		try {
			const result = await authClient.organization.rejectInvitation({
				invitationId,
			});

			if (result.error) {
				toast.error(result.error.message ?? "Failed to decline invitation");
			} else {
				toast.success("Invitation declined");
				router.push("/dashboard");
			}
		} catch {
			toast.error("Failed to decline invitation");
		} finally {
			setIsDeclining(false);
		}
	};

	if (loading) {
		return (
			<div className="flex min-h-screen items-center justify-center p-4">
				<Card className="w-full max-w-md">
					<CardHeader>
						<Skeleton className="h-6 w-48" />
						<Skeleton className="mt-2 h-4 w-64" />
					</CardHeader>
					<CardContent>
						<Skeleton className="h-20" />
					</CardContent>
				</Card>
			</div>
		);
	}

	if (error) {
		return (
			<div className="flex min-h-screen items-center justify-center p-4">
				<Card className="w-full max-w-md">
					<CardHeader>
						<CardTitle className="text-destructive">Error</CardTitle>
						<CardDescription>{error}</CardDescription>
					</CardHeader>
					<CardFooter>
						<Button onClick={() => router.push("/dashboard")} variant="outline">
							Go to Dashboard
						</Button>
					</CardFooter>
				</Card>
			</div>
		);
	}

	if (!invitation) {
		return null;
	}

	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<Card className="w-full max-w-md">
				<CardHeader>
					<CardTitle>Organization Invitation</CardTitle>
					<CardDescription>
						You've been invited to join {invitation.organization?.name}
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="rounded-lg border bg-muted/50 p-4">
						<div className="space-y-2">
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground text-sm">
									Organization
								</span>
								<span className="font-medium">
									{invitation.organization?.name}
								</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-muted-foreground text-sm">Role</span>
								<Badge variant="secondary">
									{invitation.role ?? "member"}
								</Badge>
							</div>
						</div>
					</div>
					<p className="text-muted-foreground text-sm">
						By accepting, you'll gain access to this organization and its
						resources.
					</p>
				</CardContent>
				<CardFooter className="flex gap-2">
					<Button
						className="flex-1"
						disabled={isDeclining}
						onClick={handleDecline}
						variant="outline"
					>
						{isDeclining ? "Declining..." : "Decline"}
					</Button>
					<Button
						className="flex-1"
						disabled={isAccepting}
						onClick={handleAccept}
					>
						{isAccepting ? "Accepting..." : "Accept Invitation"}
					</Button>
				</CardFooter>
			</Card>
		</div>
	);
}

export default function AcceptInvitationPage() {
	return (
		<Suspense
			fallback={
				<div className="flex min-h-screen items-center justify-center p-4">
					<Card className="w-full max-w-md">
						<CardHeader>
							<Skeleton className="h-6 w-48" />
							<Skeleton className="mt-2 h-4 w-64" />
						</CardHeader>
						<CardContent>
							<Skeleton className="h-20" />
						</CardContent>
					</Card>
				</div>
			}
		>
			<AcceptInvitationContent />
		</Suspense>
	);
}
