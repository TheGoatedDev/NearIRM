"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";

const navLinks = [
	{ href: "/features", label: "Features" },
	{ href: "/pricing", label: "Pricing" },
	{ href: "/docs", label: "Docs" },
	{ href: "/blog", label: "Blog" },
] as const;

export function MarketingHeader() {
	const [isScrolled, setIsScrolled] = useState(false);

	useEffect(() => {
		const handleScroll = () => {
			setIsScrolled(window.scrollY > 20);
		};

		window.addEventListener("scroll", handleScroll, { passive: true });
		return () => window.removeEventListener("scroll", handleScroll);
	}, []);

	return (
		<header
			className={cn(
				"fixed top-0 left-0 right-0 z-50 transition-all duration-300",
				isScrolled
					? "mx-4 mt-4 max-w-[calc(100%-2rem)] rounded-full border border-border bg-background/80 shadow-lg backdrop-blur-lg"
					: "border-b border-border bg-background",
			)}
		>
			<div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
				{/* Logo */}
				<Link
					href="/"
					className="font-bold text-xl transition-colors hover:text-purple-400"
				>
					NearIRM
				</Link>

				{/* Desktop Navigation */}
				<nav className="hidden items-center gap-6 md:flex">
					{navLinks.map((link) => (
						<Link
							key={link.href}
							href={link.href}
							className="text-muted-foreground text-sm transition-colors hover:text-purple-400"
						>
							{link.label}
						</Link>
					))}
				</nav>

				{/* Desktop CTA Buttons */}
				<div className="hidden items-center gap-3 md:flex">
					<Button variant="ghost" asChild>
						<Link href="/login">Login</Link>
					</Button>
					<Button asChild>
						<Link href="/signup">Sign Up</Link>
					</Button>
				</div>

				{/* Mobile Navigation */}
				<MobileNav />
			</div>
		</header>
	);
}
