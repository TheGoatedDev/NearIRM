import type { Metadata } from "next";
import { MarketingFooter } from "@/components/marketing/footer";
import { MarketingHeader } from "@/components/marketing/header";
import { LenisProvider } from "@/components/marketing/lenis-provider";

export const metadata: Metadata = {
	title: {
		default: "NearIRM - Simple On-Call & Alert Routing Platform",
		template: "%s | NearIRM",
	},
	description:
		"NearIRM is the simpler PagerDuty alternative. Alert routing for incident response teams. Unlimited users, $29/mo flat. No per-user pricing.",
};

export default function PublicLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return (
		<LenisProvider>
			<div className="font-sans" data-marketing="">
				<MarketingHeader />
				<main className="min-h-screen pt-20">{children}</main>
				<MarketingFooter />
			</div>
		</LenisProvider>
	);
}
