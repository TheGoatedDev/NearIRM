import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/server/better-auth/server";
import { SignupForm } from "./_components/signup-form";

export const metadata: Metadata = {
	title: "Sign Up",
	description:
		"Create your NearIRM account and start routing alerts in minutes. Simple, reliable on-call management for incident response teams.",
	alternates: {
		canonical: "/signup",
	},
	openGraph: {
		type: "website",
		locale: "en_US",
		siteName: "NearIRM",
		title: "Sign Up for NearIRM",
		description: "Create your account and start routing alerts in minutes",
		url: "/signup",
		images: [
			{
				url: "/api/og?title=Get%20Started%20with%20NearIRM&description=Simple%2C%20reliable%20alert%20routing",
				width: 1200,
				height: 630,
				alt: "Sign up for NearIRM",
			},
		],
	},
};

export default async function SignupPage({
	searchParams,
}: {
	searchParams: Promise<{ redirect?: string }>;
}) {
	const session = await getSession();
	const params = await searchParams;

	if (session) {
		// Already authenticated - redirect to intended destination or dashboard
		const redirectUrl = params.redirect || "/dashboard";
		// Security: validate redirect URL is internal
		const isInternalUrl =
			redirectUrl.startsWith("/") && !redirectUrl.startsWith("//");
		redirect(isInternalUrl ? redirectUrl : "/dashboard");
	}

	return (
		<main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background">
			<div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,oklch(0.65_0.22_285_/_0.08)_0%,transparent_60%)]" />
			<div className="flex w-full max-w-md flex-col px-4">
				<div className="mb-8 text-center">
					<Link
						className="font-bold font-mono text-2xl transition-colors duration-200 hover:text-purple-400"
						href="/"
					>
						NearIRM
					</Link>
					<h1 className="mt-4 font-semibold text-xl">Create your account</h1>
				</div>
				<Suspense fallback={<Skeleton className="h-96 w-full max-w-md" />}>
					<SignupForm />
				</Suspense>
			</div>
		</main>
	);
}
