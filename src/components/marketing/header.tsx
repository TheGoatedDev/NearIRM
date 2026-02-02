"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
				"fixed top-0 right-0 left-0 z-50 transition-all duration-300",
				isScrolled
					? "mx-4 mt-4 max-w-[calc(100%-2rem)] rounded-full border border-border bg-background/80 shadow-lg backdrop-blur-lg"
					: "border-border border-b bg-background",
			)}
		>
			<div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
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
					<Button asChild variant="ghost">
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
