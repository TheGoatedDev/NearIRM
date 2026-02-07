"use client";

import { AlertTriangle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { usePageHeader } from "../../_components/page-header-context";
import { PreferenceTierCard } from "./_components/preference-tier-card";
import { WhatsAppVerificationDialog } from "./_components/whatsapp-verification-dialog";

type Channel = "push" | "whatsapp_message" | "whatsapp_call";

export default function ProfilePage() {
	const { setHeader } = usePageHeader();

	useEffect(() => {
		setHeader({
			title: "Profile",
			breadcrumbs: [{ label: "Profile" }],
		});
	}, [setHeader]);

	const { data: session, isPending: sessionPending } =
		authClient.useSession();
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const [whatsAppDialogOpen, setWhatsAppDialogOpen] = useState(false);

	const organizationId = activeOrganization?.id ?? "";

	const {
		data: preferences,
		isPending: preferencesPending,
		refetch,
	} = api.preferences.get.useQuery(
		{ organizationId },
		{ enabled: Boolean(organizationId) },
	);

	const { data: availableChannels } =
		api.preferences.getAvailableChannels.useQuery(
			{ organizationId },
			{ enabled: Boolean(organizationId) },
		);

	const updateMutation = api.preferences.update.useMutation({
		onSuccess: () => {
			toast.success("Preferences updated");
			refetch();
		},
		onError: (error) => {
			toast.error(error.message);
		},
	});

	const handleChannelChange = (
		tier: "standard" | "important" | "critical",
		channel: string,
	) => {
		const typedChannel = channel as Channel;
		const updateData: {
			organizationId: string;
			standardChannel?: Channel;
			importantChannel?: Channel;
			criticalChannel?: Channel;
		} = { organizationId };

		if (tier === "standard") {
			updateData.standardChannel = typedChannel;
		} else if (tier === "important") {
			updateData.importantChannel = typedChannel;
		} else {
			updateData.criticalChannel = typedChannel;
		}

		updateMutation.mutate(updateData);
	};

	const handleWhatsAppSetupComplete = () => {
		setWhatsAppDialogOpen(false);
		refetch();
	};

	const whatsappVerified = preferences?.whatsappVerified ?? false;

	return (
		<div className="mx-auto max-w-2xl space-y-6">
			{/* User Info */}
			<div>
				<h2 className="font-semibold text-lg">User Info</h2>
				<p className="text-muted-foreground text-sm">
					Your personal account details.
				</p>
			</div>

			{sessionPending ? (
				<Card>
					<CardContent className="py-6">
						<div className="flex items-center gap-4">
							<Skeleton className="size-16 rounded-full" />
							<div className="space-y-2">
								<Skeleton className="h-5 w-40" />
								<Skeleton className="h-4 w-56" />
							</div>
						</div>
					</CardContent>
				</Card>
			) : (
				<Card>
					<CardHeader>
						<CardTitle>Account</CardTitle>
						<CardDescription>
							Your personal information.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="flex items-center gap-4">
							<Avatar className="size-16">
								<AvatarImage
									alt={session?.user?.name ?? "User"}
									src={session?.user?.image ?? undefined}
								/>
								<AvatarFallback className="text-lg">
									{session?.user?.name
										?.split(" ")
										.map((n) => n[0])
										.join("")
										.toUpperCase() ?? "U"}
								</AvatarFallback>
							</Avatar>
							<div>
								<p className="font-medium text-lg">
									{session?.user?.name ?? "Unknown"}
								</p>
								<p className="text-muted-foreground text-sm">
									{session?.user?.email ?? ""}
								</p>
							</div>
						</div>
					</CardContent>
				</Card>
			)}

			{/* Notification Preferences */}
			<div>
				<h2 className="font-semibold text-lg">Notification Preferences</h2>
				<p className="text-muted-foreground text-sm">
					Configure how you receive notifications at different severity levels.
				</p>
			</div>

			{/* No organization selected */}
			{!activeOrganization && (
				<Card>
					<CardContent className="py-6">
						<p className="text-center text-muted-foreground">
							Select an organization to manage notification preferences.
						</p>
					</CardContent>
				</Card>
			)}

			{activeOrganization && (
				<>
					{/* WhatsApp setup banner */}
					{!preferencesPending && !whatsappVerified && (
						<div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/50">
							<AlertTriangle className="size-5 text-amber-600 dark:text-amber-400" />
							<div className="flex-1">
								<p className="font-medium text-amber-800 text-sm dark:text-amber-200">
									Set up WhatsApp to enable WhatsApp notifications
								</p>
								<p className="text-amber-700 text-sm dark:text-amber-300">
									WhatsApp channels are disabled until you verify your phone
									number.
								</p>
							</div>
							<button
								className="font-medium text-amber-800 text-sm underline hover:no-underline dark:text-amber-200"
								onClick={() => setWhatsAppDialogOpen(true)}
								type="button"
							>
								Set up now
							</button>
						</div>
					)}

					{/* Tier cards grid */}
					{preferencesPending ? (
						<div className="grid gap-6 md:grid-cols-3">
							<Skeleton className="h-[220px]" />
							<Skeleton className="h-[220px]" />
							<Skeleton className="h-[220px]" />
						</div>
					) : (
						<div className="grid gap-6 md:grid-cols-3">
							<PreferenceTierCard
								currentChannel={preferences?.standardChannel ?? null}
								disabled={updateMutation.isPending}
								enabledChannels={availableChannels?.escalationChannels}
								onChannelChange={(channel) =>
									handleChannelChange("standard", channel)
								}
								onSetupWhatsApp={() => setWhatsAppDialogOpen(true)}
								tier="standard"
								whatsappVerified={whatsappVerified}
							/>
							<PreferenceTierCard
								currentChannel={preferences?.importantChannel ?? null}
								disabled={updateMutation.isPending}
								enabledChannels={availableChannels?.escalationChannels}
								onChannelChange={(channel) =>
									handleChannelChange("important", channel)
								}
								onSetupWhatsApp={() => setWhatsAppDialogOpen(true)}
								tier="important"
								whatsappVerified={whatsappVerified}
							/>
							<PreferenceTierCard
								currentChannel={preferences?.criticalChannel ?? null}
								disabled={updateMutation.isPending}
								enabledChannels={availableChannels?.escalationChannels}
								onChannelChange={(channel) =>
									handleChannelChange("critical", channel)
								}
								onSetupWhatsApp={() => setWhatsAppDialogOpen(true)}
								tier="critical"
								whatsappVerified={whatsappVerified}
							/>
						</div>
					)}

					{/* WhatsApp verification dialog */}
					<WhatsAppVerificationDialog
						currentPhone={preferences?.whatsappPhoneNumber ?? null}
						onOpenChange={setWhatsAppDialogOpen}
						onVerified={handleWhatsAppSetupComplete}
						open={whatsAppDialogOpen}
						organizationId={organizationId}
					/>
				</>
			)}
		</div>
	);
}
