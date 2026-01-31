"use client";

import { Bell, Building2, Webhook } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const navItems = [
	{
		title: "Preferences",
		href: "/settings/preferences",
		icon: Bell,
	},
	{
		title: "Integrations",
		href: "/settings/integrations",
		icon: Webhook,
	},
	{
		title: "Organization",
		href: "/settings/organization",
		icon: Building2,
	},
];

export function SettingsSidebar() {
	const pathname = usePathname();

	return (
		<nav className="w-48 shrink-0 flex flex-col gap-1 border-r pr-6">
			{navItems.map((item) => {
				const isActive =
					pathname === item.href || pathname.startsWith(item.href + "/");

				return (
					<Link
						key={item.href}
						href={item.href}
						className={cn(
							"flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
							isActive
								? "bg-muted text-foreground"
								: "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
						)}
					>
						<item.icon className="size-4" />
						<span>{item.title}</span>
					</Link>
				);
			})}
		</nav>
	);
}
