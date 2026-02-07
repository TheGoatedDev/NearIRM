"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { authClient } from "@/server/better-auth/client";
import { MobileNav } from "./mobile-nav";

const navLinks = [
	{ href: "/features", label: "Features" },
	{ href: "/pricing", label: "Pricing" },
	{ href: "/docs", label: "Docs" },
	{ href: "/blog", label: "Blog" },
] as const;

export function MarketingHeader() {
	const { data: session } = authClient.useSession();

	return (
		<header className="fixed top-0 right-0 left-0 z-50 border-border border-b bg-background/80 backdrop-blur-lg">
			<div className="container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
				{/* Logo */}
				<Link
					className="font-bold text-xl transition-colors hover:text-purple-400"
					href="/"
				>
					NearIRM
				</Link>

				{/* Desktop Navigation */}
				<nav className="hidden items-center gap-6 md:flex">
					{navLinks.map((link) => (
						<Link
							className="text-muted-foreground text-sm transition-colors hover:text-purple-400"
							href={link.href}
							key={link.href}
						>
							{link.label}
						</Link>
					))}
				</nav>

				{/* Desktop CTA Buttons */}
				<div className="hidden items-center gap-3 md:flex">
					{session ? (
						<Button asChild>
							<Link href="/dashboard">Dashboard</Link>
						</Button>
					) : (
						<>
							<Button asChild variant="ghost">
								<Link href="/login">Login</Link>
							</Button>
							<Button asChild>
								<Link href="/signup">Sign Up</Link>
							</Button>
						</>
					)}
				</div>

				{/* Mobile Navigation */}
				<MobileNav />
			</div>
		</header>
	);
}
