import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { RunbookGenerator } from "./_components/runbook-generator";

const title = "Runbook Template Generator — Free Tool | NearIRM";
const description =
	"Create step-by-step runbooks for incident response. Define response procedures, rollback steps, and export ready-to-use markdown templates for your team.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/runbook-template-generator" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title,
		description,
		url: "/tools/runbook-template-generator",
	},
};

const faqs = [
	{
		question: "What is a runbook?",
		answer:
			"A runbook is a documented set of step-by-step procedures that an operations or engineering team follows to handle specific incidents, alerts, or routine tasks. Runbooks standardize responses so that anyone on-call can resolve issues quickly and consistently, even if they are unfamiliar with the service.",
	},
	{
		question: "Why are runbooks important?",
		answer:
			"Runbooks reduce mean time to recovery (MTTR) by eliminating guesswork during incidents. They ensure consistent response quality regardless of who is on-call, help onboard new team members faster, and create an auditable record of how incidents should be handled. Teams with well-maintained runbooks resolve incidents up to 50% faster.",
	},
	{
		question: "What should a runbook include?",
		answer:
			"A good runbook should include the service name and type, prerequisites and required access, numbered response steps with clear descriptions, a rollback procedure in case the fix causes further issues, and a contacts table with the on-call engineer and service owner. It should be specific enough that someone unfamiliar with the service can follow it.",
	},
	{
		question: "How often should runbooks be updated?",
		answer:
			"Runbooks should be reviewed and updated after every incident where they were used, at minimum quarterly, and whenever there are significant changes to the service architecture, deployment process, or team structure. Stale runbooks can be worse than no runbook at all, so schedule regular reviews as part of your operational hygiene.",
	},
];

export default function RunbookTemplateGeneratorPage() {
	const webAppLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "Runbook Template Generator",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/runbook-template-generator`,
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
				icon={BookOpen}
				title="Runbook Template Generator"
			>
				<RunbookGenerator />
			</ToolPageLayout>
		</>
	);
}
