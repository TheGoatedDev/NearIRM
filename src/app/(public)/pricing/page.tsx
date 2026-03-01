import { Check, ChevronDown } from "lucide-react";
import type { Metadata } from "next";
import type { FAQPage, WithContext } from "schema-dts";
import { DemoCTA } from "@/components/marketing/demo-cta";
import { EmailLink } from "@/components/marketing/email-link";
import { FadeIn } from "@/components/marketing/fade-in";
import { Card, CardContent } from "@/components/ui/card";
import { JsonLd } from "@/lib/json-ld";
import { PRICING } from "@/lib/pricing";
import { PricingCTA } from "./_components/pricing-cta";

export const metadata: Metadata = {
	title: "Pricing — $29/mo Flat, Unlimited Users | NearIRM",
	description:
		"One plan, one price. $29/mo for your whole team. Every feature included. 14-day free trial, no credit card.",
	alternates: { canonical: "/pricing" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "Pricing | NearIRM",
		description:
			"One plan, one price. $29/mo for your whole team. Every feature included.",
		url: "/pricing",
		images: [
			{
				url: `/api/og?title=Pricing&description=%2429%2Fmo%20flat%20for%20unlimited%20users`,
				width: 1200,
				height: 630,
				alt: "NearIRM Pricing",
			},
		],
	},
};

const features = [
	"Unlimited users — add your whole team without watching the bill climb",
	"Unlimited alerts — no throttling, no overage fees",
	"Push, WhatsApp, and email notifications — all included",
	"Escalation policies — alerts climb the chain until someone responds",
	"On-call schedules — weekly rotations with one-click overrides",
	'12 months of incident history — answer "what happened last quarter?" instantly',
	"Priority support — real replies from real people",
];

const faqs: {
	question: string;
	answer: React.ReactNode;
	textAnswer: string;
}[] = [
	{
		question: "When does billing start?",
		answer:
			"Your 14-day trial is fully free. We charge after day 14 — cancel before then and you pay nothing.",
		textAnswer:
			"Your 14-day trial is fully free. We charge after day 14 — cancel before then and you pay nothing.",
	},
	{
		question: "Can I cancel anytime?",
		answer:
			"Cancel from your settings page whenever you want. No cancellation calls. No retention flows. Just a button.",
		textAnswer:
			"Cancel from your settings page whenever you want. No cancellation calls. No retention flows. Just a button.",
	},
	{
		question: "What's your refund policy?",
		answer:
			"Full refund within 30 days, no questions. Email us and we process it same day.",
		textAnswer:
			"Full refund within 30 days, no questions. Email us and we process it same day.",
	},
	{
		question: "Do you offer discounts for startups?",
		answer: (
			<>
				Yes — email us at{" "}
				<EmailLink
					className="text-primary hover:underline"
					domain="nearlunar.com"
					user="irm"
				/>{" "}
				with a bit about your team. We have special pricing for early-stage
				companies.
			</>
		),
		textAnswer:
			"Yes — email us with a bit about your team. We have special pricing for early-stage companies.",
	},
];

function FAQItem({
	question,
	answer,
}: {
	question: string;
	answer: React.ReactNode;
}) {
	return (
		<details className="group border-border border-b py-4">
			<summary className="flex cursor-pointer list-none items-center justify-between font-medium">
				{question}
				<ChevronDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
			</summary>
			<p className="mt-3 text-muted-foreground">{answer}</p>
		</details>
	);
}

const faqPageLd: WithContext<FAQPage> = {
	"@context": "https://schema.org",
	"@type": "FAQPage",
	mainEntity: faqs.map((faq) => ({
		"@type": "Question" as const,
		name: faq.question,
		acceptedAnswer: {
			"@type": "Answer" as const,
			text: faq.textAnswer,
		},
	})),
};

