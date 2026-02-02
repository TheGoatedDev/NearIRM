import "@/styles/globals.css";

import type { Metadata } from "next";
import { Poppins } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { env } from "@/env";
import { TRPCReactProvider } from "@/trpc/react";
import { SerwistProvider } from "./serwist";

export const metadata: Metadata = {
	// Fallback to localhost during build when SKIP_ENV_VALIDATION=1
	metadataBase: new URL(env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
	title: {
		default: "NearIRM",
		template: "%s | NearIRM",
	},
	description: "Simple, reliable alert routing for incident response teams",
	icons: [{ rel: "icon", url: "/favicon.ico" }],
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
	},
	twitter: {
		card: "summary_large_image",
	},
};

const poppins = Poppins({
	subsets: ["latin"],
	weight: ["400", "500", "600", "700"],
	variable: "--font-poppins",
});

export default function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<html className={`${poppins.variable} dark`} lang="en">
			<body>
				<SerwistProvider swUrl="/serwist/sw.js">
					<TRPCReactProvider>
						<TooltipProvider>
							{children}
							<Toaster position="bottom-right" richColors />
						</TooltipProvider>
					</TRPCReactProvider>
				</SerwistProvider>
			</body>
		</html>
	);
}
