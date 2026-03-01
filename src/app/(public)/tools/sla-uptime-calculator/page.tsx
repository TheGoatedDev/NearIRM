import { Calculator } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { SlaCalculator } from "./_components/sla-calculator";

const title = "SLA & Uptime Calculator — Free Online Tool | NearIRM";
const description =
	"Calculate allowed downtime for any SLA percentage. Convert uptime targets like 99.99% into daily, weekly, monthly, and yearly downtime budgets.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/sla-uptime-calculator" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title,
		description,
		url: "/tools/sla-uptime-calculator",
	},
};

const faqs = [
	{
		question: "What is an SLA?",
		answer:
			"A Service Level Agreement (SLA) is a commitment between a service provider and a customer that defines the expected level of service, including uptime guarantees, response times, and remedies if those targets are not met.",
	},
	{
		question: "What does 99.99% uptime mean?",
		answer:
			'99.99% uptime (often called "four nines") means your service can be down for no more than 52 minutes and 36 seconds per year, or about 4 minutes and 23 seconds per month. Each additional nine dramatically reduces the allowed downtime.',
	},
	{
		question: "How do you calculate allowed downtime from an SLA?",
		answer:
			"Multiply the downtime percentage (100% minus the SLA target) by the total seconds in the time period. For example, 99.9% uptime over a 30-day month: (0.1 / 100) * 2,592,000 = 2,592 seconds, which is about 43 minutes.",
	},
	{
		question: "What is an error budget?",
		answer:
			"An error budget is the maximum amount of unreliability your service can have before violating its SLA. If your SLO is 99.9%, your error budget is 0.1%. For 1,000,000 requests, that means up to 1,000 can fail. Teams use error budgets to balance reliability with feature velocity.",
	},
];

export default function SlaUptimeCalculatorPage() {
	const webAppLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "SLA & Uptime Calculator",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/sla-uptime-calculator`,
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
				icon={Calculator}
				title="SLA & Uptime Calculator"
			>
				<SlaCalculator />
			</ToolPageLayout>
		</>
	);
}
