import {
	ArrowRight,
	Building2,
	Check,
	Clock,
	DollarSign,
	FileText,
	Layers,
	X,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DemoCTA } from "@/components/marketing/demo-cta";
import { FadeIn } from "@/components/marketing/fade-in";
import { Button } from "@/components/ui/button";
import { alternatives } from "@/lib/constants/alternatives";

export const metadata: Metadata = {
	title: "Why NearIRM — Simpler On-Call for Growing Teams | NearIRM",
	description:
		"Tired of per-user pricing and weeks of setup? NearIRM does alert routing in minutes for $29/mo flat.",
	alternates: {
		canonical: "/why-nearirm",
	},
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "Why NearIRM | NearIRM",
		description:
			"Tired of per-user pricing and weeks of setup? NearIRM does alert routing in minutes for $29/mo flat.",
		url: "/why-nearirm",
		images: [
			{
				url: "/api/og?title=Why%20NearIRM&description=The%20simpler%20alternative%20that%20just%20works",
				width: 1200,
				height: 630,
				alt: "Why NearIRM",
			},
		],
	},
};

const painPoints = [
	{
		icon: DollarSign,
		title: "Pricing complexity",
		description:
			"You start with 5 users at $105/mo. You hire 5 more. Now it's $210. Then someone asks about the \"Business\" tier because escalation policies aren't included in your plan.",
	},
	{
		icon: Clock,
		title: "Setup overhead",
		description:
			"Three weeks into setup, you're reading a doc about how to configure event rules that reference integration keys that depend on service definitions. You just wanted to page someone.",
	},
	{
		icon: Layers,
		title: "Feature bloat",
		description:
			"You need alert routing. You're paying for event intelligence, postmortems, status pages, event intelligence, and a dozen features nobody on your team has opened.",
	},
	{
		icon: Building2,
		title: "Enterprise sales",
		description:
			"You want to try the product. They want you to schedule a demo, talk to an AE, get a custom quote, and sign a contract. For an alerting tool.",
	},
];

const comparisonRows = [
	{
		aspect: "Pricing",
		nearirm: "Flat rate, unlimited users",
		traditional: "Per-user, scales with team",
	},
	{
		aspect: "Setup time",
		nearirm: "Minutes",
		traditional: "Days to weeks",
	},
	{
		aspect: "Free trial",
		nearirm: "Yes, no credit card",
		traditional: "Often requires sales call",
	},
	{
		aspect: "Features",
		nearirm: "What you need",
		traditional: "Everything including kitchen sink",
	},
	{
		aspect: "Escalation policies",
		nearirm: "Included",
		traditional: "Often paid add-on",
	},
	{
		aspect: "Data retention",
		nearirm: "12 months included",
		traditional: "Limited or paid tiers",
	},
	{
		aspect: "Support",
		nearirm: "Priority included",
		traditional: "Tiered by plan",
	},
];

const benefits = [
	{
		title: "Setup in minutes",
		description:
			"Create a team, set a schedule, connect a webhook. Your first alert routes in under 10 minutes. The entire configuration fits in your head.",
	},
	{
		title: "$29/mo for everyone",
		description:
			'Flat rate. Your whole team. Add 5 people or 50 — the price doesn\'t move. No tiers. No "contact sales" gate.',
	},
	{
		title: "Alerts that arrive",
		description:
			"Push notification, WhatsApp, or email — within seconds. If the first person doesn't respond, escalation kicks in automatically.",
	},
];

