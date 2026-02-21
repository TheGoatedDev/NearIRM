import type { Metadata } from "next";
import { Suspense } from "react";
import {
	LoadingCard,
	ResetPasswordForm,
} from "./_components/reset-password-form";

export const metadata: Metadata = {
	title: "Reset Password",
	description: "Set a new password for your NearIRM account.",
	robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<Suspense fallback={<LoadingCard />}>
				<ResetPasswordForm />
			</Suspense>
		</main>
	);
}
