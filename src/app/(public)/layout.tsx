import type { Metadata } from "next";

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
	return children;
}
