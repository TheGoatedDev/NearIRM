import type { Metadata } from "next";
import { Suspense } from "react";
import {
	LoadingCard,
	VerifyEmailContent,
} from "./_components/verify-email-content";

export const metadata: Metadata = {
	title: "Verify Email",
	description:
		"Verify your email address to complete your NearIRM account setup.",
	robots: { index: false, follow: false },
};

export default function VerifyEmailPage() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<Suspense fallback={<LoadingCard />}>
				<VerifyEmailContent />
			</Suspense>
		</main>
	);
}
