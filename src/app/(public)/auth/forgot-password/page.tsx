"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/server/better-auth/client";

export default function ForgotPasswordPage() {
	const [email, setEmail] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setIsLoading(true);

		const result = await authClient.requestPasswordReset({
			email,
			redirectTo: "/auth/reset-password",
		});

		setIsLoading(false);

		if (result.error) {
			setError(result.error.message ?? "Failed to send reset email");
			return;
		}

		setSent(true);
	};

	if (sent) {
		return (
			<main className="flex min-h-screen items-center justify-center bg-background">
				<Card className="w-full max-w-md">
					<CardHeader className="text-center">
						<CardTitle className="text-2xl">Check your email</CardTitle>
						<CardDescription>
							We've sent password reset instructions to {email}
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="rounded-md bg-primary/10 p-4 text-center text-sm">
							<p className="font-medium">
								Click the link in your email to reset your password
							</p>
							<p className="mt-2 text-muted-foreground">
								The link will expire in 1 hour
							</p>
						</div>
						<Button
							className="w-full"
							onClick={() => {
								setSent(false);
								setEmail("");
							}}
							variant="outline"
						>
							Send another link
						</Button>
						<p className="text-center text-muted-foreground text-sm">
							<Link className="text-primary hover:underline" href="/login">
								Back to sign in
							</Link>
						</p>
					</CardContent>
				</Card>
			</main>
		);
	}

	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<Card className="w-full max-w-md">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">Forgot password?</CardTitle>
					<CardDescription>
						Enter your email and we'll send you a reset link
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form className="space-y-4" onSubmit={handleSubmit}>
						{error && (
							<div className="rounded-md bg-destructive/10 p-3 text-destructive text-sm">
								{error}
							</div>
						)}

						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<Input
								disabled={isLoading}
								id="email"
								onChange={(e) => setEmail(e.target.value)}
								placeholder="name@example.com"
								required
								type="email"
								value={email}
							/>
						</div>

						<Button className="w-full" disabled={isLoading} type="submit">
							{isLoading ? "Sending..." : "Send reset link"}
						</Button>

						<p className="text-center text-muted-foreground text-sm">
							Remember your password?{" "}
							<Link className="text-primary hover:underline" href="/login">
								Sign in
							</Link>
						</p>
					</form>
				</CardContent>
			</Card>
		</main>
	);
}
