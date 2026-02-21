import { ArrowRight } from "lucide-react";
import Link from "next/link";

const alternatives = [
	{
		slug: "pagerduty",
		label: "PagerDuty Alternative",
		href: "/alternative/pagerduty",
	},
	{
		slug: "opsgenie",
		label: "Opsgenie Alternative",
		href: "/alternative/opsgenie",
	},
	{
		slug: "grafana-oncall",
		label: "Grafana OnCall Alternative",
		href: "/alternative/grafana-oncall",
	},
] as const;

interface CrossLinksProps {
	currentSlug: string;
}

export function CrossLinks({ currentSlug }: CrossLinksProps) {
	const otherAlternatives = alternatives.filter(
		(alt) => alt.slug !== currentSlug,
	);

	return (
		<section className="bg-muted/30 px-4 py-16 md:py-24">
			<div className="mx-auto max-w-4xl text-center">
				<h2 className="mb-8 font-bold text-2xl tracking-tight">
					Switching from another tool?
				</h2>
				<div className="flex flex-col justify-center gap-4 sm:flex-row">
					{otherAlternatives.map((alt) => (
						<Link
							className="inline-flex items-center gap-2 rounded-lg border bg-card px-6 py-3 font-medium transition-colors hover:border-purple-400/50"
							href={alt.href}
							key={alt.slug}
						>
							{alt.label}
							<ArrowRight className="h-4 w-4" />
						</Link>
					))}
				</div>
			</div>
		</section>
	);
}