export default function WhyNearIRMPage() {
	return (
		<div className="flex flex-col">
			{/* Hero Section */}
			<section className="px-4 py-24 md:py-32">
				<FadeIn className="mx-auto max-w-4xl space-y-6 text-center">
					<h1 className="font-bold text-5xl tracking-tight md:text-6xl">
						You shouldn&apos;t need a certification to set up on-call
					</h1>
					<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
						We spent years fighting the same enterprise tools you&apos;re
						fighting. So we built something that takes minutes instead of weeks.
					</p>
				</FadeIn>
			</section>

			{/* Pain Points Section (COMPARE-01) */}
			<section className="bg-muted/30 px-4 py-24 md:py-32">
				<div className="mx-auto max-w-4xl">
					<FadeIn>
						<h2 className="mb-4 text-center font-bold text-3xl tracking-tight">
							Sound familiar?
						</h2>
						<p className="mx-auto mb-12 max-w-2xl text-center text-lg text-muted-foreground">
							These are the four complaints we heard from every team before they
							switched.
						</p>
					</FadeIn>

					<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
						{painPoints.map((point, index) => (
							<FadeIn delay={index * 100} key={point.title}>
								<div className="rounded-lg border border-border border-l-4 border-l-destructive/50 bg-card p-6">
									<div className="flex items-start gap-4">
										<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
											<point.icon className="h-5 w-5 text-destructive" />
										</div>
										<div className="space-y-2">
											<h3 className="font-semibold text-lg">{point.title}</h3>
											<p className="text-muted-foreground">
												{point.description}
											</p>
										</div>
									</div>
								</div>
							</FadeIn>
						))}
					</div>
				</div>
			</section>

			{/* Transition Section */}
			<section className="px-4 py-24 md:py-32">
				<FadeIn className="mx-auto max-w-4xl space-y-6 text-center">
					<h2 className="font-bold text-3xl tracking-tight">
						Here&apos;s what we cut
					</h2>
					<p className="mx-auto max-w-2xl text-lg text-muted-foreground">
						NearIRM does alert routing, schedules, and escalation. That&apos;s
						it. No sales calls to get started. No annual contracts. No features
						that exist to justify a pricing tier.
					</p>
				</FadeIn>
			</section>

			{/* Comparison Table (COMPARE-02) */}
			<section className="bg-muted/30 px-4 py-24 md:py-32">
				<div className="mx-auto max-w-4xl">
					<FadeIn>
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">
								NearIRM vs Traditional Tools
							</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								See how we stack up
							</p>
						</div>

						<div className="overflow-hidden rounded-xl border bg-card">
							<table className="w-full min-w-[500px]">
								<thead className="sticky top-0 bg-muted/50">
									<tr className="border-b">
										<th className="p-4 text-left font-semibold">Aspect</th>
										<th className="p-4 text-center font-semibold text-primary">
											NearIRM
										</th>
										<th className="p-4 text-center font-semibold text-muted-foreground">
											Traditional Tools
										</th>
									</tr>
								</thead>
								<tbody>
									{comparisonRows.map((row, index) => (
										<tr
											className={`${
												index % 2 === 0 ? "bg-background" : "bg-muted/20"
											} ${index < comparisonRows.length - 1 ? "border-b" : ""}`}
											key={row.aspect}
										>
											<td className="p-4 font-medium">{row.aspect}</td>
											<td className="p-4 text-center">
												<div className="flex items-center justify-center gap-2">
													<Check className="h-5 w-5 shrink-0 text-green-500" />
													<span className="text-sm">{row.nearirm}</span>
												</div>
											</td>
											<td className="p-4 text-center">
												<div className="flex items-center justify-center gap-2 text-muted-foreground">
													<X className="h-5 w-5 shrink-0 text-red-500" />
													<span className="text-sm">{row.traditional}</span>
												</div>
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</FadeIn>
				</div>
			</section>

			{/* NearIRM Benefits Section */}
			<section className="px-4 py-24 md:py-32">
				<div className="mx-auto max-w-4xl">
					<FadeIn>
						<h2 className="mb-12 text-center font-bold text-3xl tracking-tight">
							What you get instead
						</h2>
					</FadeIn>

					<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
						{benefits.map((benefit, index) => (
							<FadeIn delay={index * 100} key={benefit.title}>
								<div className="space-y-3 rounded-lg border border-border bg-card p-6 text-center transition-colors duration-200 hover:border-purple-400/50">
									<h3 className="font-semibold text-xl">{benefit.title}</h3>
									<p className="text-muted-foreground">{benefit.description}</p>
								</div>
							</FadeIn>
						))}
					</div>
				</div>
			</section>

			{/* Migration Guide Teaser (COMPARE-03) */}
			<section className="bg-muted/30 px-4 py-24 md:py-32">
				<FadeIn className="mx-auto max-w-4xl space-y-8 text-center">
					<h2 className="font-bold text-3xl tracking-tight">
						Ready to switch?
					</h2>
					<p className="text-lg text-muted-foreground">
						See how NearIRM compares to the tools you already know.
					</p>
					<div className="flex flex-col justify-center gap-4 sm:flex-row">
						{alternatives.map((alt) => (
							<Link
								className="inline-flex items-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
								href={alt.href}
								key={alt.slug}
							>
								<FileText className="h-4 w-4" />
								{alt.label}
								<ArrowRight className="h-4 w-4" />
							</Link>
						))}
					</div>
				</FadeIn>
			</section>

			{/* Bottom CTA */}
			<section className="px-4 py-24 md:py-32">
				<FadeIn className="mx-auto max-w-2xl space-y-6 text-center">
					<h2 className="font-bold text-3xl tracking-tight">
						See it for yourself
					</h2>
					<p className="text-lg text-muted-foreground">
						14-day trial. No credit card. You&apos;ll have your first schedule
						running before lunch.
					</p>
					<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
						<Button asChild className="text-base" size="lg">
							<Link href="/signup">
								Try NearIRM free
								<ArrowRight className="ml-2 h-4 w-4" />
							</Link>
						</Button>
						<DemoCTA className="text-base" />
					</div>
				</FadeIn>
			</section>
		</div>
	);
}
