import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { logger } from "@/lib/logger";
import { getSession } from "@/server/better-auth/server";
import { LoginForm } from "./_components/login-form";

export const metadata: Metadata = {
	title: "Login",
	description:
		"Sign in to your NearIRM account to manage alerts and incident response.",
	alternates: {
		canonical: "/login",
	},
	openGraph: {
		title: "Login | NearIRM",
		description: "Sign in to your NearIRM account",
		url: "/login",
		images: [
			{
				url: "/api/og?title=Login%20to%20NearIRM",
				width: 1200,
				height: 630,
				alt: "Login to NearIRM",
			},
		],
	},
	robots: {
		index: false, // Login pages shouldn't be indexed
		follow: true,
	},
};

interface LoginPageProps {
	searchParams: Promise<{ redirect?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
	logger.info("[LoginPage] Checking session...");
	const session = await getSession();
	const params = await searchParams;
	logger.info("[LoginPage] Session:", session ? "found" : "null");
	logger.info("[LoginPage] Redirect param:", params.redirect);

	if (session) {
		// Already authenticated - honor return URL or default to dashboard
		const returnUrl = params.redirect || "/dashboard";
		logger.info("[LoginPage] Session found, redirecting to:", returnUrl);

		// Security: validate return URL is internal
		const isInternalUrl =
			returnUrl.startsWith("/") && !returnUrl.startsWith("//");
		redirect(isInternalUrl ? returnUrl : "/dashboard");
	}
	logger.info("[LoginPage] No session, showing login form");

	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<Suspense fallback={<Skeleton className="h-96 w-full max-w-md" />}>
				<LoginForm />
			</Suspense>
		</main>
	);
}
