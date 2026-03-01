import { ClipboardList } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { ManagementTemplateGenerator } from "./_components/management-template-generator";

const title = "Incident Management Template — Free Generator | NearIRM";
const description =
	"Generate a complete incident management workflow template. Define detection, triage, response, and postmortem phases with roles and communication plans.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/incident-management-template" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title,
		description,
		url: "/tools/incident-management-template",
	},
};

const faqs = [
	{
		question: "What is incident management?",
		answer:
			"Incident management is the process of identifying, analyzing, and resolving unplanned interruptions or reductions in service quality. It encompasses everything from initial detection and triage through response coordination, resolution, and post-incident review to restore normal operations as quickly as possible and minimize business impact.",
	},
	{
		question: "What are the stages of incident management?",
		answer:
			"Incident management typically follows five stages: Detection (identifying that something is wrong via monitoring, alerts, or user reports), Triage (assessing severity and impact to prioritize the response), Response (coordinating the team, communicating with stakeholders, and working toward a fix), Resolution (implementing the fix and verifying the service is restored), and Postmortem (reviewing what happened, identifying root causes, and creating action items to prevent recurrence).",
	},
	{
		question: "How do you set up an incident management process?",
		answer:
			"Start by defining severity levels (P1 through P4) with clear criteria for each. Assign roles such as Incident Commander, Communications Lead, and Technical Lead. Set up monitoring and alerting to detect issues early. Create communication templates for internal teams, customers, and status pages. Establish escalation policies with timeouts. Finally, make postmortems a mandatory, blameless practice after every significant incident.",
	},
	{
		question: "What is a postmortem?",
		answer:
			"A postmortem (also called a post-incident review) is a structured analysis conducted after an incident is resolved. It documents the timeline of events, identifies root causes, quantifies impact, and produces concrete action items to prevent similar incidents. Best practice is to run blameless postmortems that focus on systemic improvements rather than individual fault, encouraging honest and thorough analysis.",
	},
];

export default function IncidentManagementTemplatePage() {
	const webAppLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "Incident Management Template Generator",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/incident-management-template`,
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
				icon={ClipboardList}
				title="Incident Management Template"
			>
				<ManagementTemplateGenerator />
			</ToolPageLayout>
		</>
	);
}
