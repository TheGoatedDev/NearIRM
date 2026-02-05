import type { Metadata } from "next";
import { redirect } from "next/navigation";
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
	console.log("[LoginPage] Checking session...");
	const session = await getSession();
	const params = await searchParams;
	console.log("[LoginPage] Session:", session ? "found" : "null");
	console.log("[LoginPage] Redirect param:", params.redirect);

	if (session) {
		// Already authenticated - honor return URL or default to dashboard
		const returnUrl = params.redirect || "/dashboard";
		console.log("[LoginPage] Session found, redirecting to:", returnUrl);

		// Security: validate return URL is internal
		const isInternalUrl =
			returnUrl.startsWith("/") && !returnUrl.startsWith("//");
		redirect(isInternalUrl ? returnUrl : "/dashboard");
	}
	console.log("[LoginPage] No session, showing login form");

	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<LoginForm />
		</main>
	);
}
