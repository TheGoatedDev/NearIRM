import { Shield } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { PlanGenerator } from "./_components/plan-generator";

const title = "Incident Response Plan Generator — Free Template | NearIRM";
const description =
	"Generate a tailored incident response plan for your organization. Define severity levels, roles, communication channels, and escalation procedures.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/incident-response-plan-generator" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title,
		description,
		url: "/tools/incident-response-plan-generator",
	},
};

const faqs = [
	{
		question: "What is an incident response plan?",
		answer:
			"An incident response plan (IRP) is a documented, structured approach for handling security incidents, service outages, and other disruptions. It defines roles, communication channels, severity levels, and step-by-step procedures so your team can respond quickly and consistently when something goes wrong.",
	},
	{
		question: "Why do I need an incident response plan?",
		answer:
			"Without a clear plan, teams waste critical time figuring out who to contact, how to communicate, and what steps to take during an incident. An IRP reduces mean time to resolution (MTTR), minimizes business impact, ensures regulatory compliance, and helps your team learn from past incidents to prevent recurrence.",
	},
	{
		question: "What should be included in an incident response plan?",
		answer:
			"A comprehensive IRP should include severity level definitions, roles and responsibilities (Incident Commander, Communications Lead, Technical Lead), communication channels and escalation procedures, step-by-step response workflows for each severity, and a post-incident review checklist to drive continuous improvement.",
	},
	{
		question: "How often should an incident response plan be updated?",
		answer:
			"Review and update your IRP at least quarterly, or whenever there is a significant change to your team structure, infrastructure, or tooling. Post-incident reviews are also a great time to identify gaps and refine the plan based on real-world experience.",
	},
];

export default function IncidentResponsePlanGeneratorPage() {
	const jsonLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "Incident Response Plan Generator",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/incident-response-plan-generator`,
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
			<JsonLd data={jsonLd} />
			<ToolPageLayout
				description={description}
				faqs={faqs}
				icon={Shield}
				title="Incident Response Plan Generator"
			>
				<PlanGenerator />
			</ToolPageLayout>
		</>
	);
}
