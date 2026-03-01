import {
	AlertTriangle,
	ArrowRight,
	BookOpen,
	Calendar,
	Settings,
	Shield,
	Users,
} from "lucide-react";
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
	title: "Opsgenie Alternative - Migrate Before the 2027 Shutdown",
	description:
		"Opsgenie is shutting down in April 2027. NearIRM is the simple, affordable replacement with flat-rate pricing and unlimited users. Start free.",
	alternates: { canonical: "/alternative/opsgenie" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "Opsgenie Alternative - NearIRM",
		description:
			"Opsgenie is shutting down. Switch to NearIRM — simple alert routing from $29/mo.",
		url: "/alternative/opsgenie",
		images: [
			{
				url: "/api/og?title=Opsgenie%20Alternative&description=Migrate%20before%20the%202027%20shutdown",
				width: 1200,
				height: 630,
				alt: "NearIRM - Opsgenie Alternative",
			},
		],
	},
};

const comparisonRows = [
	{
		feature: "Pricing",
		competitor: "Per-user, Atlassian bundle",
		nearirm: `$${PRICING.monthly}/mo flat, unlimited users`,
	},
	{
		feature: "Setup",
		competitor: "Complex, nested menus",
		nearirm: "Minutes, not hours",
	},
	{
		feature: "Alert routing",
		competitor: "Separate policies and escalations",
		nearirm: "Unified notification policies",
	},
	{
		feature: "Escalation",
		competitor: "Separate configuration",
		nearirm: "Built into policies",
	},
	{
		feature: "Notifications",
		competitor: "Email, SMS, push",
		nearirm: "Push, WhatsApp, email",
	},
	{
		feature: "Data retention",
		competitor: "Limited by plan",
		nearirm: "12 months included",
	},
	{
		feature: "Vendor lock-in",
		competitor: "Atlassian ecosystem",
		nearirm: "Independent, no lock-in",
	},
];

const timelineItems = [
	{
		date: "June 2025",
		label: "New sales ended",
		description:
			"Atlassian stopped selling new Opsgenie subscriptions. Existing customers can still renew.",
	},
	{
		date: "Now",
		label: "Migration window open",
		description:
			"The best time to migrate is now, while your team has time to plan and test the transition.",
	},
	{
		date: "April 2027",
		label: "Full shutdown",
		description:
			"Opsgenie will be fully decommissioned. All data and configurations will be inaccessible.",
	},
];

const migrationSteps = [
	{
		step: 1,
		title: "Create teams",
		description:
			"Set up your team structure in NearIRM. Invite members and assign roles.",
		icon: Users,
	},
	{
		step: 2,
		title: "Create schedules",
		description:
			"Recreate your on-call rotations with weekly schedules and override support.",
		icon: Calendar,
	},
	{
		step: 3,
		title: "Create integrations",
		description:
			"Connect your monitoring tools via webhook integrations for Grafana, Prometheus, and more.",
		icon: Settings,
	},
	{
		step: 4,
		title: "Create notification policies",
		description:
			"Define unified policies that combine routing, escalation, and notification channels.",
		icon: Shield,
	},
	{
		step: 5,
		title: "Update monitoring tools",
		description:
			"Point your monitoring webhooks to your new NearIRM integration endpoints.",
		icon: AlertTriangle,
	},
	{
		step: 6,
		title: "Configure preferences",
		description: "Set personal notification preferences for each team member.",
		icon: Settings,
	},
];

const faqs = [
	{
		question: "When is Opsgenie actually shutting down?",
		answer:
			"Atlassian ended new Opsgenie sales in June 2025. The service will be fully shut down on April 5, 2027. All existing customers need to migrate before that date.",
	},
	{
		question: "How long does migration to NearIRM take?",
		answer:
			"Most teams complete the migration in 1-2 hours. Our step-by-step guide walks you through recreating teams, schedules, and notification policies.",
	},
	{
		question: "Can I export my Opsgenie configuration?",
		answer:
			"Yes. Export your teams, schedules, and escalation policies from Opsgenie before migrating. Our migration guide covers what to bring over and what maps to NearIRM concepts.",
	},
	{
		question: "Does NearIRM support the same integrations?",
		answer:
			"NearIRM supports Grafana, Prometheus, and custom webhook integrations. If your monitoring tool can send a webhook, it works with NearIRM.",
	},
	{
		question: "What about my on-call schedules?",
		answer:
			"NearIRM uses simple weekly team rotations with override support. Most Opsgenie schedules map directly. Complex rotation types may need simplification.",
	},
	{
		question: "Is there a free trial?",
		answer:
			"Yes. Start a 14-day free trial with no credit card required. Set up your team and test the migration before committing.",
	},
];

