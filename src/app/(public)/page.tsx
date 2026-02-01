import type { Metadata } from "next";
import type { Organization, SoftwareApplication, WithContext } from "schema-dts";
import Link from "next/link";
import {
	Bell,
	Users,
	Calendar,
	Activity,
	AlertCircle,
	Webhook,
	ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/lib/json-ld";
import { HeroAnimation } from "@/components/marketing/hero-animation";
import { PRICING } from "@/lib/pricing";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
	title: "Simple, reliable alert routing",
	description:
		"NearIRM is the simpler PagerDuty alternative. Alert routing that reaches the right person, reliably, every time.",
	alternates: {
		canonical: "/",
	},
	openGraph: {
		title: "NearIRM - Simple, reliable alert routing",
		description: "The simpler PagerDuty alternative for incident response teams",
		url: "/",
		images: [
			{
				url: "/api/og?title=Simple%2C%20reliable%20alert%20routing&description=The%20simpler%20PagerDuty%20alternative",
				width: 1200,
				height: 630,
				alt: "NearIRM - Simple, reliable alert routing",
			},
		],
	},
};

const organizationLd: WithContext<Organization> = {
	"@context": "https://schema.org",
	"@type": "Organization",
	name: "NearIRM",
	url: appUrl,
	logo: `${appUrl}/logo.png`,
};

const softwareAppLd: WithContext<SoftwareApplication> = {
	"@context": "https://schema.org",
	"@type": "SoftwareApplication",
	name: "NearIRM",
	applicationCategory: "BusinessApplication",
	description: "Simple, reliable alert routing for incident response teams",
	operatingSystem: "Web",
	offers: {
		"@type": "Offer",
		price: `${PRICING.monthly}.00`,
		priceCurrency: "USD",
	},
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
				<div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
					<div className="grid gap-12 lg:grid-cols-2 lg:gap-8 items-center">
						{/* Left: Content */}
						<div className="text-center lg:text-left">
							<h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
								On-call shouldn&apos;t be complicated
							</h1>
							<p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto lg:mx-0">
								Simple, reliable alert routing that reaches the right person, every
								time. No feature bloat. No per-user pricing. Just alerts that work.
							</p>

							{/* CTAs */}
							<div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
								<Button asChild size="lg" className="text-base">
									<Link href="/signup">
										Get started free
										<ArrowRight className="ml-2 h-4 w-4" />
									</Link>
								</Button>
								<Button asChild size="lg" variant="outline" className="text-base">
									<Link href="#features">See how it works</Link>
								</Button>
							</div>

							{/* Integration logos */}
							<div className="mt-12 border-t border-border pt-8">
								<p className="text-sm text-muted-foreground mb-4">
									Integrates with your monitoring stack
								</p>
								<div className="flex flex-wrap gap-6 justify-center lg:justify-start">
									{integrations.map((integration) => (
										<div
											key={integration.label}
											className="flex items-center gap-2 text-muted-foreground"
										>
											<integration.icon className="h-5 w-5" />
											<span className="text-sm font-medium">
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
					<div className="absolute -top-1/2 left-1/2 -translate-x-1/2 w-[800px] h-[800px] bg-purple-500/5 rounded-full blur-3xl" />
				</div>
			</section>

			{/* Social Proof Section */}
			<section className="border-y border-border bg-muted/30">
				<div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
					<p className="text-center text-sm font-medium text-muted-foreground mb-8">
						Trusted by on-call teams
					</p>
					<div className="flex flex-wrap justify-center gap-8 lg:gap-12">
						{/* Placeholder company logos */}
						{Array.from({ length: 5 }).map((_, i) => (
							<div
								key={`logo-${i}`}
								className="h-8 w-24 rounded bg-muted animate-pulse"
							/>
						))}
					</div>
				</div>
			</section>

			{/* Features Section */}
			<section id="features" className="bg-background">
				<div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
					<div className="text-center mb-16">
						<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
							Everything you need, nothing you don&apos;t
						</h2>
						<p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
							Purpose-built for teams who want reliable alerts without the enterprise
							complexity.
						</p>
					</div>

					<div className="grid gap-8 md:grid-cols-3">
						{features.map((feature) => (
							<div
								key={feature.title}
								className="relative rounded-2xl border border-border bg-card p-8 hover:border-purple-400/50 transition-colors"
							>
								<div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-6">
									<feature.icon className="h-6 w-6 text-purple-400" />
								</div>
								<h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
								<p className="text-muted-foreground">{feature.description}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Bottom CTA Section */}
			<section className="bg-muted/30">
				<div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
					<div className="text-center">
						<h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
							Ready to simplify on-call?
						</h2>
						<p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
							Start your 14-day free trial today. No credit card required.
						</p>
						<div className="mt-10">
							<Button asChild size="lg" className="text-base">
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
