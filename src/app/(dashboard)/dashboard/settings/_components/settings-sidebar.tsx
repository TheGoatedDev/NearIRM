"use client";

import { Building2, CreditCard, Users, Webhook } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

interface NavItem {
	title: string;
	href: string;
	icon: React.ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
	{
		title: "General",
		href: "/dashboard/settings",
		icon: Building2,
	},
	{
		title: "Members",
		href: "/dashboard/settings/members",
		icon: Users,
	},
	{
		title: "Billing",
		href: "/dashboard/settings/billing",
		icon: CreditCard,
	},
	{
		title: "Integrations",
		href: "/dashboard/settings/integrations",
		icon: Webhook,
	},
];

export function SettingsSidebar() {
	const pathname = usePathname();

	return (
		<nav className="flex w-48 shrink-0 flex-col gap-1 border-r pr-6">
			{navItems.map((item) => {
				const isActive =
					item.href === "/dashboard/settings"
						? pathname === "/dashboard/settings"
						: pathname === item.href || pathname.startsWith(`${item.href}/`);

				return (
					<Link
						className={cn(
							"flex items-center gap-3 rounded-md px-3 py-2 font-medium text-sm transition-colors",
							isActive
								? "bg-muted text-foreground"
								: "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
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
