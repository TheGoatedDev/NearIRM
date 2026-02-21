import {
	Activity,
	AlertCircle,
	ArrowRight,
	Bell,
	Calendar,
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
import { HeroAnimation } from "@/components/marketing/hero-animation";
import { Button } from "@/components/ui/button";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { PRICING } from "@/lib/pricing";

export const metadata: Metadata = {
	title: "PagerDuty Alternative - Simple Alert Routing from $29/mo",
	description:
		"NearIRM is the #1 PagerDuty alternative for teams who want simple, reliable alert routing without per-user pricing. Unlimited users, $29/mo flat. Free trial.",
	alternates: {
		canonical: "/",
	},
	openGraph: {
		title: "NearIRM - The Simpler PagerDuty Alternative",
		description:
			"Simple alert routing without per-user pricing. Unlimited users, $29/mo flat. Free 14-day trial.",
		url: "/",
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
		"Simple, reliable alert routing for incident response teams. The PagerDuty alternative with flat-rate pricing.",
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

const features = [
	{
		icon: Bell,
		title: "Instant Alerts",
		description: "Get notified via push, WhatsApp, or email",
	},
	{
		icon: Users,
		title: "Team Routing",
		description: "Automatically route to the right on-call team",
	},
	{
		icon: Calendar,
		title: "Smart Schedules",
		description: "Set up rotations in minutes, not hours",
	},
] as const;

const integrations = [
	{ icon: Activity, label: "Grafana" },
	{ icon: AlertCircle, label: "Prometheus" },
	{ icon: Webhook, label: "Custom webhooks" },
] as const;

export default function HomePage() {
	return (
		<>
			<JsonLd data={organizationLd} />
			<JsonLd data={softwareAppLd} />

			{/* Hero Section */}
			<section className="relative overflow-hidden bg-background">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
						{/* Left: Content */}
						<div className="text-center lg:text-left">
							<h1 className="font-bold text-4xl tracking-tight sm:text-5xl lg:text-6xl">
								On-call shouldn&apos;t be complicated
							</h1>
							<p className="mx-auto mt-6 max-w-xl text-lg text-muted-foreground lg:mx-0">
								Simple, reliable alert routing that reaches the right person,
								every time. No feature bloat. No per-user pricing. Just alerts
								that work.
							</p>

							{/* CTAs */}
							<div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row lg:justify-start">
								<Button asChild className="text-base" size="lg">
									<Link href="/signup">
										Get started free
										<ArrowRight className="ml-2 h-4 w-4" />
									</Link>
								</Button>
								<Button
									asChild
									className="text-base"
									size="lg"
									variant="outline"
								>
									<Link href="#features">See how it works</Link>
								</Button>
							</div>

							{/* Integration logos */}
							<div className="mt-12 border-border border-t pt-8">
								<p className="mb-4 text-muted-foreground text-sm">
									Integrates with your monitoring stack
								</p>
								<div className="flex flex-wrap justify-center gap-6 lg:justify-start">
									{integrations.map((integration) => (
										<div
											className="flex items-center gap-2 text-muted-foreground"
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
					<div className="absolute -top-1/2 left-1/2 h-[800px] w-[800px] -translate-x-1/2 rounded-full bg-purple-500/5 blur-3xl" />
				</div>
			</section>

			{/* Social Proof Section */}
			<section className="border-border border-y bg-muted/30">
				<div className="container px-4 py-16 sm:px-6 lg:px-8">
					<p className="mb-8 text-center font-medium text-muted-foreground text-sm">
						Trusted by on-call teams
					</p>
					<div className="flex flex-wrap justify-center gap-8 lg:gap-12">
						{/* Placeholder company logos */}
						{Array.from({ length: 5 }).map((_, i) => (
							<div
								className="h-8 w-24 animate-pulse rounded bg-muted"
								// biome-ignore lint/suspicious/noArrayIndexKey: Static placeholder skeletons
								key={`logo-${i}`}
							/>
						))}
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section className="bg-background" id="features">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<div className="mb-16 text-center">
						<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
							Everything you need, nothing you don&apos;t
						</h2>
						<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
							Purpose-built for teams who want reliable alerts without the
							enterprise complexity.
						</p>
					</div>

					<div className="grid gap-8 md:grid-cols-3">
						{features.map((feature) => (
							<div
								className="relative rounded-2xl border border-border bg-card p-8 transition-colors hover:border-purple-400/50"
								key={feature.title}
							>
								<div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-purple-500/10">
									<feature.icon className="h-6 w-6 text-purple-400" />
								</div>
								<h3 className="mb-2 font-semibold text-xl">{feature.title}</h3>
								<p className="text-muted-foreground">{feature.description}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Switching from another tool? */}
			<section className="bg-muted/30">
				<div className="container px-4 py-16 sm:px-6 lg:px-8">
					<div className="mb-8 text-center">
						<h2 className="font-bold text-2xl tracking-tight sm:text-3xl">
							Switching from another tool?
						</h2>
						<p className="mt-3 text-muted-foreground">
							See how NearIRM compares to the tools you already know.
						</p>
					</div>
					<div className="flex flex-col justify-center gap-4 sm:flex-row">
						<Link
							className="inline-flex items-center justify-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
							href="/alternative/pagerduty"
						>
							PagerDuty Alternative
							<ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							className="inline-flex items-center justify-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
							href="/alternative/opsgenie"
						>
							Opsgenie Alternative
							<ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							className="inline-flex items-center justify-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
							href="/alternative/grafana-oncall"
						>
							Grafana OnCall Alternative
							<ArrowRight className="h-4 w-4" />
						</Link>
					</div>
				</div>
			</section>

			{/* Bottom CTA Section */}
			<section className="bg-background">
				<div className="container px-4 py-24 sm:px-6 lg:px-8">
					<div className="text-center">
						<h2 className="font-bold text-3xl tracking-tight sm:text-4xl">
							Ready to simplify on-call?
						</h2>
						<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
							Start your 14-day free trial today. No credit card required.
						</p>
						<div className="mt-10">
							<Button asChild className="text-base" size="lg">
								<Link href="/signup">
									Get started free
									<ArrowRight className="ml-2 h-4 w-4" />
								</Link>
							</Button>
						</div>
					</div>
				</div>
			</section>
		</>
	);
}
