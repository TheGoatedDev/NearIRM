import type { LucideIcon } from "lucide-react";
import { FadeIn } from "@/components/marketing/fade-in";
import { FAQSection } from "@/components/marketing/faq-section";
import { ToolCTA } from "./tool-cta";

interface FAQ {
	question: string;
	answer: string;
}

interface ToolPageLayoutProps {
	icon: LucideIcon;
	title: string;
	description: string;
	children: React.ReactNode;
	faqs: FAQ[];
}

export function ToolPageLayout({
	icon: Icon,
	title,
	description,
	children,
	faqs,
}: ToolPageLayoutProps) {
	return (
		<div className="min-h-screen">
			{/* Hero */}
			<section className="relative overflow-hidden px-4 pt-32 pb-16">
				<div
					aria-hidden="true"
					className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,oklch(0.65_0.22_285_/_0.08),transparent_70%)]"
				/>
				<div className="container relative mx-auto max-w-4xl text-center">
					<FadeIn>
						<div className="mb-6 inline-flex items-center justify-center rounded-2xl border border-purple-500/20 bg-purple-500/10 p-4">
							<Icon className="size-8 text-purple-400" />
						</div>
					</FadeIn>
					<FadeIn delay={100}>
						<h1 className="font-bold text-4xl tracking-tight md:text-5xl">
							{title}
						</h1>
					</FadeIn>
					<FadeIn delay={200}>
						<p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
							{description}
						</p>
					</FadeIn>
				</div>
			</section>

			{/* Tool */}
			<section className="px-4 pb-16">
				<FadeIn>
					<div className="container mx-auto max-w-5xl">{children}</div>
				</FadeIn>
			</section>

			{/* CTA */}
			<ToolCTA />

			{/* FAQ */}
			<FAQSection faqs={faqs} />
		</div>
	);
}
