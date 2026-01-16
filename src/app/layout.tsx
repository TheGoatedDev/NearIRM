import "@/styles/globals.css";

import type { Metadata } from "next";
import { Poppins } from "next/font/google";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TRPCReactProvider } from "@/trpc/react";
import { SerwistProvider } from "./serwist";

export const metadata: Metadata = {
	title: "IRM Alerts",
	description: "Multi-tenant incident response management",
	icons: [{ rel: "icon", url: "/favicon.ico" }],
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
