"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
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

function ResetPasswordForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const token = searchParams.get("token");

	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		if (!token) {
			setError("Invalid or missing reset token");
			return;
		}

		if (password !== confirmPassword) {
			setError("Passwords do not match");
			return;
		}

		if (password.length < 8) {
			setError("Password must be at least 8 characters");
			return;
		}

		setIsLoading(true);

		const result = await authClient.resetPassword({
			newPassword: password,
			token,
		});

		setIsLoading(false);

		if (result.error) {
			setError(result.error.message ?? "Failed to reset password");
			return;
		}

		setSuccess(true);
	};

	if (!token) {
		return (
			<Card className="w-full max-w-md">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">Invalid link</CardTitle>
					<CardDescription>
						This password reset link is invalid or has expired.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<Button asChild className="w-full">
						<Link href="/auth/forgot-password">Request a new link</Link>
					</Button>
					<p className="text-center text-muted-foreground text-sm">
						<Link className="text-primary hover:underline" href="/login">
							Back to sign in
						</Link>
					</p>
				</CardContent>
			</Card>
		);
	}

	if (success) {
		return (
			<Card className="w-full max-w-md">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">Password reset!</CardTitle>
					<CardDescription>
						Your password has been successfully changed.
					</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="rounded-md bg-green-100 p-4 text-center text-green-800 text-sm dark:bg-green-900/20 dark:text-green-400">
						<p className="font-medium">
							You can now sign in with your new password
						</p>
					</div>
					<Button className="w-full" onClick={() => router.push("/login")}>
						Sign in
					</Button>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card className="w-full max-w-md">
			<CardHeader className="text-center">
				<CardTitle className="text-2xl">Reset your password</CardTitle>
				<CardDescription>Enter your new password below</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handleSubmit}>
					{error && (
						<div className="rounded-md bg-destructive/10 p-3 text-destructive text-sm">
							{error}
						</div>
					)}

					<div className="space-y-2">
						<Label htmlFor="password">New Password</Label>
						<Input
							disabled={isLoading}
							id="password"
							onChange={(e) => setPassword(e.target.value)}
							placeholder="••••••••"
							required
							type="password"
							value={password}
						/>
						<p className="text-muted-foreground text-xs">
							Minimum 8 characters
						</p>
					</div>

					<div className="space-y-2">
						<Label htmlFor="confirmPassword">Confirm New Password</Label>
						<Input
							disabled={isLoading}
							id="confirmPassword"
							onChange={(e) => setConfirmPassword(e.target.value)}
							placeholder="••••••••"
							required
							type="password"
							value={confirmPassword}
						/>
					</div>

					<Button className="w-full" disabled={isLoading} type="submit">
						{isLoading ? "Resetting..." : "Reset password"}
					</Button>

					<p className="text-center text-muted-foreground text-sm">
						<Link className="text-primary hover:underline" href="/login">
							Back to sign in
						</Link>
					</p>
				</form>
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

export default function ResetPasswordPage() {
	return (
		<main className="flex min-h-screen items-center justify-center bg-background">
			<Suspense fallback={<LoadingCard />}>
				<ResetPasswordForm />
			</Suspense>
		</main>
	);
}
