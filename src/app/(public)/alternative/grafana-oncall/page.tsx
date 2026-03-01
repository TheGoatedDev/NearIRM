import { ArrowRight, Server, Settings, ShieldAlert } from "lucide-react";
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
	title: "Grafana OnCall Alternative — Simpler Alert Routing | NearIRM",
	description:
		"Keep Grafana. Drop the self-hosting burden. NearIRM handles on-call routing for $29/mo flat. Native webhook integration.",
	alternates: { canonical: "/alternative/grafana-oncall" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "Grafana OnCall Alternative - NearIRM",
		description:
			"Simpler alert routing without the self-hosting burden. $29/mo flat.",
		url: "/alternative/grafana-oncall",
		images: [
			{
				url: "/api/og?title=Grafana%20OnCall%20Alternative&description=Simpler%20alert%20routing%20without%20self-hosting",
				width: 1200,
				height: 630,
				alt: "NearIRM - Grafana OnCall Alternative",
			},
		],
	},
};

const whySwitchReasons = [
	{
		icon: Server,
		title: "Self-hosting burden",
		description:
			"Running your own on-call infrastructure means maintaining Redis, Celery, PostgreSQL, and the OnCall engine. That's infrastructure on top of your infrastructure.",
	},
	{
		icon: Settings,
		title: "Configuration complexity",
		description:
			"Routes, escalation chains, schedules, ChatOps integrations — Grafana OnCall's flexibility comes at the cost of configuration overhead.",
	},
	{
		icon: ShieldAlert,
		title: "OSS uncertainty",
		description:
			"Grafana OnCall OSS is entering maintenance mode. For teams who depend on reliable alerting, that's a risk worth addressing now.",
	},
];

const comparisonRows = [
	{
		feature: "Hosting",
		competitor: "Self-hosted (you manage)",
		nearirm: "Fully managed SaaS",
	},
	{
		feature: "Setup",
		competitor: "Deploy + configure stack",
		nearirm: "Sign up and go",
	},
	{
		feature: "Pricing",
		competitor: "Free OSS / Cloud pricing",
		nearirm: `$${PRICING.monthly}/mo flat, unlimited users`,
	},
	{
		feature: "Escalation policies",
		competitor: "Manual chain config",
		nearirm: "Built into policies",
	},
	{
		feature: "Notification channels",
		competitor: "Depends on plugins",
		nearirm: "Push, WhatsApp, email included",
	},
	{
		feature: "Maintenance",
		competitor: "You update, you fix",
		nearirm: "We handle everything",
	},
];

const integrationSteps = [
	{
		step: 1,
		title: "Grafana fires alert",
		description: "Your existing alert rules trigger as usual",
	},
	{
		step: 2,
		title: "NearIRM routes it",
		description: "Policies match the alert to the right team and schedule",
	},
	{
		step: 3,
		title: "Right person gets notified",
		description: "Push, WhatsApp, or email — instantly",
	},
];

const faqs = [
	{
		question: "Does NearIRM work with Grafana?",
		answer:
			"Yes. NearIRM has native Grafana integration. Configure a webhook contact point in Grafana Alerting, and alerts flow directly to NearIRM for routing and escalation.",
	},
	{
		question: "What about Grafana OnCall Cloud?",
		answer:
			"If you're on Grafana OnCall Cloud rather than self-hosted, NearIRM is still a simpler alternative. We focus purely on alert routing without the complexity of the full Grafana IRM suite.",
	},
	{
		question: "How is pricing different?",
		answer: `Grafana OnCall OSS is free but costs you engineering time to run. Grafana Cloud pricing scales with usage. NearIRM is $${PRICING.monthly}/mo flat for unlimited users — predictable and simple.`,
	},
	{
		question: "Can I migrate my escalation chains?",
		answer:
			"Yes. Grafana OnCall escalation chains map to NearIRM notification policies. Our support team can help you plan the migration.",
	},
	{
		question: "Is there a free trial?",
		answer:
			"Yes. 14-day free trial, no credit card required. Connect your Grafana instance and test the full workflow before committing.",
	},
];

export default function GrafanaOnCallAlternativePage() {
	return (
		<div className="flex flex-col">
			{/* Hero */}
			<section className="px-4 py-16 text-center md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl space-y-6">
						<h1 className="font-bold text-4xl tracking-tight md:text-5xl">
							Keep Grafana. Drop the on-call complexity.
						</h1>
						<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
							NearIRM plugs into Grafana&apos;s alerting via webhook. Your
							dashboards, your alert rules — untouched. We just handle the
							routing, escalation, and notifications.
						</p>
						<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
							<Button asChild size="lg">
								<Link href="/signup">Start free trial</Link>
							</Button>
							<DemoCTA />
							<Button asChild size="lg" variant="outline">
								<Link href="/features">See how it works</Link>
							</Button>
						</div>
					</div>
				</FadeIn>
			</section>

			{/* Why Switch */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<h2 className="mb-12 text-center font-bold text-3xl tracking-tight">
							Why teams switch from Grafana OnCall
						</h2>
						<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
							{whySwitchReasons.map((reason) => (
								<div
									className="rounded-lg border bg-card p-6 hover:border-purple-400/50"
									key={reason.title}
								>
									<div className="mb-4 inline-flex rounded-lg bg-purple-500/10 p-3">
										<reason.icon className="h-6 w-6 text-purple-400" />
									</div>
									<h3 className="mb-2 font-semibold text-lg">{reason.title}</h3>
									<p className="text-muted-foreground">{reason.description}</p>
								</div>
							))}
						</div>
					</div>
				</FadeIn>
			</section>

			{/* Comparison Table */}
			<section className="px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">
								NearIRM vs Grafana OnCall
							</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								Feature by feature.
							</p>
						</div>
						<ComparisonTable
							competitorName="Grafana OnCall"
							rows={comparisonRows}
						/>
					</div>
				</FadeIn>
			</section>

			{/* Integration Highlight */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">
								Already using Grafana? Perfect.
							</h2>
							<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
								NearIRM has native Grafana integration. Configure a webhook
								contact point and alerts flow directly to NearIRM. Keep your
								dashboards and alert rules — just let us handle who gets paged.
							</p>
						</div>
						<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
							{integrationSteps.map((item, index) => (
								<div className="relative text-center" key={item.step}>
									<div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-purple-500/10 font-bold text-lg text-purple-400">
										{item.step}
									</div>
									<h3 className="mb-2 font-semibold text-lg">{item.title}</h3>
									<p className="text-muted-foreground text-sm">
										{item.description}
									</p>
									{index < integrationSteps.length - 1 && (
										<ArrowRight className="absolute top-6 -right-3 hidden h-5 w-5 text-muted-foreground md:block" />
									)}
								</div>
							))}
						</div>
					</div>
				</FadeIn>
			</section>

			{/* FAQ Section */}
			<FAQSection faqs={faqs} />

			{/* Cross Links */}
			<CrossLinks currentSlug="grafana-oncall" />

			{/* Bottom CTA */}
			<section className="px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-2xl space-y-6 text-center">
						<h2 className="font-bold text-3xl tracking-tight">
							Try it with your Grafana instance
						</h2>
						<p className="text-lg text-muted-foreground">
							14-day free trial. No credit card. Connect Grafana in under 5
							minutes.
						</p>
						<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
							<Button asChild size="lg">
								<Link href="/signup">Start free trial</Link>
							</Button>
							<DemoCTA />
						</div>
					</div>
				</FadeIn>
			</section>
		</div>
	);
}
