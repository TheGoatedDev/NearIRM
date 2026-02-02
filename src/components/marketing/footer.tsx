import Link from "next/link";

const footerLinks = {
	product: [
		{ label: "Features", href: "/features" },
		{ label: "Pricing", href: "/pricing" },
		{ label: "Integrations", href: "/docs/integrations" },
	],
	company: [
		{ label: "About", href: "/about" },
		{ label: "Blog", href: "/blog" },
		{ label: "Contact", href: "/contact" },
	],
	resources: [
		{ label: "Documentation", href: "/docs" },
		{ label: "API Reference", href: "/docs/api" },
		{ label: "Support", href: "/support" },
	],
	legal: [
		{ label: "Privacy Policy", href: "/privacy" },
		{ label: "Terms of Service", href: "/terms" },
		{ label: "Security", href: "/security" },
	],
};

const sections = [
	{ title: "Product", links: footerLinks.product },
	{ title: "Company", links: footerLinks.company },
	{ title: "Resources", links: footerLinks.resources },
	{ title: "Legal", links: footerLinks.legal },
] as const;

export function MarketingFooter() {
	return (
		<footer className="border-border border-t bg-background">
			<div className="container mx-auto px-4 py-12">
				{/* Link Columns */}
				<div className="grid grid-cols-2 gap-8 md:grid-cols-4">
					{sections.map((section) => (
						<div key={section.title}>
							<h3 className="mb-4 font-semibold text-foreground">
								{section.title}
							</h3>
							<ul className="space-y-3">
								{section.links.map((link) => (
									<li key={link.href}>
										<Link
											className="text-muted-foreground text-sm transition-colors hover:text-purple-400"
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
						className="font-bold text-lg transition-colors hover:text-purple-400"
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
							className="text-muted-foreground text-sm transition-colors hover:text-purple-400"
							href="/privacy"
						>
							Privacy
						</Link>
						<Link
							className="text-muted-foreground text-sm transition-colors hover:text-purple-400"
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