export default function PricingPage() {
	// Calculate comparison values
	const teamSize = 10;
	const perUserPrice = 20;
	const traditionalCost = teamSize * perUserPrice;
	const savings = traditionalCost - PRICING.monthly;

	return (
		<div className="container mx-auto max-w-5xl px-4 py-24 sm:py-24">
			<JsonLd data={faqPageLd} />

			{/* Hero Section */}
			<FadeIn className="mb-16 text-center">
				<h1 className="mb-4 font-bold text-4xl tracking-tight sm:text-5xl">
					One plan. $29/mo. Your whole team.
				</h1>
				<p className="text-muted-foreground text-xl">
					Every feature. Every notification channel. Unlimited users. No
					surprises on the invoice.
				</p>
			</FadeIn>

			{/* Pricing Card */}
			<FadeIn delay={100}>
				<Card className="mx-auto mb-24 max-w-lg p-8 md:p-12">
					<CardContent className="space-y-8 p-0">
						<div className="space-y-2 text-center">
							<div className="flex items-baseline justify-center gap-2">
								<span className="font-bold text-5xl tracking-tight">
									$<span className="font-mono">{PRICING.monthly}</span>
								</span>
								<span className="text-muted-foreground text-xl">/month</span>
							</div>
							<p className="text-muted-foreground text-sm">
								or $<span className="font-mono">{PRICING.annual}</span>/year
								(save {PRICING.savings}%)
							</p>
						</div>

						{/* Feature List */}
						<ul className="space-y-3">
							{features.map((feature) => (
								<li className="flex items-start gap-3" key={feature}>
									<Check className="mt-0.5 size-5 shrink-0 text-green-600" />
									<span>{feature}</span>
								</li>
							))}
						</ul>

						<p className="text-muted-foreground text-xs">
							*Extended retention available on request
						</p>

						{/* CTA Buttons */}
						<PricingCTA className="w-full" />
						<DemoCTA className="w-full" />
					</CardContent>
				</Card>
			</FadeIn>

			{/* FAQ Section */}
			<FadeIn delay={150}>
				<section className="mb-24">
					<h2 className="mb-8 text-center font-bold text-2xl">
						Frequently asked questions
					</h2>
					<div className="mx-auto max-w-2xl">
						{faqs.map((faq) => (
							<FAQItem key={faq.question} {...faq} />
						))}
					</div>
				</section>
			</FadeIn>

			{/* Cost Comparison Section */}
			<FadeIn delay={200}>
				<section className="mb-24">
					<h2 className="mb-8 text-center font-bold text-2xl">
						The math on per-user pricing
					</h2>
					<div className="mx-auto max-w-2xl">
						<div className="grid grid-cols-2 gap-8 text-center">
							<div className="space-y-2">
								<p className="text-muted-foreground text-sm uppercase tracking-wide">
									NearIRM
								</p>
								<p className="font-bold text-4xl">
									$<span className="font-mono">{PRICING.monthly}</span>
								</p>
								<p className="text-muted-foreground">/month flat</p>
							</div>
							<div className="space-y-2">
								<p className="text-muted-foreground text-sm uppercase tracking-wide">
									Per-user pricing
								</p>
								<p className="font-bold text-4xl">
									$<span className="font-mono">{traditionalCost}</span>
								</p>
								<p className="text-muted-foreground">
									$<span className="font-mono">{perUserPrice}</span>/user x{" "}
									{teamSize} users
								</p>
							</div>
						</div>
						<div className="mt-8 text-center">
							<p className="text-lg">
								With a {teamSize}-person team, you save{" "}
								<span className="font-bold text-green-600">
									$<span className="font-mono">{savings}</span>/month
								</span>
							</p>
						</div>
					</div>
				</section>
			</FadeIn>

			{/* Bottom CTA */}
			<FadeIn delay={250}>
				<section className="text-center">
					<h2 className="mb-4 font-bold text-2xl">
						Try it for 14 days. Keep it if it clicks.
					</h2>
					<div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
						<PricingCTA />
						<DemoCTA />
					</div>
				</section>
			</FadeIn>
		</div>
	);
}
