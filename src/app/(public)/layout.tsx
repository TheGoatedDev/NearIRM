import type { Metadata } from "next";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";

export const metadata: Metadata = {
	title: {
		default: "NearIRM - Simple, reliable alert routing",
		template: "%s | NearIRM",
	},
	description: "Simple, reliable alert routing for incident response teams",
};

export default function PublicLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<>
			<MarketingHeader />
			<main className="min-h-screen pt-16">{children}</main>
			<MarketingFooter />
		</>
	);
}
