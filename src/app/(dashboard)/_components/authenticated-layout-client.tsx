"use client";

import Link from "next/link";
import { AppSidebar } from "@/components/app-sidebar";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TRPCReactProvider } from "@/trpc/react";
import { PageHeaderProvider, usePageHeader } from "./page-header-context";
import { SubscriptionBanner } from "./subscription-banner";

interface AuthenticatedLayoutClientProps {
	children: React.ReactNode;
	user: {
		name?: string | null;
		email?: string | null;
		image?: string | null;
	};
	signOutAction: () => Promise<void>;
}

function HeaderContent() {
	const { state } = usePageHeader();

	return (
		<div className="flex flex-1 flex-col justify-center gap-0.5">
			{/* Page Title */}
			<h1 className="font-semibold text-base leading-tight">{state.title}</h1>
			{/* Breadcrumbs */}
			{state.breadcrumbs.length > 0 && (
				<Breadcrumb>
					<BreadcrumbList className="text-xs">
						{state.breadcrumbs.map((crumb, index) => (
							<BreadcrumbItem key={crumb.label}>
								{index > 0 && <BreadcrumbSeparator />}
								{crumb.href ? (
									<BreadcrumbLink asChild>
										<Link href={crumb.href}>{crumb.label}</Link>
									</BreadcrumbLink>
								) : (
									<BreadcrumbPage>{crumb.label}</BreadcrumbPage>
								)}
							</BreadcrumbItem>
						))}
					</BreadcrumbList>
				</Breadcrumb>
			)}
		</div>
	);
}

export function AuthenticatedLayoutClient({
	children,
	user,
	signOutAction,
}: AuthenticatedLayoutClientProps) {
	return (
		<TRPCReactProvider>
			<TooltipProvider>
				<PageHeaderProvider>
					<SidebarProvider>
						<AppSidebar onSignOut={signOutAction} user={user} />
						<SidebarInset>
							<header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
								<SidebarTrigger className="-ml-1" />
								<Separator className="mr-2 h-4" orientation="vertical" />
								<HeaderContent />
							</header>
							<SubscriptionBanner />
							<main className="flex min-h-0 flex-1 flex-col gap-6 p-6">
								{children}
							</main>
						</SidebarInset>
					</SidebarProvider>
				</PageHeaderProvider>
				<Toaster position="bottom-right" richColors />
			</TooltipProvider>
		</TRPCReactProvider>
	);
}
