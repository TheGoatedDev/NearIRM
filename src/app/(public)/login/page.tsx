import { redirect } from "next/navigation";
import { getSession } from "@/server/better-auth/server";
import { LoginForm } from "./_components/login-form";

interface LoginPageProps {
	searchParams: Promise<{ redirect?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
	const session = await getSession();
	const params = await searchParams;

	if (session) {
		// Already authenticated - honor return URL or default to dashboard
		const returnUrl = params.redirect || "/dashboard";

		// Security: validate return URL is internal
		const isInternalUrl = returnUrl.startsWith("/") && !returnUrl.startsWith("//");
		redirect(isInternalUrl ? returnUrl : "/dashboard");
	}

	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<LoginForm />
		</main>
	);
}
