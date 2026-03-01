import { FileText } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { ErrorBudgetCalculator } from "./_components/error-budget-calculator";

const title = "Error Budget Calculator — Free SLO Tool | NearIRM";
const description =
	"Calculate your error budget, burn rate, and exhaustion forecast from SLO targets. Visualize budget consumption and plan reliability trade-offs.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/error-budget-calculator" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title,
		description,
		url: "/tools/error-budget-calculator",
	},
};

const faqs = [
	{
		question: "What is an error budget?",
		answer:
			"An error budget is the maximum amount of unreliability your service can tolerate before violating its SLO. It is calculated as (100% - SLO target). For example, a 99.9% SLO gives you a 0.1% error budget. If you handle 1,000,000 requests in a period, up to 1,000 can fail without breaching the objective.",
	},
	{
		question: "What is an SLO?",
		answer:
			"A Service Level Objective (SLO) is an internal reliability target that defines the acceptable level of service quality. Unlike an SLA, which is a contractual commitment with customers, an SLO is used by engineering teams to balance reliability work against feature development.",
	},
	{
		question: "How do you calculate burn rate?",
		answer:
			"Burn rate measures how quickly you are consuming your error budget relative to the period length. A burn rate of 1.0 means you will exactly exhaust the budget by the end of the period. A burn rate of 2.0 means you are consuming budget twice as fast and will exhaust it halfway through the period.",
	},
	{
		question: "What happens when the error budget is exhausted?",
		answer:
			"When the error budget reaches zero, teams typically freeze feature releases and focus exclusively on reliability improvements. This policy ensures that unreliable services get the engineering attention they need before new changes introduce additional risk.",
	},
];

export default function ErrorBudgetCalculatorPage() {
	const webAppLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "Error Budget Calculator",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/error-budget-calculator`,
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
				icon={FileText}
				title="Error Budget Calculator"
			>
				<ErrorBudgetCalculator />
			</ToolPageLayout>
		</>
	);
}
