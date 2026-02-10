"use client";

import { formatDistanceToNow } from "date-fns";
import { Activity, AlertCircle, Building2, Users, Zap } from "lucide-react";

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
import { InlineEditInput } from "./_components/inline-edit-input";

export default function SettingsPage() {
	const {
		data: org,
		isPending: orgLoading,
		refetch: refetchOrg,
	} = authClient.useActiveOrganization();
	const { data: session } = authClient.useSession();

	// Fetch usage stats
	const { data: orgMembers } = api.teams.listOrgMembers.useQuery(
		{ organizationId: org?.id ?? "" },
		{ enabled: !!org?.id },
	);
	const { data: integrations } = api.integrations.list.useQuery(
		{ organizationId: org?.id ?? "" },
		{ enabled: !!org?.id },
	);
	const { data: alerts } = api.alert.list.useQuery(
		{ organizationId: org?.id ?? "" },
		{ enabled: !!org?.id },
	);

	const handleNameSaved = () => {
		refetchOrg();
	};

	// No organization selected
	if (!org && !orgLoading) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Select an organization to manage settings.
					</p>
				</div>
			</div>
		);
	}

	// Loading state
	if (orgLoading) {
		return (
			<div className="space-y-6">
				<div>
					<Skeleton className="h-7 w-32" />
					<Skeleton className="mt-1 h-4 w-64" />
				</div>
				<Skeleton className="h-48" />
				<Skeleton className="h-32" />
			</div>
		);
	}

	const createdAt = org?.createdAt
		? formatDistanceToNow(new Date(org.createdAt), { addSuffix: true })
		: "Unknown";

	return (
		<div className="space-y-6">
			{/* Header */}
			<div>
				<h2 className="font-semibold text-lg">Organization</h2>
				<p className="text-muted-foreground text-sm">
					Manage your organization settings.
				</p>
			</div>

			{/* Organization Details Card */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Building2 className="size-5" />
						Organization Details
					</CardTitle>
				</CardHeader>
				<CardContent>
					<dl className="space-y-4">
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Name
							</dt>
							<dd>
								{org?.id && org?.name ? (
									<InlineEditInput
										onSaved={handleNameSaved}
										organizationId={org.id}
										value={org.name}
									/>
								) : (
									<Skeleton className="h-6 w-40" />
								)}
							</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Slug
							</dt>
							<dd className="text-sm">{org?.slug ?? "N/A"}</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Owner
							</dt>
							<dd className="text-sm">{session?.user?.email ?? "Unknown"}</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								Created
							</dt>
							<dd className="text-sm">{createdAt}</dd>
						</div>
						<div className="flex flex-col gap-1">
							<dt className="font-medium text-muted-foreground text-sm">
								<span className="flex items-center gap-1">
									<Users className="size-4" />
									Members
								</span>
							</dt>
							<dd className="text-sm">
								{org?.members?.length ?? 1} member
								{(org?.members?.length ?? 1) !== 1 ? "s" : ""}
							</dd>
						</div>
					</dl>
				</CardContent>
			</Card>

			{/* Usage Stats Card */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Activity className="size-5" />
						Usage This Period
					</CardTitle>
					<CardDescription>
						Your organization's activity metrics
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="grid gap-4 sm:grid-cols-3">
						{/* Team Members */}
						<div className="flex items-start gap-3 rounded-lg border border-border p-4">
							<Users className="mt-0.5 size-5 text-muted-foreground" />
							<div>
								<p className="font-bold text-2xl">{orgMembers?.length ?? 0}</p>
								<p className="text-muted-foreground text-sm">Team Members</p>
							</div>
						</div>

						{/* Active Integrations */}
						<div className="flex items-start gap-3 rounded-lg border border-border p-4">
							<Zap className="mt-0.5 size-5 text-muted-foreground" />
							<div>
								<p className="font-bold text-2xl">
									{integrations?.length ?? 0}
								</p>
								<p className="text-muted-foreground text-sm">
									Active Integrations
								</p>
							</div>
						</div>

						{/* Alerts This Period */}
						<div className="flex items-start gap-3 rounded-lg border border-border p-4">
							<AlertCircle className="mt-0.5 size-5 text-muted-foreground" />
							<div>
								<p className="font-bold text-2xl">{alerts?.length ?? 0}</p>
								<p className="text-muted-foreground text-sm">Total Alerts</p>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	);
}
