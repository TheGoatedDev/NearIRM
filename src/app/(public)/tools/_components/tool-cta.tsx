import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { DemoCTA } from "@/components/marketing/demo-cta";
import { FadeIn } from "@/components/marketing/fade-in";
import { Button } from "@/components/ui/button";
import { PRICING } from "@/lib/pricing";

export function ToolCTA() {
	return (
		<FadeIn as="section" className="px-4 py-16 md:py-24">
			<div className="container mx-auto max-w-3xl text-center">
				<h2 className="font-bold text-3xl tracking-tight">
					Automate your incident response
				</h2>
				<p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
					Free tools are a great start. NearIRM automates the entire workflow
					&mdash; alerting, escalation, on-call scheduling, and notifications
					&mdash; starting at ${PRICING.monthly}/mo.
				</p>
				<div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
					<Button
						asChild
						className="shadow-[0_0_16px_oklch(0.65_0.22_285_/_0.25)] transition-all duration-200 hover:shadow-[0_0_24px_oklch(0.65_0.22_285_/_0.45)]"
						size="lg"
					>
						<Link href="/signup">
							Start for free
							<ArrowRight className="ml-2 size-4" />
						</Link>
					</Button>
					<DemoCTA />
					<Button asChild size="lg" variant="outline">
						<Link href="/pricing">View pricing</Link>
					</Button>
				</div>
			</div>
		</FadeIn>
	);
}
