import { ArrowRight, Building2, Clock, DollarSign, Layers } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { DemoCTA } from "@/components/marketing/demo-cta";
import { FadeIn } from "@/components/marketing/fade-in";
import { FAQSection } from "@/components/marketing/faq-section";
import { Button } from "@/components/ui/button";
import { PRICING } from "@/lib/pricing";
import { ComparisonTable } from "../_components/comparison-table";
import { CrossLinks } from "../_components/cross-links";

export const metadata: Metadata = {
	title: "PagerDuty Alternative - Simple Alert Routing from $29/mo",
	description:
		"PagerDuty charges per user. NearIRM is $29/mo flat for unlimited users. Same alerts, less complexity. Free 14-day trial.",
	alternates: { canonical: "/alternative/pagerduty" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "PagerDuty Alternative - NearIRM",
		description:
			"Simple alert routing without per-user pricing. $29/mo flat for unlimited users.",
		url: "/alternative/pagerduty",
		images: [
			{
				url: "/api/og?title=PagerDuty%20Alternative&description=Simple%20alert%20routing%20from%20%2429%2Fmo",
				width: 1200,
				height: 630,
				alt: "NearIRM - PagerDuty Alternative",
			},
		],
	},
};

const painPoints = [
	{
		icon: DollarSign,
		title: "Per-user pricing that balloons",
		description:
			"Start with 5 users at $105/mo. Hire 5 more and you're at $210. PagerDuty's pricing scales with headcount, not value.",
	},
	{
		icon: Layers,
		title: "Feature bloat you pay for",
		description:
			"Status pages, postmortems, event intelligence, event intelligence — most teams use 20% of PagerDuty's features but pay for 100%.",
	},
	{
		icon: Clock,
		title: "Configuration complexity",
		description:
			"Services, escalation policies, event rules, response plays — PagerDuty's configuration model requires documentation to understand the documentation.",
	},
	{
		icon: Building2,
		title: "Enterprise sales process",
		description:
			"Want to try it? Schedule a demo. Talk to sales. Get a custom quote. We think you should just be able to sign up.",
	},
];

const costComparisons = [
	{
		teamSize: 5,
		pagerdutyLow: 105,
		pagerdutyHigh: 205,
	},
	{
		teamSize: 10,
		pagerdutyLow: 210,
		pagerdutyHigh: 410,
	},
	{
		teamSize: 20,
		pagerdutyLow: 420,
		pagerdutyHigh: 820,
	},
];

const comparisonRows = [
	{
		feature: "Pricing model",
		competitor: "Per-user ($21–$41/user/mo, billed annually)",
		nearirm: "$29/mo flat, unlimited users",
	},
	{
		feature: "Setup time",
		competitor: "Hours to days",
		nearirm: "Minutes",
	},
	{
		feature: "Escalation policies",
		competitor: "Professional plan and above",
		nearirm: "Included",
	},
	{
		feature: "On-call schedules",
		competitor: "Complex configuration",
		nearirm: "Simple weekly rotations",
	},
	{
		feature: "Notification channels",
		competitor: "Email, SMS, push",
		nearirm: "Push, WhatsApp, email",
	},
	{
		feature: "Incident history",
		competitor: "Limited by plan tier",
		nearirm: "12 months included",
	},
	{
		feature: "Support",
		competitor: "Tiered by plan",
		nearirm: "Priority support included",
	},
];

const faqs = [
	{
		question: "How does NearIRM compare to PagerDuty?",
		answer:
			"NearIRM focuses on the core alert routing features that teams actually use daily — notification policies, escalation, schedules, and multi-channel delivery. No status pages, no postmortems, no event intelligence. Just alerts that reach the right person.",
	},
	{
		question: "Can I migrate my PagerDuty configuration?",
		answer:
			"Yes. Our migration guide maps PagerDuty concepts (services, escalation policies, schedules) to NearIRM equivalents. Most teams complete the migration in 1-2 hours.",
	},
	{
		question: "What integrations do you support?",
		answer:
			"NearIRM supports Grafana, Prometheus, and any tool that can send a webhook. If your monitoring stack can make an HTTP POST, it works with NearIRM.",
	},
	{
		question: "Is there really no per-user pricing?",
		answer:
			"Correct. NearIRM costs $29/mo flat regardless of team size. Add 5 users or 50 — the price doesn't change. No hidden fees, no premium tiers.",
	},
	{
		question: "What notification channels are available?",
		answer:
			"Push notifications, WhatsApp, and email. All channels are included in the flat rate — no add-on fees for specific delivery methods.",
	},
	{
		question: "Is there a free trial?",
		answer:
			"Yes. 14-day free trial with no credit card required. Full access to all features so you can evaluate properly before committing.",
	},
];

