"use client";

import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { authClient } from "@/server/better-auth/client";

interface AuthenticatedLayoutClientProps {
	children: React.ReactNode;
	user: {
		name?: string | null;
		email?: string | null;
		image?: string | null;
	};
	signOutAction: () => Promise<void>;
}

export function AuthenticatedLayoutClient({
	children,
	user,
	signOutAction,
}: AuthenticatedLayoutClientProps) {
	const { data: activeOrganization } = authClient.useActiveOrganization();

	return (
		<SidebarProvider>
			<AppSidebar onSignOut={signOutAction} user={user} />
			<SidebarInset>
				<header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
					<SidebarTrigger className="-ml-1" />
					<Separator className="mr-2 h-4" orientation="vertical" />
					<div className="flex flex-1 items-center justify-between">
						<div>
							<h1 className="font-semibold text-lg">Dashboard</h1>
							{activeOrganization && (
								<p className="text-muted-foreground text-sm">
									{activeOrganization.name}
								</p>
							)}
						</div>
					</div>
				</header>

				<main className="flex min-h-0 flex-1 flex-col gap-6 p-6">
					{children}
				</main>
			</SidebarInset>
		</SidebarProvider>
	);
}
