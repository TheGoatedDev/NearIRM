import {
	Activity,
	AlertCircle,
	ArrowRight,
	Bell,
	Calendar,
	MessageSquare,
	Users,
	Webhook,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type {
	Organization,
	SoftwareApplication,
	WithContext,
} from "schema-dts";
import { FadeIn } from "@/components/marketing/fade-in";
import { HeroAnimation } from "@/components/marketing/hero-animation";
import { PipelineVisualization } from "@/components/marketing/pipeline-visualization";
import { Button } from "@/components/ui/button";
import { env } from "@/env";
import { alternatives } from "@/lib/constants/alternatives";
import { JsonLd } from "@/lib/json-ld";
import { PRICING } from "@/lib/pricing";

export const metadata: Metadata = {
	title: `On-Call Alert Routing from $${PRICING.monthly}/mo | NearIRM`,
	description: `Route alerts to whoever's on call — by push, WhatsApp, or email. $${PRICING.monthly}/mo flat for unlimited users. 14-day free trial, no credit card.`,
	alternates: {
		canonical: "/",
	},
	openGraph: {
		title: "NearIRM - The Simpler PagerDuty Alternative",
		description: `Simple alert routing without per-user pricing. Unlimited users, $${PRICING.monthly}/mo flat. Free 14-day trial.`,
		url: "/",
		images: [
			{
				url: `/api/og?title=PagerDuty%20Alternative&description=Simple%20alert%20routing%20from%20%24${PRICING.monthly}%2Fmo`,
				width: 1200,
				height: 630,
				alt: "NearIRM - PagerDuty Alternative",
			},
		],
	},
};

const organizationLd: WithContext<Organization> = {
	"@context": "https://schema.org",
	"@type": "Organization",
	name: "NearIRM",
	url: env.NEXT_PUBLIC_APP_URL,
	logo: `${env.NEXT_PUBLIC_APP_URL}/logo.png`,
};

const softwareAppLd: WithContext<SoftwareApplication> = {
	"@context": "https://schema.org",
	"@type": "SoftwareApplication",
	name: "NearIRM",
	applicationCategory: "BusinessApplication",
	applicationSubCategory: "Incident Management",
	description:
		"Alert routing that reaches the right on-call person. Flat-rate pricing at $29/mo, unlimited users, no per-user fees.",
	operatingSystem: "Web",
	offers: [
		{
			"@type": "Offer",
			name: "Monthly",
			price: `${PRICING.monthly}.00`,
			priceCurrency: "USD",
			availability: "https://schema.org/InStock",
		},
		{
			"@type": "Offer",
			name: "Annual",
			price: `${PRICING.annual}.00`,
			priceCurrency: "USD",
			availability: "https://schema.org/InStock",
		},
	],
	featureList:
		"Alert Routing, Escalation Policies, On-Call Schedules, Push Notifications, WhatsApp Notifications, Email Notifications, Unlimited Users",
};

const steps = [
	{
		icon: Webhook,
		title: "Connect your monitoring",
		description:
			"Add a webhook URL to Grafana, SigNoz, or any tool that sends HTTP POST. One endpoint, every alert.",
	},
	{
		icon: Calendar,
		title: "Build your schedule",
		description:
			"Create a weekly rotation, assign people, done in under 5 minutes. Swaps take one click — no spreadsheets.",
	},
	{
		icon: Bell,
		title: "Alerts route automatically",
		description:
			"NearIRM finds whoever is on call and notifies them by push, WhatsApp, or email — instantly.",
	},
] as const;

const features = [
	{
		icon: Bell,
		title: "Instant Alerts",
		description:
			"Alerts hit your phone in seconds — push notification, WhatsApp message, or email. You pick the channel. We make sure it arrives.",
	},
	{
		icon: Users,
		title: "Team Routing",
		description:
			"Alerts go to whoever's on call right now. Not the whole team. Not the wrong person. The one person who needs to know.",
	},
	{
		icon: Calendar,
		title: "Smart Schedules",
		description:
			"Build a weekly rotation in under five minutes. When someone needs to swap, one click handles it. No spreadsheets.",
	},
] as const;

const pipelineSteps = [
	{
		title: "Webhook received",
		description:
			"Any HTTP POST to your NearIRM endpoint is accepted immediately.",
	},
	{
		title: "Normalized & deduplicated",
		description:
			"Payloads from Grafana, SigNoz, and custom sources are normalized into a common format. Duplicate alerts are suppressed.",
	},
	{
		title: "Matched to policy",
		description:
			"Alert metadata is matched against your escalation policies to determine routing and urgency.",
	},
	{
		title: "On-call person found",
		description:
			"The active schedule is checked to identify exactly who is on call right now.",
	},
	{
		title: "Notified instantly",
		description:
			"Your preferred channel fires first — push, WhatsApp, or email. Escalation kicks in automatically if there's no acknowledgement.",
	},
] as const;

const integrationCards = [
	{
		icon: Activity,
		name: "Grafana",
		description:
			"Native webhook support. Point your Grafana contact point at NearIRM and your alerts arrive immediately — no plugins required.",
		snippet: "URL: https://app.nearirm.com/api/webhooks/grafana/{key}",
		comingSoon: false,
	},
	{
		icon: Activity,
		name: "SigNoz",
		description:
			"Full SigNoz alert webhook support with smart deduplication. Correlates alerts across multiple rules to avoid notification storms.",
		snippet: "URL: https://app.nearirm.com/api/webhooks/signoz/{key}",
		comingSoon: false,
	},
	{
		icon: Webhook,
		name: "Custom Webhooks",
		description:
			"Any HTTP POST works. Send a minimal JSON payload and NearIRM handles the rest — no SDK, no agents, no setup.",
		snippet: '{ "title": "...", "severity": "critical" }',
		comingSoon: false,
	},
	{
		icon: MessageSquare,
		name: "Slack",
		description:
			"Receive NearIRM alerts as Slack messages to your on-call channel. Acknowledge directly from Slack.",
		snippet: null,
		comingSoon: true,
	},
] as const;

const heroIntegrations = [
	{ icon: Activity, label: "Grafana" },
	{ icon: AlertCircle, label: "Prometheus" },
	{ icon: Webhook, label: "Custom webhooks" },
] as const;

const stepDelays = [0, 100, 200] as const;
const featureDelays = [0, 100, 200] as const;
const integrationDelays = [0, 100, 200, 300] as const;

export default function HomePage() {
	return (
		<>
			<JsonLd data={organizationLd} />
			<JsonLd data={softwareAppLd} />

			{/* Hero Section */}
			<section className="relative overflow-hidden bg-background">
				<div className="container px-4 py-32 sm:px-6 lg:px-8 lg:py-40">
					<div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
						{/* Left: Content */}
						<div className="text-center lg:text-left">
							<h1 className="font-extrabold text-5xl tracking-tight sm:text-6xl lg:text-7xl">
								On-call that doesn&apos;t wake the wrong person
							</h1>
							<p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground lg:mx-0">
								Route alerts to whoever&apos;s on call — by push, WhatsApp, or
								email. Set up schedules in minutes, not days. One flat price for
								your whole team.
							</p>

							{/* CTAs */}
							<div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row lg:justify-start">
								<Button asChild className="text-base" size="lg">
									<Link href="/signup">
										Start your free trial
										<ArrowRight className="ml-2 h-4 w-4" />
									</Link>
								</Button>
								<Button
									asChild
									className="text-base"
									size="lg"
									variant="outline"
								>
									<Link href="#how-it-works">See how it works</Link>
								</Button>
							</div>

							{/* Integration logos */}
							<div className="mt-12 border-border border-t pt-8">
								<p className="mb-4 text-muted-foreground text-sm">
									Connects to your monitoring stack
								</p>
								<div className="flex flex-wrap justify-center gap-6 lg:justify-start">
									{heroIntegrations.map((integration) => (
										<div
											className="flex items-center gap-2 rounded-lg border border-border bg-card/50 px-4 py-2 text-muted-foreground transition-colors duration-200 hover:border-purple-400/50"
											key={integration.label}
										>
											<integration.icon className="h-5 w-5" />
											<span className="font-medium text-sm">
												{integration.label}
											</span>
										</div>
									))}
								</div>
							</div>
						</div>

						{/* Right: Animation */}
						<div className="hidden lg:block">
							<HeroAnimation />
						</div>
					</div>
				</div>

				{/* Background decoration */}
				<div className="absolute inset-0 -z-10 overflow-hidden">
					<div className="absolute -top-1/2 left-1/2 h-[800px] w-[800px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,oklch(0.65_0.22_285_/_0.12)_0%,transparent_70%)]" />
				</div>
			</section>

			{/* How It Works Section */}
			<section className="bg-muted/30" id="how-it-works">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<div className="mb-16 text-center">
						<FadeIn>
							<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
								Three steps to reliable on-call
							</h2>
							<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
								From your first webhook to your first acknowledged alert — most
								teams are live in under ten minutes.
							</p>
						</FadeIn>
					</div>

					<div className="grid gap-8 md:grid-cols-3">
						{steps.map((step, index) => (
							<FadeIn delay={stepDelays[index]} key={step.title}>
								<div className="relative overflow-hidden rounded-2xl border border-border bg-card p-8 transition-colors hover:border-purple-400/50">
									<span className="absolute top-2 right-4 select-none font-bold font-mono text-7xl text-purple-400/15">
										{index + 1}
									</span>
									<div className="mb-6 flex h-14 w-14 items-center justify-center rounded-lg bg-purple-500/10">
										<step.icon className="h-6 w-6 text-purple-400" />
									</div>
									<h3 className="mb-2 font-semibold text-xl">{step.title}</h3>
									<p className="text-muted-foreground">{step.description}</p>
								</div>
							</FadeIn>
						))}
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section className="bg-background" id="features">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<div className="mb-16 text-center">
						<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
							Three things that actually matter
						</h2>
						<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
							Purpose-built for teams who want reliable alerts without the
							enterprise complexity.
						</p>
					</div>

					<div className="grid gap-8 md:grid-cols-3">
						{features.map((feature, index) => (
							<FadeIn delay={featureDelays[index]} key={feature.title}>
								<div className="relative rounded-2xl border border-border bg-card p-8 transition-colors hover:border-purple-400/50">
									<div className="mb-6 flex h-14 w-14 items-center justify-center rounded-lg bg-purple-500/10">
										<feature.icon className="h-6 w-6 text-purple-400" />
									</div>
									<h3 className="mb-2 font-semibold text-xl">
										{feature.title}
									</h3>
									<p className="text-muted-foreground">{feature.description}</p>
								</div>
							</FadeIn>
						))}
					</div>
				</div>
			</section>

			{/* Alert Pipeline Section */}
			<section className="bg-muted/30" id="pipeline">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<div className="mb-16 text-center">
						<FadeIn>
							<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
								From webhook to phone in seconds
							</h2>
							<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
								Every alert takes the same path — normalized, matched, and
								delivered to exactly the right person.
							</p>
						</FadeIn>
					</div>

					<div className="grid gap-12 lg:grid-cols-2 lg:items-center">
						{/* Left: Text timeline */}
						<div className="space-y-0">
							{pipelineSteps.map((step, index) => (
								<FadeIn delay={index * 100} key={step.title}>
									<div
										className={`relative border-purple-500/30 border-l-2 pb-8 pl-6 last:border-l-transparent last:pb-0`}
									>
										<div className="absolute top-1.5 -left-1.5 h-3 w-3 rounded-full bg-purple-500" />
										<h3 className="font-semibold text-lg">{step.title}</h3>
										<p className="mt-1 text-muted-foreground text-sm">
											{step.description}
										</p>
									</div>
								</FadeIn>
							))}
						</div>

						{/* Right: Pipeline visualization */}
						<FadeIn delay={100}>
							<PipelineVisualization />
						</FadeIn>
					</div>
				</div>
			</section>

			{/* Integrations Section */}
			<section className="bg-background" id="integrations">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<div className="mb-16 text-center">
						<FadeIn>
							<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
								Works with your existing stack
							</h2>
							<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
								Plug NearIRM into the tools you already use. If it can send an
								HTTP POST, it works.
							</p>
						</FadeIn>
					</div>

					<div className="grid gap-6 md:grid-cols-2">
						{integrationCards.map((card, index) => (
							<FadeIn delay={integrationDelays[index]} key={card.name}>
								<div
									className={`rounded-2xl border border-border bg-card p-8 transition-colors hover:border-purple-400/50 ${card.comingSoon ? "opacity-60" : ""}`}
								>
									<div className="mb-4 flex items-start justify-between">
										<div className="flex h-14 w-14 items-center justify-center rounded-lg bg-purple-500/10">
											<card.icon className="h-6 w-6 text-purple-400" />
										</div>
										<span
											className={`rounded-full px-3 py-1 font-medium text-xs ${
												card.comingSoon
													? "bg-yellow-500/10 text-yellow-500"
													: "bg-green-500/10 text-green-500"
											}`}
										>
											{card.comingSoon ? "Coming Soon" : "Available"}
										</span>
									</div>
									<h3 className="mb-2 font-semibold text-xl">{card.name}</h3>
									<p className="mb-4 text-muted-foreground text-sm">
										{card.description}
									</p>
									{card.snippet && (
										<div className="rounded-lg bg-background/50 p-3 font-mono text-muted-foreground text-xs">
											{card.snippet}
										</div>
									)}
								</div>
							</FadeIn>
						))}
					</div>
				</div>
			</section>

			{/* Switching from another tool? */}
			<section className="bg-muted/30">
				<div className="container px-4 py-16 sm:px-6 lg:px-8">
					<FadeIn>
						<div className="mb-8 text-center">
							<h2 className="font-bold text-2xl tracking-tight sm:text-3xl">
								Coming from somewhere else?
							</h2>
							<p className="mt-3 text-muted-foreground">
								We built comparison pages so you don&apos;t have to guess.
							</p>
						</div>
						<div className="flex flex-col justify-center gap-4 sm:flex-row">
							{alternatives.map((alt) => (
								<Link
									className="inline-flex items-center justify-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
									href={alt.href}
									key={alt.slug}
								>
									{alt.label}
									<ArrowRight className="h-4 w-4" />
								</Link>
							))}
						</div>
					</FadeIn>
				</div>
			</section>

			{/* Bottom CTA Section */}
			<section className="bg-background">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<FadeIn>
						<div className="text-center">
							<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
								Your first alert can be routed in 10 minutes
							</h2>
							<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
								14-day free trial. No credit card. Cancel anytime.
							</p>
							<div className="mt-10">
								<Button asChild className="text-base" size="lg">
									<Link href="/signup">
										Start your free trial
										<ArrowRight className="ml-2 h-4 w-4" />
									</Link>
								</Button>
							</div>
						</div>
					</FadeIn>
				</div>
			</section>
		</>
	);
}
