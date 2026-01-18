"use client";

import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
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
	DialogTrigger,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/server/better-auth/client";

export function OrgSwitcher() {
	const { isMobile } = useSidebar();
	const {
		data: organizations,
		isPending,
		refetch,
	} = authClient.useListOrganizations();
	const { data: activeOrganization } = authClient.useActiveOrganization();

	const [dialogOpen, setDialogOpen] = useState(false);
	const [orgName, setOrgName] = useState("");
	const [orgSlug, setOrgSlug] = useState("");
	const [isCreating, setIsCreating] = useState(false);

	const handleSetActive = async (orgId: string) => {
		await authClient.organization.setActive({ organizationId: orgId });
		toast.success("Organization switched");
	};

	const handleCreateOrg = async () => {
		if (!orgName.trim()) return;
		setIsCreating(true);
		try {
			const name = orgName.trim();
			const slug = orgSlug.trim() || name.toLowerCase().replace(/\s+/g, "-");
			const result = await authClient.organization.create({ name, slug });

			// Check if there's an error in the response
			if (result.error) {
				toast.error(result.error.message || "Failed to create organization");
				return;
			}

			setOrgName("");
			setOrgSlug("");
			setDialogOpen(false);
			await refetch?.();
			toast.success("Organization created");
		} catch (error) {
			// Display the error message from the server
			const errorMessage =
				error instanceof Error
					? error.message
					: "Failed to create organization";
			toast.error(errorMessage);
		} finally {
			setIsCreating(false);
		}
	};

	if (isPending) {
		return (
			<SidebarMenu>
				<SidebarMenuItem>
					<SidebarMenuButton disabled size="lg">
						<Skeleton className="h-8 w-8 rounded-lg" />
						<div className="flex flex-1 flex-col gap-1">
							<Skeleton className="h-4 w-24" />
							<Skeleton className="h-3 w-16" />
						</div>
					</SidebarMenuButton>
				</SidebarMenuItem>
			</SidebarMenu>
		);
	}

	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<SidebarMenuButton
							className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
							size="lg"
						>
							<div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-accent text-sidebar-accent-foreground">
								<Building2 className="size-4" />
							</div>
							<div className="grid flex-1 text-left text-sm leading-tight">
								<span className="truncate font-semibold">
									{activeOrganization?.name ?? "Select org"}
								</span>
								<span className="truncate text-muted-foreground text-xs">
									{activeOrganization?.slug ?? "No organization"}
								</span>
							</div>
							<ChevronsUpDown className="ml-auto" />
						</SidebarMenuButton>
					</DropdownMenuTrigger>
					<DropdownMenuContent
						align="start"
						className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
						side={isMobile ? "bottom" : "right"}
						sideOffset={4}
					>
						<DropdownMenuLabel className="text-muted-foreground text-xs">
							Organizations
						</DropdownMenuLabel>
						{organizations?.map((org) => (
							<DropdownMenuItem
								className="gap-2 p-2"
								key={org.id}
								onClick={() => handleSetActive(org.id)}
							>
								<div className="flex size-6 items-center justify-center rounded-sm border">
									<Building2 className="size-4 shrink-0" />
								</div>
								<span className="flex-1 truncate">{org.name}</span>
								{activeOrganization?.id === org.id && (
									<Check className="size-4 text-primary" />
								)}
							</DropdownMenuItem>
						))}
						{(!organizations || organizations.length === 0) && (
							<DropdownMenuItem className="text-muted-foreground" disabled>
								No organizations
							</DropdownMenuItem>
						)}
						<DropdownMenuSeparator />
						<Dialog onOpenChange={setDialogOpen} open={dialogOpen}>
							<DialogTrigger asChild>
								<DropdownMenuItem
									className="gap-2 p-2"
									onSelect={(e) => e.preventDefault()}
								>
									<div className="flex size-6 items-center justify-center rounded-md border bg-background">
										<Plus className="size-4" />
									</div>
									<span className="font-medium text-muted-foreground">
										Create organization
									</span>
								</DropdownMenuItem>
							</DialogTrigger>
							<DialogContent>
								<DialogHeader>
									<DialogTitle>Create organization</DialogTitle>
									<DialogDescription>
										Add a new organization to manage alerts and targets.
									</DialogDescription>
								</DialogHeader>
								<div className="grid gap-4 py-4">
									<div className="grid gap-2">
										<Label htmlFor="name">Name</Label>
										<Input
											id="name"
											onChange={(e) => setOrgName(e.target.value)}
											placeholder="My Organization"
											value={orgName}
										/>
									</div>
									<div className="grid gap-2">
										<Label htmlFor="slug">Slug (optional)</Label>
										<Input
											id="slug"
											onChange={(e) => setOrgSlug(e.target.value)}
											placeholder="my-organization"
											value={orgSlug}
										/>
									</div>
								</div>
								<DialogFooter>
									<Button
										onClick={() => setDialogOpen(false)}
										variant="outline"
									>
										Cancel
									</Button>
									<Button
										disabled={!orgName.trim() || isCreating}
										onClick={handleCreateOrg}
									>
										{isCreating ? "Creating..." : "Create"}
									</Button>
								</DialogFooter>
							</DialogContent>
						</Dialog>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
