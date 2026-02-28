import { ChevronDown } from "lucide-react";
import type { FAQPage, WithContext } from "schema-dts";
import { JsonLd } from "@/lib/json-ld";

interface FAQ {
	question: string;
	answer: string;
}

interface FAQSectionProps {
	faqs: FAQ[];
}

function FAQItem({ question, answer }: FAQ) {
	return (
		<details className="group border-border border-b py-4">
			<summary className="flex cursor-pointer list-none items-center justify-between font-medium">
				{question}
				<ChevronDown className="size-5 text-muted-foreground transition-all duration-200 group-open:rotate-180" />
			</summary>
			<p className="mt-3 text-muted-foreground transition-all duration-200">
				{answer}
			</p>
		</details>
	);
}

export function FAQSection({ faqs }: FAQSectionProps) {
	const faqPageLd: WithContext<FAQPage> = {
		"@context": "https://schema.org",
		"@type": "FAQPage",
		mainEntity: faqs.map((faq) => ({
			"@type": "Question" as const,
			name: faq.question,
			acceptedAnswer: {
				"@type": "Answer" as const,
				text: faq.answer,
			},
		})),
	};

	return (
		<section className="px-4 py-16 md:py-24">
			<JsonLd data={faqPageLd} />
			<div className="mx-auto max-w-4xl">
				<h2 className="mb-8 text-center font-bold text-3xl tracking-tight">
					Frequently asked questions
				</h2>
				<div className="mx-auto max-w-2xl">
					{faqs.map((faq) => (
						<FAQItem key={faq.question} {...faq} />
					))}
				</div>
			</div>
		</section>
	);
}
