"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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

export function SignupForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [name, setName] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		if (password !== confirmPassword) {
			setError("Passwords do not match");
			return;
		}

		if (password.length < 8) {
			setError("Password must be at least 8 characters");
			return;
		}

		setIsLoading(true);

		const result = await authClient.signUp.email({
			email,
			password,
			name: name.trim() || email.split("@")[0] || "User",
		});

		setIsLoading(false);

		if (result.error) {
			setError(result.error.message ?? "Signup failed");
			return;
		}

		// Redirect to verify email page, preserving redirect param if present
		const redirectParam = searchParams.get("redirect");
		const verifyUrl = redirectParam
			? `/auth/verify-email?email=${encodeURIComponent(email)}&redirect=${encodeURIComponent(redirectParam)}`
			: `/auth/verify-email?email=${encodeURIComponent(email)}`;
		router.push(verifyUrl);
	};

	return (
		<Card className="w-full max-w-md">
			<CardHeader className="text-center">
				<CardTitle className="text-2xl">Create an account</CardTitle>
				<CardDescription>
					Enter your details to create your account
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
						<Label htmlFor="name">Name</Label>
						<Input
							disabled={isLoading}
							id="name"
							onChange={(e) => setName(e.target.value)}
							placeholder="John Doe"
							required
							type="text"
							value={name}
						/>
					</div>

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

					<div className="space-y-2">
						<Label htmlFor="password">Password</Label>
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
						<Label htmlFor="confirmPassword">Confirm Password</Label>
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
						{isLoading ? "Creating account..." : "Create account"}
					</Button>

					<p className="text-center text-muted-foreground text-sm">
						Already have an account?{" "}
						<Link
							className="text-primary hover:underline"
							href={
								searchParams.get("redirect")
									? `/login?redirect=${encodeURIComponent(searchParams.get("redirect")!)}`
									: "/login"
							}
						>
							Sign in
						</Link>
					</p>
				</form>
			</CardContent>
		</Card>
	);
}
