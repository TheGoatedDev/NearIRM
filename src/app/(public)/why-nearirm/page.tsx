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
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
	title: "Why NearIRM - The Simpler On-Call Alternative",
	description:
		"Tired of complex, expensive on-call tools? NearIRM is the simpler alternative that just works.",
	alternates: {
		canonical: "/why-nearirm",
	},
	openGraph: {
		title: "Why NearIRM | NearIRM",
		description:
			"Tired of complex, expensive on-call tools? NearIRM is the simpler alternative that just works.",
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
			"Per-user fees that balloon as your team grows. Hidden costs for features you need.",
	},
	{
		icon: Clock,
		title: "Setup overhead",
		description:
			"Weeks of configuration. Documentation that requires documentation.",
	},
	{
		icon: Layers,
		title: "Feature bloat",
		description:
			"Paying for incident management, postmortems, status pages, and a dozen features you'll never use.",
	},
	{
		icon: Building2,
		title: "Enterprise sales",
		description:
			"Just want to try it? Talk to sales first. Schedule a demo. Get on a call.",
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
		title: "Simple",
		description: "Get started in minutes, not days",
	},
	{
		title: "Affordable",
		description: "One price, unlimited users",
	},
	{
		title: "Reliable",
		description: "Alerts reach the right person, every time",
	},
];

export default function WhyNearIRMPage() {
	return (
		<div className="flex flex-col">
			{/* Hero Section */}
			<section className="px-4 py-16 md:py-24">
				<div className="mx-auto max-w-4xl space-y-6 text-center">
					<h1 className="font-bold text-4xl tracking-tight md:text-5xl">
						On-call doesn&apos;t have to be painful
					</h1>
					<p className="mx-auto max-w-2xl text-muted-foreground text-xl">
						We built NearIRM because we were tired of the same problems
						you&apos;re facing.
					</p>
				</div>
			</section>

			{/* Pain Points Section (COMPARE-01) */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<div className="mx-auto max-w-4xl">
					<h2 className="mb-4 text-center font-bold text-3xl tracking-tight">
						You&apos;ve tried the enterprise tools...
					</h2>
					<p className="mx-auto mb-12 max-w-2xl text-center text-lg text-muted-foreground">
						And you&apos;ve hit the same walls every time.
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
										<p className="text-muted-foreground">{point.description}</p>
									</div>
								</div>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Transition Section */}
			<section className="px-4 py-16 md:py-24">
				<div className="mx-auto max-w-4xl space-y-6 text-center">
					<h2 className="font-bold text-3xl tracking-tight">
						You need something simpler
					</h2>
					<p className="mx-auto max-w-2xl text-lg text-muted-foreground">
						Alert routing that works out of the box. No sales calls. No
						enterprise contracts. No complexity.
					</p>
				</div>
			</section>

			{/* Comparison Table (COMPARE-02) */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<div className="mx-auto max-w-4xl">
					<div className="mb-12 text-center">
						<h2 className="font-bold text-3xl tracking-tight">
							NearIRM vs Traditional Tools
						</h2>
						<p className="mt-4 text-lg text-muted-foreground">
							See how we stack up
						</p>
					</div>

					<div className="overflow-x-auto rounded-lg border bg-card">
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
				</div>
			</section>

			{/* NearIRM Benefits Section */}
			<section className="px-4 py-16 md:py-24">
				<div className="mx-auto max-w-4xl">
					<h2 className="mb-12 text-center font-bold text-3xl tracking-tight">
						NearIRM is built for teams like yours
					</h2>

					<div className="grid grid-cols-1 gap-6 md:grid-cols-3">
						{benefits.map((benefit) => (
							<div
								className="space-y-3 rounded-lg border border-border bg-card p-6 text-center transition-colors hover:border-purple-400/50"
								key={benefit.title}
							>
								<h3 className="font-semibold text-xl">{benefit.title}</h3>
								<p className="text-muted-foreground">{benefit.description}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Migration Guide Teaser (COMPARE-03) */}
			<section className="bg-muted/30 px-4 py-16 md:py-24">
				<div className="mx-auto max-w-4xl space-y-8 text-center">
					<h2 className="font-bold text-3xl tracking-tight">
						Ready to switch?
					</h2>
					<p className="text-lg text-muted-foreground">
						See how NearIRM compares to the tools you already know.
					</p>
					<div className="flex flex-col justify-center gap-4 sm:flex-row">
						<Link
							className="inline-flex items-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
							href="/alternative/pagerduty"
						>
							<FileText className="h-4 w-4" />
							PagerDuty Alternative
							<ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							className="inline-flex items-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
							href="/alternative/opsgenie"
						>
							<FileText className="h-4 w-4" />
							Opsgenie Alternative
							<ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							className="inline-flex items-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
							href="/alternative/grafana-oncall"
						>
							<FileText className="h-4 w-4" />
							Grafana OnCall Alternative
							<ArrowRight className="h-4 w-4" />
						</Link>
					</div>
				</div>
			</section>

			{/* Bottom CTA */}
			<section className="px-4 py-16 md:py-24">
				<div className="mx-auto max-w-2xl space-y-6 text-center">
					<h2 className="font-bold text-3xl tracking-tight">
						Ready to simplify?
					</h2>
					<p className="text-lg text-muted-foreground">
						Start your 14-day free trial today. No credit card required.
					</p>
					<Button asChild className="text-base" size="lg">
						<Link href="/signup">
							Get started free
							<ArrowRight className="ml-2 h-4 w-4" />
						</Link>
					</Button>
				</div>
			</section>
		</div>
	);
}
