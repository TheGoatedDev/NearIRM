import "@/styles/globals.css";

import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import { HydrationMarker } from "@/components/hydration-marker";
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
	icons: [{ rel: "icon", url: "/icon.svg", type: "image/svg+xml" }],
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
	},
	twitter: {
		card: "summary_large_image",
	},
};

const jetbrainsMono = JetBrains_Mono({
	subsets: ["latin"],
	variable: "--font-jetbrains-mono",
});

const plusJakartaSans = Plus_Jakarta_Sans({
	subsets: ["latin"],
	variable: "--font-jakarta",
	weight: ["400", "500", "600", "700", "800"],
});

export default function RootLayout({
	children,
}: Readonly<{ children: React.ReactNode }>) {
	return (
		<html
			className={`${jetbrainsMono.variable} ${plusJakartaSans.variable} dark`}
			lang="en"
		>
			<head>
				<Script id="gtm" strategy="afterInteractive">
					{`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-5PRZGQMT');`}
				</Script>
			</head>
			<body>
				<noscript>
					<iframe
						src="https://www.googletagmanager.com/ns.html?id=GTM-5PRZGQMT"
						height="0"
						width="0"
						style={{ display: "none", visibility: "hidden" }}
						title="Google Tag Manager"
					/>
				</noscript>
				<SerwistProvider swUrl="/serwist/sw.js">
					<TRPCReactProvider>
						<TooltipProvider>
							{children}
							<Toaster position="bottom-right" richColors />
						</TooltipProvider>
					</TRPCReactProvider>
				</SerwistProvider>
				<HydrationMarker />
			</body>
		</html>
	);
}
