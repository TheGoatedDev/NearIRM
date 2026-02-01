import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PricingToggle } from "@/components/marketing/pricing-toggle";
import { PRICING } from "@/lib/pricing";

export const metadata: Metadata = {
	title: "Pricing",
	description:
		"Simple, transparent pricing. One plan, unlimited users. Start free, upgrade when ready.",
	alternates: { canonical: "/pricing" },
};

const features = [
	"Unlimited users",
	"Unlimited alerts",
	"All notification channels (Push, WhatsApp, Email)",
	"Escalation policies",
	"On-call schedules",
	"12 months incident history*",
	"Priority support",
];

const faqs = [
	{
		question: "When will I be charged?",
		answer:
			"After your 14-day free trial ends. Cancel anytime before and you won't be charged.",
	},
	{
		question: "Can I cancel anytime?",
		answer:
			"Yes, cancel from settings at any time. No questions asked, no hidden fees.",
	},
	{
		question: "What's your refund policy?",
		answer:
			"Full refund within 30 days if you're not satisfied. Just contact us.",
	},
	{
		question: "Do you offer discounts for startups?",
		answer:
			"Yes! Contact us for our startup program with special pricing for early-stage teams.",
	},
];

function FAQItem({
	question,
	answer,
}: {
	question: string;
	answer: string;
}) {
	return (
		<details className="group border-b border-border py-4">
			<summary className="flex cursor-pointer list-none items-center justify-between font-medium">
				{question}
				<ChevronDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
			</summary>
			<p className="mt-3 text-muted-foreground">{answer}</p>
		</details>
	);
}

export default function PricingPage() {
	// Calculate comparison values
	const teamSize = 10;
	const perUserPrice = 20;
	const traditionalCost = teamSize * perUserPrice;
	const savings = traditionalCost - PRICING.monthly;

	return (
		<div className="container mx-auto max-w-5xl px-4 py-16 sm:py-24">
			{/* Hero Section */}
			<div className="text-center mb-16">
				<h1 className="text-4xl font-bold tracking-tight sm:text-5xl mb-4">
					Simple, transparent pricing
				</h1>
				<p className="text-xl text-muted-foreground">
					One plan. Everything included. No per-user fees.
				</p>
			</div>

			{/* Pricing Card */}
			<Card className="mx-auto max-w-lg p-8 md:p-12 mb-24">
				<CardContent className="p-0 space-y-8">
					<PricingToggle />

					{/* Feature List */}
					<ul className="space-y-3">
						{features.map((feature) => (
							<li key={feature} className="flex items-start gap-3">
								<Check className="size-5 shrink-0 text-green-600 mt-0.5" />
								<span>{feature}</span>
							</li>
						))}
					</ul>

					<p className="text-xs text-muted-foreground">
						*Extended retention available on request
					</p>

					{/* CTA Button */}
					<Button asChild size="lg" className="w-full">
						<Link href="/signup">Start free trial</Link>
					</Button>
				</CardContent>
			</Card>

			{/* FAQ Section */}
			<section className="mb-24">
				<h2 className="text-2xl font-bold text-center mb-8">
					Frequently asked questions
				</h2>
				<div className="mx-auto max-w-2xl">
					{faqs.map((faq) => (
						<FAQItem key={faq.question} {...faq} />
					))}
				</div>
			</section>

			{/* Cost Comparison Section */}
			<section className="mb-24">
				<h2 className="text-2xl font-bold text-center mb-8">
					How much you could save
				</h2>
				<div className="mx-auto max-w-2xl">
					<div className="grid grid-cols-2 gap-8 text-center">
						<div className="space-y-2">
							<p className="text-sm text-muted-foreground uppercase tracking-wide">
								NearIRM
							</p>
							<p className="text-4xl font-bold">${PRICING.monthly}</p>
							<p className="text-muted-foreground">/month flat</p>
						</div>
						<div className="space-y-2">
							<p className="text-sm text-muted-foreground uppercase tracking-wide">
								Per-user pricing
							</p>
							<p className="text-4xl font-bold">${traditionalCost}</p>
							<p className="text-muted-foreground">
								${perUserPrice}/user x {teamSize} users
							</p>
						</div>
					</div>
					<div className="mt-8 text-center">
						<p className="text-lg">
							With a {teamSize}-person team, you save{" "}
							<span className="font-bold text-green-600">${savings}/month</span>
						</p>
					</div>
				</div>
			</section>

			{/* Bottom CTA */}
			<section className="text-center">
				<h2 className="text-2xl font-bold mb-4">Ready to simplify on-call?</h2>
				<Button asChild size="lg">
					<Link href="/signup">Start free trial</Link>
				</Button>
			</section>
		</div>
	);
}
