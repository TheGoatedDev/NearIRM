"use client";

import { Bell, Building2, Users, Webhook } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

interface NavItem {
	title: string;
	href: string;
	icon: React.ComponentType<{ className?: string }>;
	indent?: boolean;
}

const navItems: NavItem[] = [
	{
		title: "Preferences",
		href: "/dashboard/settings/preferences",
		icon: Bell,
	},
	{
		title: "Integrations",
		href: "/dashboard/settings/integrations",
		icon: Webhook,
	},
	{
		title: "Organization",
		href: "/dashboard/settings/organization",
		icon: Building2,
	},
	{
		title: "Members",
		href: "/dashboard/settings/organization/members",
		icon: Users,
		indent: true,
	},
];

export function SettingsSidebar() {
	const pathname = usePathname();

	return (
		<nav className="flex w-48 shrink-0 flex-col gap-1 border-r pr-6">
			{navItems.map((item) => {
				const isActive =
					pathname === item.href || pathname.startsWith(`${item.href}/`);

				return (
					<Link
						className={cn(
							"flex items-center gap-3 rounded-md px-3 py-2 font-medium text-sm transition-colors",
							isActive
								? "bg-muted text-foreground"
								: "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
							item.indent && "pl-7",
						)}
						href={item.href}
						key={item.href}
					>
						<item.icon className="size-4" />
						<span>{item.title}</span>
					</Link>
				);
			})}
		</nav>
	);
}
