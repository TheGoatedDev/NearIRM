"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";
import { api } from "@/trpc/react";
import { usePageHeader } from "../../../../_components/page-header-context";
import { PolicyForm } from "./policy-form";

interface PolicyDetailContentProps {
	mode: "create" | "edit";
	policyId?: string;
}

export function PolicyDetailContent({
	mode,
	policyId,
}: PolicyDetailContentProps) {
	const { data: activeOrganization } = authClient.useActiveOrganization();
	const { setHeader } = usePageHeader();

	const { data: policy, isPending } = api.policies.get.useQuery(
		{
			organizationId: activeOrganization?.id ?? "",
			policyId: policyId ?? "",
		},
		{
			enabled:
				mode === "edit" && Boolean(activeOrganization?.id) && Boolean(policyId),
		},
	);

	// Update page header
	useEffect(() => {
		if (mode === "create") {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Policies", href: "/dashboard/policies" },
					{ label: "New Policy" },
				],
				title: "Create Policy",
			});
		} else if (policy) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Policies", href: "/dashboard/policies" },
					{ label: policy.name },
				],
				title: policy.name,
			});
		} else if (isPending) {
			setHeader({
				breadcrumbs: [
					{ label: "Dashboard", href: "/dashboard" },
					{ label: "Policies", href: "/dashboard/policies" },
				],
				title: "Loading...",
			});
		}
	}, [mode, policy, isPending, setHeader]);

	// No organization selected
	if (!activeOrganization) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">No organization selected</h2>
					<p className="mt-2 text-muted-foreground">
						Please select an organization from the sidebar.
					</p>
				</div>
			</div>
		);
	}

	// Loading state for edit mode
	if (mode === "edit" && isPending) {
		return (
			<div className="flex flex-col gap-6">
				<Skeleton className="h-32 w-full" />
				<Skeleton className="h-64 w-full" />
			</div>
		);
	}

	// 404 for edit mode when policy not found
	if (mode === "edit" && !policy) {
		return (
			<div className="flex flex-1 items-center justify-center">
				<div className="text-center">
					<h2 className="font-semibold text-xl">Policy not found</h2>
					<p className="mt-2 mb-4 text-muted-foreground">
						The policy you are looking for does not exist.
					</p>
					<Button asChild>
						<Link href="/dashboard/policies">Back to Policies</Link>
					</Button>
				</div>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-6">
			{/* Back button */}
			<div>
				<Button asChild size="sm" variant="ghost">
					<Link href="/dashboard/policies">
						<ArrowLeft className="mr-2 size-4" />
						Back to Policies
					</Link>
				</Button>
			</div>

			{/* Form */}
			<PolicyForm
				mode={mode}
				organizationId={activeOrganization.id}
				policy={mode === "edit" ? policy : undefined}
			/>
		</div>
	);
}
