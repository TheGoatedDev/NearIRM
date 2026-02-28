import Link from "next/link";
import { alternatives } from "@/lib/constants/alternatives";
import { tools } from "@/lib/constants/tools";

const footerLinks = {
	product: [
		{ label: "Features", href: "/features" },
		{ label: "Pricing", href: "/pricing" },
		{ label: "Why NearIRM", href: "/why-nearirm" },
		{ label: "Integrations", href: "/docs/features/integrations" },
	],
	freeTools: [
		...tools.slice(0, 4).map((tool) => ({
			label: tool.title,
			href: tool.href,
		})),
		{ label: "View all tools \u2192", href: "/tools" },
	],
	alternatives: alternatives.map((alt) => ({
		label: alt.label,
		href: alt.href,
	})),
	resources: [
		{ label: "Documentation", href: "/docs" },
		{ label: "API Reference", href: "/docs/api/webhooks" },
		{ label: "Blog", href: "/blog" },
		{ label: "Contact", href: "/contact" },
	],
	legal: [
		{ label: "Privacy Policy", href: "/privacy" },
		{ label: "Terms of Service", href: "/terms" },
		{ label: "Security", href: "/security" },
	],
};

const sections = [
	{ title: "Product", links: footerLinks.product },
	{ title: "Free Tools", links: footerLinks.freeTools },
	{ title: "Alternatives", links: footerLinks.alternatives },
	{ title: "Resources", links: footerLinks.resources },
	{ title: "Legal", links: footerLinks.legal },
] as const;

export function MarketingFooter() {
	return (
		<footer
			className="bg-background"
			style={{
				borderTop: "1px solid transparent",
				backgroundImage:
					"linear-gradient(var(--background), var(--background)), linear-gradient(to right, transparent, oklch(0.65 0.22 285 / 0.3), transparent)",
				backgroundOrigin: "border-box",
				backgroundClip: "padding-box, border-box",
			}}
		>
			<div className="container mx-auto px-4 py-20">
				{/* Link Columns */}
				<div className="grid grid-cols-2 gap-8 md:grid-cols-5">
					{sections.map((section) => (
						<div key={section.title}>
							<h3 className="mb-4 font-semibold text-foreground">
								{section.title}
							</h3>
							<ul className="space-y-3">
								{section.links.map((link) => (
									<li key={link.href}>
										<Link
											className="text-muted-foreground text-sm transition-colors duration-200 hover:text-purple-400"
											href={link.href}
										>
											{link.label}
										</Link>
									</li>
								))}
							</ul>
						</div>
					))}
				</div>

				{/* Bottom Row */}
				<div className="mt-12 flex flex-col items-center justify-between gap-4 border-border border-t pt-8 md:flex-row">
					{/* Logo */}
					<Link
						className="font-bold font-mono text-lg transition-colors duration-200 hover:text-purple-400"
						href="/"
					>
						NearIRM
					</Link>

					{/* Copyright */}
					<p className="text-muted-foreground text-sm">
						&copy; {new Date().getFullYear()} NearIRM. All rights reserved.
					</p>

					{/* Quick Legal Links */}
					<div className="flex gap-6">
						<Link
							className="text-muted-foreground text-sm transition-colors duration-200 hover:text-purple-400"
							href="/privacy"
						>
							Privacy
						</Link>
						<Link
							className="text-muted-foreground text-sm transition-colors duration-200 hover:text-purple-400"
							href="/terms"
						>
							Terms
						</Link>
					</div>
				</div>
			</div>
		</footer>
	);
}
