import { redirect } from "next/navigation";
import { getSession } from "@/server/better-auth/server";
import { AuthForm } from "./_components/auth-form";

export default async function AuthPage() {
	const session = await getSession();

	if (session) {
		redirect("/");
	}

	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<AuthForm />
		</main>
	);
}
