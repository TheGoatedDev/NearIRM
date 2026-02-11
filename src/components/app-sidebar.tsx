"use client";

import {
	AlertTriangle,
	Calendar,
	ChevronUp,
	LayoutDashboard,
	LogOut,
	Radio,
	Settings,
	Shield,
	User2,
	Users,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { OrgSwitcher } from "@/app/_components/org-switcher";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarGroupContent,
	SidebarGroupLabel,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarRail,
} from "@/components/ui/sidebar";

const navItems = [
	{
		title: "Dashboard",
		icon: LayoutDashboard,
		href: "/dashboard",
	},
	{
		title: "Teams",
		icon: Users,
		href: "/dashboard/teams",
	},
	{
		title: "Alerts",
		icon: AlertTriangle,
		href: "/dashboard/alerts",
	},
	{
		title: "Schedules",
		icon: Calendar,
		href: "/dashboard/schedules",
	},
	{
		title: "Policies",
		icon: Shield,
		href: "/dashboard/policies",
	},
	{
		title: "Targets",
		icon: Radio,
		href: "/dashboard/targets",
	},
	{
		title: "Settings",
		icon: Settings,
		href: "/dashboard/settings",
	},
];

interface AppSidebarProps {
	user?: {
		name?: string | null;
		email?: string | null;
		image?: string | null;
	} | null;
	onSignOut?: () => void;
}

export function AppSidebar({ user, onSignOut }: AppSidebarProps) {
	const pathname = usePathname();

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader>
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton asChild size="lg" tooltip="IRM Alerts">
							<Link className="gap-3 pl-2" href="/dashboard">
								<div className="flex aspect-square size-6 items-center justify-center">
									<Image
										alt="NearLunar"
										height={24}
										src="/nearlunar.svg"
										width={24}
									/>
								</div>
								<div className="flex flex-col gap-0.5 leading-none">
									<span className="font-semibold">NearIRM</span>
									<span className="text-muted-foreground text-xs">
										Incident Management
									</span>
								</div>
							</Link>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
				<OrgSwitcher />
			</SidebarHeader>

			<SidebarContent>
				<SidebarGroup>
					<SidebarGroupLabel>Navigation</SidebarGroupLabel>
					<SidebarGroupContent>
						<SidebarMenu>
							{navItems.map((item) => (
								<SidebarMenuItem key={item.title}>
									<SidebarMenuButton
										asChild
										isActive={
											item.href === "/dashboard"
												? pathname === "/dashboard"
												: pathname.startsWith(item.href)
										}
										tooltip={item.title}
									>
										<Link href={item.href}>
											<item.icon />
											<span>{item.title}</span>
										</Link>
									</SidebarMenuButton>
								</SidebarMenuItem>
							))}
						</SidebarMenu>
					</SidebarGroupContent>
				</SidebarGroup>
			</SidebarContent>

			<SidebarFooter>
				<SidebarMenu>
					<SidebarMenuItem>
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<SidebarMenuButton
									className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
									size="lg"
								>
									<Avatar className="h-8 w-8 rounded-lg">
										<AvatarImage
											alt={user?.name ?? "User"}
											src={user?.image ?? undefined}
										/>
										<AvatarFallback className="rounded-lg">
											<User2 className="size-4" />
										</AvatarFallback>
									</Avatar>
									<div className="grid flex-1 text-left text-sm leading-tight">
										<span className="truncate font-semibold">
											{user?.name ?? "User"}
										</span>
										<span className="truncate text-muted-foreground text-xs">
											{user?.email ?? ""}
										</span>
									</div>
									<ChevronUp className="ml-auto size-4" />
								</SidebarMenuButton>
							</DropdownMenuTrigger>
							<DropdownMenuContent
								align="end"
								className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
								side="top"
								sideOffset={4}
							>
								<DropdownMenuItem asChild>
									<Link href="/dashboard/profile">
										<User2 className="mr-2 size-4" />
										Profile
									</Link>
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<DropdownMenuItem onClick={onSignOut}>
									<LogOut className="mr-2 size-4" />
									Sign out
								</DropdownMenuItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}
