import type { Metadata } from "next";
import { ForgotPasswordForm } from "./_components/forgot-password-form";

export const metadata: Metadata = {
	title: "Forgot Password",
	description: "Request a password reset link for your NearIRM account.",
	robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<ForgotPasswordForm />
		</main>
	);
}
