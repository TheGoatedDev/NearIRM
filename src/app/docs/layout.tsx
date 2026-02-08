import { DocsLayout } from "fumadocs-ui/layouts/docs";
import { RootProvider } from "fumadocs-ui/provider/next";
import Link from "next/link";
import type { ReactNode } from "react";
import { source } from "./source";

export default function Layout({ children }: { children: ReactNode }) {
	return (
		<RootProvider
			search={{
				links: [
					["Home", "/"],
					["Documentation", "/docs"],
				],
			}}
		>
			<DocsLayout
				links={[
					{ text: "Home", url: "/", external: false },
					{ text: "Pricing", url: "/pricing", external: false },
					{ text: "Dashboard", url: "/dashboard", external: false },
				]}
				nav={{
					title: (
						<Link className="font-semibold" href="/">
							NearIRM
						</Link>
					),
				}}
				sidebar={{
					defaultOpenLevel: 1,
				}}
				tree={source.pageTree}
			>
				{children}
			</DocsLayout>
		</RootProvider>
	);
}