export default function PagerDutyAlternativePage() {
	return (
		<div className="flex flex-col">
			{/* Hero */}
			<section className="px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl space-y-6 text-center">
						<h1 className="font-bold text-4xl tracking-tight md:text-5xl">
							The PagerDuty alternative that doesn&apos;t charge per user
						</h1>
						<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
							Same core alerting.{" "}
							<span className="font-mono">${PRICING.monthly}/mo</span> flat for
							your whole team. No sales calls. No enterprise contract. Sign up
							and start routing.
						</p>
						<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
							<Button asChild className="text-base" size="lg">
								<Link href="/signup">
									Start free trial
									<ArrowRight className="ml-2 h-4 w-4" />
								</Link>
							</Button>
							<DemoCTA className="text-base" />
							<Button asChild className="text-base" size="lg" variant="outline">
								<Link href="#comparison">Compare features</Link>
							</Button>
						</div>
					</div>
				</FadeIn>
			</section>

			{/* Cost Comparison */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">Do the math</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								PagerDuty charges $21-41 per user per month. NearIRM charges $29
								total. Here&apos;s what that means at different team sizes.
							</p>
						</div>

						<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
							{costComparisons.map((comp) => {
								const savingsLow = comp.pagerdutyLow - PRICING.monthly;
								const savingsHigh = comp.pagerdutyHigh - PRICING.monthly;
								return (
									<div
										className="rounded-lg border border-border bg-card p-6 text-center transition-colors hover:border-purple-400/50"
										key={comp.teamSize}
									>
										<p className="font-semibold text-lg text-muted-foreground">
											{comp.teamSize} users
										</p>
										<div className="mt-4 space-y-2">
											<p className="text-muted-foreground text-sm">PagerDuty</p>
											<p className="font-bold text-2xl line-through decoration-red-500/50">
												<span className="font-mono">
													${comp.pagerdutyLow}-${comp.pagerdutyHigh}/mo
												</span>
											</p>
										</div>
										<div className="mt-4 space-y-2">
											<p className="text-muted-foreground text-sm">NearIRM</p>
											<p className="font-bold text-2xl text-primary">
												<span className="font-mono">${PRICING.monthly}/mo</span>
											</p>
										</div>
										<p className="mt-4 font-semibold text-green-600 dark:text-green-400">
											Save{" "}
											<span className="font-mono">
												${savingsLow}-${savingsHigh}/mo
											</span>
										</p>
									</div>
								);
							})}
						</div>
					</div>
				</FadeIn>
			</section>

			{/* Feature Comparison Table */}
			<section className="px-4 py-16 md:py-24" id="comparison">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">
								Feature comparison
							</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								Side by side, feature by feature.
							</p>
						</div>

						<ComparisonTable competitorName="PagerDuty" rows={comparisonRows} />
					</div>
				</FadeIn>
			</section>

			{/* Pain Points */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<h2 className="mb-4 text-center font-bold text-3xl tracking-tight">
							The four reasons teams leave PagerDuty
						</h2>
						<p className="mx-auto mb-12 max-w-2xl text-center text-lg text-muted-foreground">
							We hear these in every conversation with teams making the switch.
						</p>

						<div className="grid grid-cols-1 gap-6 md:grid-cols-2">
							{painPoints.map((point) => (
								<div
									className="rounded-lg border border-border border-l-4 border-l-destructive/50 bg-card p-6"
									key={point.title}
								>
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
							))}
						</div>
					</div>
				</FadeIn>
			</section>

			{/* Migration Teaser */}
			<section className="px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-2xl space-y-6 text-center">
						<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
							<Clock className="h-6 w-6 text-primary" />
						</div>
						<h2 className="font-bold text-3xl tracking-tight">
							Switch in under 2 hours
						</h2>
						<p className="text-lg text-muted-foreground">
							Our migration guide maps PagerDuty services, escalation policies,
							and schedules to NearIRM equivalents. Most teams are fully
							migrated in a single sitting.
						</p>
						<Link
							className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
							href="/docs/migration/from-pagerduty"
						>
							Read the migration guide
							<ArrowRight className="h-4 w-4" />
						</Link>
					</div>
				</FadeIn>
			</section>

			{/* FAQ */}
			<FAQSection faqs={faqs} />

			{/* Cross Links */}
			<CrossLinks currentSlug="pagerduty" />

			{/* Bottom CTA */}
			<section className="px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-2xl space-y-6 text-center">
						<h2 className="font-bold text-3xl tracking-tight">
							Try NearIRM free for 14 days
						</h2>
						<p className="text-lg text-muted-foreground">
							No credit card. No sales calls. Your PagerDuty concepts map over
							in about an hour.
						</p>
						<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
							<Button asChild className="text-base" size="lg">
								<Link href="/signup">
									Get started free
									<ArrowRight className="ml-2 h-4 w-4" />
								</Link>
							</Button>
							<DemoCTA className="text-base" />
						</div>
					</div>
				</FadeIn>
			</section>
		</div>
	);
}