export default function OpsgenieAlternativePage() {
	return (
		<div className="flex flex-col">
			{/* Hero Section */}
			<section className="px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl space-y-6 text-center">
						<h1 className="font-bold text-4xl tracking-tight md:text-5xl">
							Opsgenie is shutting down.
							<br />
							Here&apos;s your next move.
						</h1>
						<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
							Atlassian pulls the plug in April 2027. NearIRM is a simple
							replacement — flat pricing, unlimited users, and a migration that
							takes hours, not weeks.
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
								<Link href="/docs/migration/from-opsgenie">
									<BookOpen className="mr-2 h-4 w-4" />
									Read migration guide
								</Link>
							</Button>
						</div>
					</div>
				</FadeIn>
			</section>

			{/* Shutdown Timeline */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<h2 className="mb-4 text-center font-bold text-3xl tracking-tight">
							The Opsgenie shutdown timeline
						</h2>
						<p className="mx-auto mb-12 max-w-2xl text-center text-lg text-muted-foreground">
							Three dates that matter for your team.
						</p>

						<div className="grid grid-cols-1 gap-8 md:grid-cols-3">
							{timelineItems.map((item) => (
								<div
									className="border-purple-400/50 border-l-2 pl-6"
									key={item.date}
								>
									<div className="mb-2 inline-block rounded-full bg-purple-500/10 px-3 py-1 font-medium text-purple-400 text-sm">
										{item.date}
									</div>
									<h3 className="mb-2 font-semibold text-lg">{item.label}</h3>
									<p className="text-muted-foreground text-sm">
										{item.description}
									</p>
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
								Opsgenie vs NearIRM
							</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								See how NearIRM compares on the features that matter.
							</p>
						</div>

						<ComparisonTable competitorName="Opsgenie" rows={comparisonRows} />
					</div>
				</FadeIn>
			</section>

			{/* Migration Steps */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-4xl">
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">
								Migrate in 6 steps
							</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								Most teams complete the migration in 1-2 hours for a typical
								setup.
							</p>
						</div>

						<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
							{migrationSteps.map((item) => (
								<div
									className="rounded-lg border bg-card p-6 transition-colors hover:border-purple-400/50"
									key={item.step}
								>
									<div className="mb-4 flex items-center gap-3">
										<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-purple-500/10 font-bold text-purple-400 text-sm">
											{item.step}
										</div>
										<item.icon className="h-5 w-5 text-muted-foreground" />
									</div>
									<h3 className="mb-2 font-semibold">{item.title}</h3>
									<p className="text-muted-foreground text-sm">
										{item.description}
									</p>
								</div>
							))}
						</div>

						<div className="mt-8 text-center">
							<Link
								className="inline-flex items-center gap-2 font-medium text-primary hover:underline"
								href="/docs/migration/from-opsgenie"
							>
								<BookOpen className="h-4 w-4" />
								Full migration guide
								<ArrowRight className="h-4 w-4" />
							</Link>
						</div>
					</div>
				</FadeIn>
			</section>

			{/* FAQ Section */}
			<FAQSection faqs={faqs} />

			{/* Cross Links */}
			<CrossLinks currentSlug="opsgenie" />

			{/* Bottom CTA */}
			<section className="px-4 py-16 md:py-24">
				<FadeIn>
					<div className="mx-auto max-w-2xl space-y-6 text-center">
						<h2 className="font-bold text-3xl tracking-tight">
							Migrate now, while you have time to test
						</h2>
						<p className="text-lg text-muted-foreground">
							Free 14-day trial. No credit card. Complete the migration in a
							single afternoon.
						</p>
						<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
							<Button asChild className="text-base" size="lg">
								<Link href="/signup">
									Start free trial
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
