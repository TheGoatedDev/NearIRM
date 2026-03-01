import {
	Activity,
	ArrowUpRight,
	BarChart3,
	Bell,
	Calendar,
	Check,
	Clock,
	MessageSquare,
	Users,
	Webhook,
	X,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { SoftwareApplication, WithContext } from "schema-dts";
import { DemoCTA } from "@/components/marketing/demo-cta";
import { FadeIn } from "@/components/marketing/fade-in";
import { Button } from "@/components/ui/button";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { PRICING } from "@/lib/pricing";

export const metadata: Metadata = {
	title: "Features — Alert Routing, Schedules, Escalation | NearIRM",
	description:
		"Instant notifications, on-call schedules, and escalation policies. Here's what NearIRM does and how each piece works.",
	alternates: {
		canonical: "/features",
	},
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "Features | NearIRM",
		description:
			"Instant notifications, on-call schedules, and escalation policies. Here's what NearIRM does and how each piece works.",
		url: "/features",
		images: [
			{
				url: "/api/og?title=Features&description=Everything%20you%20need%20for%20reliable%20on-call",
				width: 1200,
				height: 630,
				alt: "NearIRM Features",
			},
		],
	},
};

const features = [
	{
		icon: Bell,
		title: "Instant Notifications",
		description:
			"Push notifications, WhatsApp messages, and emails — delivered within seconds of an alert firing. You choose the channel per person.",
	},
	{
		icon: Users,
		title: "Team Routing",
		description:
			"Alerts match to teams based on the policies you define. The on-call person gets notified. Everyone else sleeps.",
	},
	{
		icon: Calendar,
		title: "Smart Schedules",
		description:
			'Set up a weekly on-call rotation. When someone needs to swap shifts, they click "override" and pick a date. Done.',
	},
	{
		icon: ArrowUpRight,
		title: "Escalation Policies",
		description:
			"If the first person doesn't acknowledge within your timeout, the alert moves to the next person. Keeps climbing until someone responds.",
	},
	{
		icon: Webhook,
		title: "Flexible Integrations",
		description:
			"Native Grafana and Prometheus support. Anything that can send a webhook works too — set it up in under 5 minutes.",
	},
	{
		icon: Clock,
		title: "Incident History",
		description:
			"Every alert, acknowledgment, and escalation logged for 12 months. No retention limits. No paid tier required to access your own history.",
	},
];

const featureDetails = [
	{
		title: "Alert routing that just works",
		description:
			"Define policies once and forget about them. Alerts automatically route to the right person based on schedule, team, and escalation rules. No complex configuration needed.",
		imageSrc: "/images/dashboard-view.png",
		imageAlt: "Alert routing dashboard",
	},
	{
		title: "Schedules your team will actually use",
		description:
			"Set up weekly rotations in minutes. Override with a single click when someone needs to swap shifts. No spreadsheets, no calendar juggling.",
		imageSrc: "/images/schedule-view.png",
		imageAlt: "Schedule management interface",
	},
	{
		title: "Full visibility, 12 months back",
		description:
			'Every alert, every acknowledgment, every escalation — in one timeline. When someone asks "what happened at 3am last Tuesday?" you\'ll have the answer in seconds.',
		imageSrc: "/images/event-log-audit.png",
		imageAlt: "Incident timeline view",
	},
];

const comparisonRows = [
	{ feature: "Setup time", nearirm: "Minutes", traditional: "Hours/Days" },
	{ feature: "Pricing model", nearirm: "Flat rate", traditional: "Per-user" },
	{
		feature: "Escalation policies",
		nearirm: "Included",
		traditional: "Premium tier",
	},
	{
		feature: "Schedules",
		nearirm: "Simple & flexible",
		traditional: "Complex configuration",
	},
	{
		feature: "Incident history",
		nearirm: "12 months included",
		traditional: "Limited or extra cost",
	},
	{
		feature: "Support",
		nearirm: "Direct access",
		traditional: "Tiered by plan",
	},
];

const integrations = [
	{
		name: "Grafana",
		icon: Activity,
		status: "available" as const,
	},
	{
		name: "Prometheus",
		icon: BarChart3,
		status: "available" as const,
	},
	{
		name: "Slack",
		icon: MessageSquare,
		status: "coming soon" as const,
	},
	{
		name: "Custom Webhooks",
		icon: Webhook,
		status: "available" as const,
	},
];

const softwareAppLd: WithContext<SoftwareApplication> = {
	"@context": "https://schema.org",
	"@type": "SoftwareApplication",
	name: "NearIRM",
	url: `${env.NEXT_PUBLIC_APP_URL}/features`,
	applicationCategory: "BusinessApplication",
	description:
		"Alert routing, on-call schedules, and escalation policies for incident response teams.",
	operatingSystem: "Web",
	offers: {
		"@type": "Offer",
		price: String(PRICING.monthly),
		priceCurrency: "USD",
		availability: "https://schema.org/InStock",
	},
	featureList: features.map((f) => f.title).join(", "),
};

