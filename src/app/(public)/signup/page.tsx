import { redirect } from "next/navigation";
import { getSession } from "@/server/better-auth/server";
import { SignupForm } from "./_components/signup-form";

export default async function SignupPage() {
	const session = await getSession();

	if (session) {
		// Already authenticated - redirect to dashboard
		redirect("/dashboard");
	}

	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<SignupForm />
		</main>
	);
}
