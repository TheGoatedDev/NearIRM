"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { useSetPageHeader } from "../../../_components/page-header-context";
import { PoliciesList } from "./policies-list";
import { SuppressionWindowsSection } from "./suppression-windows-section";

export function PoliciesPageContent() {
	const { data: activeOrganization } = authClient.useActiveOrganization();

	// Set page header
	useSetPageHeader({
		breadcrumbs: [
			{ label: "Dashboard", href: "/dashboard" },
			{ label: "Policies" },
		],
		title: "Notification Policies",
	});

	const { data: policies, isPending } = api.policies.list.useQuery(
		{ organizationId: activeOrganization?.id ?? "" },
		{ enabled: Boolean(activeOrganization?.id) },
	);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Please select an organization from the sidebar to view policies.
					</p>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Header with create button */}
			<div className="flex items-center justify-end">
				<Button asChild>
					<Link href="/dashboard/policies/new">
						<Plus className="mr-2 size-4" />
						Create Policy
					</Link>
				</Button>
			</div>

			{/* Content */}
			{isPending ? (
				<div className="space-y-2">
					<Skeleton className="h-10 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
					<Skeleton className="h-16 w-full" />
				</div>
			) : policies && policies.length > 0 ? (
				<PoliciesList
					organizationId={activeOrganization.id}
					policies={policies}
				/>
			) : (
				<div className="flex flex-1 items-center justify-center rounded-lg border border-dashed p-12">
					<div className="text-center">
						<h2 className="font-semibold text-xl">No policies yet</h2>
						<p className="mt-2 mb-4 text-muted-foreground">
							Get started by creating your first notification policy.
						</p>
						<Button asChild>
							<Link href="/dashboard/policies/new">
								<Plus className="mr-2 size-4" />
								Create Policy
							</Link>
						</Button>
					</div>
				</div>
			)}

			{/* Suppression Windows Section */}
			<SuppressionWindowsSection organizationId={activeOrganization.id} />
		</div>
	);
}
