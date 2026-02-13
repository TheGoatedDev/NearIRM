"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/server/better-auth/client";

function VerifyEmailContent() {
	const searchParams = useSearchParams();
	const email = searchParams.get("email") ?? "";
	const redirect = searchParams.get("redirect");
	const [isLoading, setIsLoading] = useState(false);
	const [resent, setResent] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handleResend = async () => {
		if (!email) {
			setError("No email address provided");
			return;
		}

		setIsLoading(true);
		setError(null);

		// Use redirect param as callbackURL if present and internal
		let callbackURL = "/dashboard";
		if (redirect) {
			const isInternalUrl =
				redirect.startsWith("/") && !redirect.startsWith("//");
			if (isInternalUrl) {
				callbackURL = redirect;
			}
		}

		const result = await authClient.sendVerificationEmail({
			email,
			callbackURL,
		});

		setIsLoading(false);

		if (result.error) {
			setError(result.error.message ?? "Failed to resend verification email");
			return;
		}

		setResent(true);
	};

	return (
		<Card className="w-full max-w-md">
			<CardHeader className="text-center">
				<CardTitle className="text-2xl">Verify your email</CardTitle>
				<CardDescription>
					{email
						? `We've sent a verification link to ${email}`
						: "Check your email for a verification link"}
				</CardDescription>
			</CardHeader>
			<CardContent className="space-y-4">
				<div className="rounded-md bg-primary/10 p-4 text-center text-sm">
					<p className="font-medium">Check your inbox</p>
					<p className="mt-2 text-muted-foreground">
						Click the link in your email to verify your account and complete
						signup.
					</p>
				</div>

				{error && (
					<div className="rounded-md bg-destructive/10 p-3 text-destructive text-sm">
						{error}
					</div>
				)}

				{resent && (
					<div className="rounded-md bg-green-100 p-3 text-green-800 text-sm dark:bg-green-900/20 dark:text-green-400">
						Verification email sent! Check your inbox.
					</div>
				)}

				<Button
					className="w-full"
					disabled={isLoading || !email}
					onClick={handleResend}
					variant="outline"
				>
					{isLoading ? "Sending..." : "Resend verification email"}
				</Button>

				<p className="text-center text-muted-foreground text-sm">
					Already verified?{" "}
					<Link
						className="text-primary hover:underline"
						href={
							redirect
								? `/login?redirect=${encodeURIComponent(redirect)}`
								: "/login"
						}
					>
						Sign in
					</Link>
				</p>
			</CardContent>
		</Card>
	);
}

function LoadingCard() {
	return (
		<Card className="w-full max-w-md">
			<CardHeader className="text-center">
				<CardTitle className="text-2xl">Loading...</CardTitle>
			</CardHeader>
		</Card>
	);
}

export default function VerifyEmailPage() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<Suspense fallback={<LoadingCard />}>
				<VerifyEmailContent />
			</Suspense>
		</main>
	);
}
