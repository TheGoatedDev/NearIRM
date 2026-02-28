import { Gauge } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { MttrCalculator } from "./_components/mttr-calculator";

const title = "MTTR Calculator — Free Online Tool | NearIRM";
const description =
	"Calculate Mean Time to Resolve (MTTR), Mean Time to Acknowledge (MTTA), and Mean Time Between Failures (MTBF) from your incident data. Compare against industry benchmarks.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/mttr-calculator" },
	openGraph: {
		title,
		description,
		url: "/tools/mttr-calculator",
	},
};

const faqs = [
	{
		question: "What is MTTR?",
		answer:
			"Mean Time to Resolve (MTTR) measures the average time it takes to fully resolve an incident from the moment it is detected. It includes detection, acknowledgement, diagnosis, and remediation. A lower MTTR indicates a more effective incident response process.",
	},
	{
		question: "What is MTTA?",
		answer:
			"Mean Time to Acknowledge (MTTA) measures the average time between when an alert fires and when an engineer acknowledges it. MTTA reflects the responsiveness of your on-call team and the effectiveness of your alerting and escalation policies.",
	},
	{
		question: "What is MTBF?",
		answer:
			"Mean Time Between Failures (MTBF) measures the average time between the resolution of one incident and the detection of the next. A higher MTBF indicates greater system stability and reliability.",
	},
	{
		question: "How can I improve MTTR?",
		answer:
			"To improve MTTR, focus on reducing each phase of the incident lifecycle: set up effective alerting to reduce detection time, implement clear escalation policies to speed up acknowledgement, create runbooks for common issues to accelerate diagnosis, and practice incident response through game days. Automating remediation for known failure modes can also dramatically reduce resolution times.",
	},
];

export default function MttrCalculatorPage() {
	const webAppLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "MTTR Calculator",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/mttr-calculator`,
		applicationCategory: "DeveloperApplication",
		operatingSystem: "Any",
		offers: {
			"@type": "Offer",
			price: "0",
			priceCurrency: "USD",
		},
	};

	return (
		<>
			<JsonLd data={webAppLd} />
			<ToolPageLayout
				description={description}
				faqs={faqs}
				icon={Gauge}
				title="MTTR Calculator"
			>
				<MttrCalculator />
			</ToolPageLayout>
		</>
	);
}
