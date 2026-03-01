import { Calendar } from "lucide-react";
import type { Metadata } from "next";
import type { WebApplication, WithContext } from "schema-dts";
import { ToolPageLayout } from "@/app/(public)/tools/_components/tool-page-layout";
import { env } from "@/env";
import { JsonLd } from "@/lib/json-ld";
import { ScheduleGenerator } from "./_components/schedule-generator";

const title = "On-Call Schedule Generator — Free Tool | NearIRM";
const description =
	"Build fair on-call rotations for your team. Configure daily, weekly, or biweekly schedules with holiday exclusions and export as Markdown or iCal.";

export const metadata: Metadata = {
	title,
	description,
	alternates: { canonical: "/tools/on-call-schedule-generator" },
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title,
		description,
		url: "/tools/on-call-schedule-generator",
	},
};

const faqs = [
	{
		question: "What is an on-call rotation?",
		answer:
			"An on-call rotation is a recurring schedule that assigns team members to be the primary responder for incidents during a specific time window. Rotations ensure 24/7 coverage while distributing the workload fairly across the team, preventing burnout and keeping response times low.",
	},
	{
		question: "How do you create a fair on-call schedule?",
		answer:
			"A fair on-call schedule distributes shifts equally among all team members, accounts for holidays and time off, and avoids back-to-back shifts for the same person. Using a round-robin rotation with holiday exclusions is the most common approach. Teams should also consider compensatory time off or extra pay for weekend and holiday shifts.",
	},
	{
		question: "What rotation types are common?",
		answer:
			"The three most common rotation types are daily (each person covers one day), weekly (each person covers a full week), and biweekly (each person covers two weeks). Weekly rotations are the most popular because they provide continuity without being too long. Daily rotations work well for larger teams, while biweekly rotations suit smaller teams.",
	},
	{
		question: "How do you handle holidays in on-call schedules?",
		answer:
			"Holidays can be handled by either skipping them entirely (the rotation pauses and resumes after the holiday) or by assigning them separately with volunteer-first policies. Many teams maintain a holiday exclusion list so the generator can skip those dates and extend the rotation accordingly, ensuring no one is unfairly assigned to a holiday shift.",
	},
];

export default function OnCallScheduleGeneratorPage() {
	const webAppLd: WithContext<WebApplication> = {
		"@context": "https://schema.org",
		"@type": "WebApplication",
		name: "On-Call Schedule Generator",
		description,
		url: `${env.NEXT_PUBLIC_APP_URL}/tools/on-call-schedule-generator`,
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
				description="Configure rotation type, team members, and holiday exclusions to generate a fair on-call schedule."
				faqs={faqs}
				icon={Calendar}
				title="On-Call Schedule Generator"
			>
				<ScheduleGenerator />
			</ToolPageLayout>
		</>
	);
}
