import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getSession } from "@/server/better-auth/server";
import { MobileNav } from "./mobile-nav";

const navLinks = [
	{ href: "/features", label: "Features" },
	{ href: "/pricing", label: "Pricing" },
	{ href: "/docs", label: "Docs" },
	{ href: "/blog", label: "Blog" },
] as const;

export async function MarketingHeader() {
	const session = await getSession();

	return (
		<header className="fixed top-0 right-0 left-0 z-50 border-border border-b bg-background/80 backdrop-blur-xl">
			<div className="container flex h-18 items-center justify-between px-4 sm:px-6 lg:px-8">
				{/* Logo */}
				<Link
					className="font-bold font-mono text-xl transition-colors duration-200 hover:text-purple-400"
					href="/"
				>
					NearIRM
				</Link>

				{/* Desktop Navigation */}
				<nav className="hidden items-center gap-6 md:flex">
					{navLinks.map((link) => (
						<Link
							className="font-medium text-base text-muted-foreground transition-colors duration-200 hover:text-purple-400"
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
								<Link className="transition-colors duration-200" href="/login">
									Login
								</Link>
							</Button>
							<Button
								asChild
								className="shadow-[0_0_16px_oklch(0.65_0.22_285_/_0.25)] transition-all duration-200 hover:shadow-[0_0_24px_oklch(0.65_0.22_285_/_0.45)]"
							>
								<Link href="/signup">Sign Up</Link>
							</Button>
						</>
					)}
				</div>

				{/* Mobile Navigation */}
				<MobileNav isAuthenticated={!!session} />
			</div>
		</header>
	);
}
