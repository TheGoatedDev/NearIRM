import type { Metadata } from "next";
import Link from "next/link";
import {
	DollarSign,
	Clock,
	Layers,
	Building2,
	Check,
	X,
	ArrowRight,
	FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
	title: "Why NearIRM",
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
			<section className="py-16 md:py-24 px-4">
				<div className="max-w-4xl mx-auto text-center space-y-6">
					<h1 className="font-bold text-4xl md:text-5xl tracking-tight">
						On-call doesn&apos;t have to be painful
					</h1>
					<p className="text-muted-foreground text-xl max-w-2xl mx-auto">
						We built NearIRM because we were tired of the same problems
						you&apos;re facing.
					</p>
				</div>
			</section>

			{/* Pain Points Section (COMPARE-01) */}
			<section className="py-16 md:py-24 px-4 bg-muted/30">
				<div className="max-w-4xl mx-auto">
					<h2 className="font-bold text-3xl tracking-tight text-center mb-4">
						You&apos;ve tried the enterprise tools...
					</h2>
					<p className="text-muted-foreground text-lg text-center mb-12 max-w-2xl mx-auto">
						And you&apos;ve hit the same walls every time.
					</p>

					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						{painPoints.map((point) => (
							<div
								key={point.title}
								className="bg-card border border-border rounded-lg p-6 border-l-4 border-l-destructive/50"
							>
								<div className="flex items-start gap-4">
									<div className="shrink-0 w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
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
			<section className="py-16 md:py-24 px-4">
				<div className="max-w-4xl mx-auto text-center space-y-6">
					<h2 className="font-bold text-3xl tracking-tight">
						You need something simpler
					</h2>
					<p className="text-muted-foreground text-lg max-w-2xl mx-auto">
						Alert routing that works out of the box. No sales calls. No
						enterprise contracts. No complexity.
					</p>
				</div>
			</section>

			{/* Comparison Table (COMPARE-02) */}
			<section className="py-16 md:py-24 px-4 bg-muted/30">
				<div className="max-w-4xl mx-auto">
					<div className="text-center mb-12">
						<h2 className="font-bold text-3xl tracking-tight">
							NearIRM vs Traditional Tools
						</h2>
						<p className="text-muted-foreground text-lg mt-4">
							See how we stack up
						</p>
					</div>

					<div className="bg-card border rounded-lg overflow-x-auto">
						<table className="w-full min-w-[500px]">
							<thead className="sticky top-0 bg-muted/50">
								<tr className="border-b">
									<th className="text-left p-4 font-semibold">Aspect</th>
									<th className="text-center p-4 font-semibold text-primary">
										NearIRM
									</th>
									<th className="text-center p-4 font-semibold text-muted-foreground">
										Traditional Tools
									</th>
								</tr>
							</thead>
							<tbody>
								{comparisonRows.map((row, index) => (
									<tr
										key={row.aspect}
										className={`${
											index % 2 === 0 ? "bg-background" : "bg-muted/20"
										} ${index < comparisonRows.length - 1 ? "border-b" : ""}`}
									>
										<td className="p-4 font-medium">{row.aspect}</td>
										<td className="p-4 text-center">
											<div className="flex items-center justify-center gap-2">
												<Check className="h-5 w-5 text-green-500 shrink-0" />
												<span className="text-sm">{row.nearirm}</span>
											</div>
										</td>
										<td className="p-4 text-center">
											<div className="flex items-center justify-center gap-2 text-muted-foreground">
												<X className="h-5 w-5 text-red-500 shrink-0" />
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
			<section className="py-16 md:py-24 px-4">
				<div className="max-w-4xl mx-auto">
					<h2 className="font-bold text-3xl tracking-tight text-center mb-12">
						NearIRM is built for teams like yours
					</h2>

					<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
						{benefits.map((benefit) => (
							<div
								key={benefit.title}
								className="bg-card border border-border rounded-lg p-6 text-center space-y-3 hover:border-purple-400/50 transition-colors"
							>
								<h3 className="font-semibold text-xl">{benefit.title}</h3>
								<p className="text-muted-foreground">{benefit.description}</p>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* Migration Guide Teaser (COMPARE-03) */}
			<section className="py-16 md:py-24 px-4 bg-muted/30">
				<div className="max-w-2xl mx-auto text-center space-y-6">
					<h2 className="font-bold text-3xl tracking-tight">
						Ready to switch?
					</h2>
					<p className="text-muted-foreground text-lg">
						Migrating from another tool? Our docs walk you through it step by
						step.
					</p>
					<Link
						href="/docs"
						className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
					>
						<FileText className="h-4 w-4" />
						Read the migration guide
						<ArrowRight className="h-4 w-4" />
					</Link>
				</div>
			</section>

			{/* Bottom CTA */}
			<section className="py-16 md:py-24 px-4">
				<div className="max-w-2xl mx-auto text-center space-y-6">
					<h2 className="font-bold text-3xl tracking-tight">
						Ready to simplify?
					</h2>
					<p className="text-muted-foreground text-lg">
						Start your 14-day free trial today. No credit card required.
					</p>
					<Button asChild size="lg" className="text-base">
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
