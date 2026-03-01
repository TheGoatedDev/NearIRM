import { AlertTriangle } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { SeverityMatrixBuilder } from "./_components/severity-matrix-builder";

const title = "Incident Severity Matrix Builder — Free Tool | NearIRM";
const description =
	"Build a custom incident severity matrix with priority levels, response times, notification channels, and examples. Export as Markdown for your team's runbook.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/incident-severity-matrix" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title,
		description,
		url: "/tools/incident-severity-matrix",
	},
};

const faqs = [
	{
		question: "What is a severity matrix?",
		answer:
			"A severity matrix is a structured framework that defines how your team classifies incidents by impact and urgency. Each severity level maps to specific response times, escalation paths, and notification channels so that everyone knows exactly how to react when an incident occurs.",
	},
	{
		question: "How many severity levels should we have?",
		answer:
			"Most teams use 3 to 5 severity levels. Fewer than 3 doesn't provide enough granularity, while more than 5 can create confusion during high-pressure incidents. Four levels (Critical, High, Medium, Low) is the most common starting point.",
	},
	{
		question: "What criteria define each level?",
		answer:
			"Criteria typically include user impact (how many users are affected), business impact (revenue loss, SLA breaches), data integrity (data loss or corruption), and availability (full outage vs. degraded service). The best matrices combine objective metrics with clear examples.",
	},
	{
		question: "How do you assign severity during an incident?",
		answer:
			"The on-call responder makes the initial severity call based on the matrix criteria. It's better to over-classify and de-escalate than to under-classify and miss response windows. Most teams empower any responder to raise severity and require a lead to lower it.",
	},
];

export default function IncidentSeverityMatrixPage() {
	const webAppLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "Incident Severity Matrix Builder",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/incident-severity-matrix`,
		applicationCategory: "BusinessApplication",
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
				description="Define severity levels, response times, and notification channels for your incident response process."
				faqs={faqs}
				icon={AlertTriangle}
				title="Incident Severity Matrix Builder"
			>
				<SeverityMatrixBuilder />
			</ToolPageLayout>
		</>
	);
}
