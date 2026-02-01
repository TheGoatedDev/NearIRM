import type { Metadata } from "next";
import type { Organization, SoftwareApplication, WithContext } from "schema-dts";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { JsonLd } from "@/lib/json-ld";

export const metadata: Metadata = {
	title: "Simple, reliable alert routing",
	description:
		"NearIRM is the simpler PagerDuty alternative. Alert routing that reaches the right person, reliably, every time.",
	alternates: {
		canonical: "/",
	},
	openGraph: {
		title: "NearIRM - Simple, reliable alert routing",
		description: "The simpler PagerDuty alternative for incident response teams",
		url: "/",
		images: [
			{
				url: "/api/og?title=Simple%2C%20reliable%20alert%20routing&description=The%20simpler%20PagerDuty%20alternative",
				width: 1200,
				height: 630,
				alt: "NearIRM - Simple, reliable alert routing",
			},
		],
	},
};

const organizationLd: WithContext<Organization> = {
	"@context": "https://schema.org",
	"@type": "Organization",
	name: "NearIRM",
	url: "https://nearirm.com",
	logo: "https://nearirm.com/logo.png",
};

const softwareAppLd: WithContext<SoftwareApplication> = {
	"@context": "https://schema.org",
	"@type": "SoftwareApplication",
	name: "NearIRM",
	applicationCategory: "BusinessApplication",
	description: "Simple, reliable alert routing for incident response teams",
	operatingSystem: "Web",
	offers: {
		"@type": "Offer",
		price: "29.00",
		priceCurrency: "USD",
	},
};

export default function HomePage() {
	return (
		<>
			<JsonLd data={organizationLd} />
			<JsonLd data={softwareAppLd} />
			<main className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
				<div className="text-center space-y-6">
					<h1 className="font-bold text-5xl tracking-tight">NearIRM</h1>
					<p className="text-muted-foreground text-xl max-w-2xl">
						Simple, reliable alert routing for incident response teams
					</p>
					<div className="flex gap-4 justify-center pt-4">
						<Button asChild size="lg">
							<Link href="/signup">Get Started</Link>
						</Button>
						<Button asChild size="lg" variant="outline">
							<Link href="/dashboard">Dashboard</Link>
						</Button>
					</div>
				</div>
			</main>
		</>
	);
}
