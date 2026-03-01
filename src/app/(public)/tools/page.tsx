import type { Metadata } from "next";
import type { CollectionPage, WithContext } from "schema-dts";
import { FadeIn } from "@/components/marketing/fade-in";
import { env } from "@/env";
import { tools } from "@/lib/constants/tools";
import { JsonLd } from "@/lib/json-ld";
import { ToolCard } from "./_components/tool-card";
import { ToolCTA } from "./_components/tool-cta";

export const metadata: Metadata = {
	title: "Free DevOps & Incident Management Tools | NearIRM",
	description:
		"Free calculators, generators, and templates for SLA uptime, incident response plans, severity matrices, runbooks, MTTR, on-call schedules, and error budgets.",
	alternates: { canonical: "/tools" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "Free DevOps & Incident Management Tools | NearIRM",
		description:
			"Free calculators, generators, and templates for incident management teams.",
		url: "/tools",
	},
};

export default function ToolsPage() {
	const collectionLd: WithContext<CollectionPage> = {
		"@context": "https://schema.org",
		"@type": "CollectionPage",
		name: "Free DevOps & Incident Management Tools",
		description: metadata.description as string,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools`,
	};

	return (
		<>
			<JsonLd data={collectionLd} />
			<div className="min-h-screen">
				{/* Hero */}
				<section className="relative overflow-hidden px-4 pt-32 pb-16">
					<div
						aria-hidden="true"
						className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,oklch(0.65_0.22_285_/_0.08),transparent_70%)]"
					/>
					<div className="container relative mx-auto max-w-3xl text-center">
						<FadeIn>
							<h1 className="font-bold text-4xl tracking-tight md:text-5xl">
								Free DevOps &amp; Incident Management Tools
							</h1>
						</FadeIn>
						<FadeIn delay={100}>
							<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
								Calculators, generators, and templates to help your team manage
								incidents, on-call rotations, and reliability targets.
							</p>
						</FadeIn>
					</div>
				</section>

				{/* Tools Grid */}
				<section className="px-4 pb-16">
					<div className="container mx-auto grid max-w-5xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
						{tools.map((tool, i) => (
							<FadeIn className="h-full" delay={i * 50} key={tool.slug}>
								<ToolCard tool={tool} />
							</FadeIn>
						))}
					</div>
				</section>

				{/* CTA */}
				<ToolCTA />
			</div>
		</>
	);
}