export default function FeaturesPage() {
	return (
		<div className="flex flex-col">
			<JsonLd data={softwareAppLd} />

			{/* Hero Section */}
			<section className="px-4 py-20 text-center">
				<FadeIn className="mx-auto max-w-4xl space-y-6">
					<h1 className="font-bold text-5xl tracking-tight md:text-6xl">
						What NearIRM actually does
					</h1>
					<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
						Alert routing, on-call schedules, and escalation policies. That's
						the product. Here's how each piece works.
					</p>
				</FadeIn>
			</section>

			{/* Feature Grid (FEAT-01) */}
			<section className="bg-muted/30 px-4 py-16">
				<div className="mx-auto max-w-6xl">
					<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
						{features.map((feature, index) => (
							<FadeIn delay={index * 75} key={feature.title}>
								<div className="space-y-3 rounded-lg border bg-card p-6 transition-transform duration-300 hover:-translate-y-0.5">
									<feature.icon className="h-8 w-8 text-primary" />
									<h3 className="font-semibold text-lg">{feature.title}</h3>
									<p className="text-muted-foreground">{feature.description}</p>
								</div>
							</FadeIn>
						))}
					</div>
				</div>
			</section>

			{/* Feature Details (FEAT-02) */}
			<section className="px-4 py-20">
				<div className="mx-auto max-w-6xl space-y-24">
					{featureDetails.map((detail, index) => (
						<FadeIn delay={100} key={detail.title}>
							<div
								className={`grid grid-cols-1 items-center gap-12 md:grid-cols-2 ${
									index % 2 === 1 ? "md:[&>*:first-child]:order-2" : ""
								}`}
							>
								<div className="space-y-4">
									<h2 className="font-bold text-3xl tracking-tight">
										{detail.title}
									</h2>
									<p className="text-lg text-muted-foreground leading-relaxed">
										{detail.description}
									</p>
								</div>
								<div className="overflow-hidden rounded-lg border bg-muted">
									<Image
										alt={detail.imageAlt}
										className="h-auto w-full object-cover"
										height={450}
										src={detail.imageSrc}
										width={800}
									/>
								</div>
							</div>
						</FadeIn>
					))}
				</div>
			</section>

			{/* Comparison Table (FEAT-03) */}
			<section className="bg-muted/30 px-4 py-20">
				<div className="mx-auto max-w-4xl">
					<FadeIn>
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">
								NearIRM vs. the enterprise tools
							</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								Feature by feature, side by side.
							</p>
						</div>
						<div className="overflow-hidden rounded-xl border bg-card">
							<table className="w-full">
								<thead>
									<tr className="border-b bg-muted/50">
										<th className="p-4 text-left font-semibold">Feature</th>
										<th className="p-4 text-center font-semibold">NearIRM</th>
										<th className="p-4 text-center font-semibold">
											Traditional Tools
										</th>
									</tr>
								</thead>
								<tbody>
									{comparisonRows.map((row, index) => (
										<tr
											className={
												index < comparisonRows.length - 1 ? "border-b" : ""
											}
											key={row.feature}
										>
											<td className="p-4 font-medium">{row.feature}</td>
											<td className="p-4 text-center">
												<div className="flex items-center justify-center gap-2">
													<Check className="h-5 w-5 text-green-500" />
													<span>{row.nearirm}</span>
												</div>
											</td>
											<td className="p-4 text-center">
												<div className="flex items-center justify-center gap-2 text-muted-foreground">
													<X className="h-5 w-5 text-red-500" />
													<span>{row.traditional}</span>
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

			{/* Integration Logos (FEAT-04) */}
			<section className="px-4 py-20">
				<div className="mx-auto max-w-4xl">
					<FadeIn>
						<div className="mb-12 text-center">
							<h2 className="font-bold text-3xl tracking-tight">
								Connects to what you already use
							</h2>
							<p className="mt-4 text-lg text-muted-foreground">
								Native integrations for the tools your team runs today.
							</p>
						</div>
					</FadeIn>
					<div className="grid grid-cols-2 gap-6 md:grid-cols-4">
						{integrations.map((integration, index) => (
							<FadeIn delay={index * 75} key={integration.name}>
								<div className="space-y-3 rounded-lg border bg-card p-6 text-center transition-colors duration-200 hover:border-purple-400/50">
									<integration.icon className="mx-auto h-10 w-10 text-muted-foreground" />
									<h3 className="font-medium">{integration.name}</h3>
									<span
										className={`inline-block rounded-full px-2 py-1 text-xs ${
											integration.status === "available"
												? "bg-green-500/10 text-green-600"
												: "bg-yellow-500/10 text-yellow-600"
										}`}
									>
										{integration.status}
									</span>
								</div>
							</FadeIn>
						))}
					</div>
				</div>
			</section>

			{/* Bottom CTA */}
			<section className="bg-muted/30 px-4 py-20">
				<FadeIn className="mx-auto max-w-2xl space-y-6 text-center">
					<h2 className="font-bold text-3xl tracking-tight">
						Route your first alert in under 10 minutes
					</h2>
					<p className="text-lg text-muted-foreground">
						Free 14-day trial. No credit card. Full access to everything above.
					</p>
					<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
						<Button asChild size="lg">
							<Link href="/signup">Start your free trial</Link>
						</Button>
						<DemoCTA />
					</div>
				</FadeIn>
			</section>
		</div>
	);
}
