"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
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

type AuthMode = "signin" | "signup" | "magic-link";

export function AuthForm() {
	const router = useRouter();
	const [mode, setMode] = useState<AuthMode>("signin");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [name, setName] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [magicLinkSent, setMagicLinkSent] = useState(false);

	const resetForm = () => {
		setEmail("");
		setPassword("");
		setConfirmPassword("");
		setName("");
		setError(null);
	};

	const handlePasswordSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		if (mode === "signup" && password !== confirmPassword) {
			setError("Passwords do not match");
			return;
		}

		if (password.length < 8) {
			setError("Password must be at least 8 characters");
			return;
		}

		setIsLoading(true);

		if (mode === "signup") {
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

			// Redirect to verify email page
			router.push(`/auth/verify-email?email=${encodeURIComponent(email)}`);
		} else {
			const result = await authClient.signIn.email({
				email,
				password,
			});

			setIsLoading(false);

			if (result.error) {
				if (result.error.message?.includes("verify")) {
					router.push(`/auth/verify-email?email=${encodeURIComponent(email)}`);
					return;
				}
				setError(result.error.message ?? "Sign in failed");
				return;
			}

			router.push("/");
		}
	};

	const handleMagicLinkSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setIsLoading(true);

		await authClient.signIn.magicLink(
			{
				email,
				name: name || undefined,
				callbackURL: "/",
			},
			{
				onSuccess: () => {
					setIsLoading(false);
					setMagicLinkSent(true);
				},
				onError: (ctx) => {
					setIsLoading(false);
					setError(ctx.error.message);
				},
			},
		);
	};

	// Magic link sent success screen
	if (magicLinkSent) {
		return (
			<Card className="w-full max-w-md">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">Check your email</CardTitle>
					<CardDescription>We've sent a magic link to {email}</CardDescription>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="rounded-md bg-primary/10 p-4 text-center text-sm">
						<p className="font-medium">
							Click the link in your email to sign in
						</p>
						<p className="mt-2 text-muted-foreground">
							The link will expire in 10 minutes
						</p>
					</div>
					<Button
						className="w-full"
						onClick={() => {
							setMagicLinkSent(false);
							resetForm();
						}}
						variant="outline"
					>
						Send another link
					</Button>
				</CardContent>
			</Card>
		);
	}

	// Magic link form
	if (mode === "magic-link") {
		return (
			<Card className="w-full max-w-md">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">Sign in with magic link</CardTitle>
					<CardDescription>
						We'll send a link to your email to sign in
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form className="space-y-4" onSubmit={handleMagicLinkSubmit}>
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
						<div className="space-y-2">
							<Label htmlFor="name">Name (optional)</Label>
							<Input
								disabled={isLoading}
								id="name"
								onChange={(e) => setName(e.target.value)}
								placeholder="John Doe"
								type="text"
								value={name}
							/>
							<p className="text-muted-foreground text-xs">
								Only needed if you're signing up for the first time
							</p>
						</div>
						<Button className="w-full" disabled={isLoading} type="submit">
							{isLoading ? "Sending..." : "Send magic link"}
						</Button>
						<Button
							className="w-full"
							onClick={() => {
								setMode("signin");
								setError(null);
							}}
							type="button"
							variant="ghost"
						>
							Use password instead
						</Button>
					</form>
				</CardContent>
			</Card>
		);
	}

	// Password form (signin/signup)
	return (
		<Card className="w-full max-w-md">
			<CardHeader className="text-center">
				<CardTitle className="text-2xl">
					{mode === "signup" ? "Create an account" : "Sign in"}
				</CardTitle>
				<CardDescription>
					{mode === "signup"
						? "Enter your details to create your account"
						: "Enter your credentials to access your account"}
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handlePasswordSubmit}>
					{error && (
						<div className="rounded-md bg-destructive/10 p-3 text-destructive text-sm">
							{error}
						</div>
					)}

					{mode === "signup" && (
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

					<div className="space-y-2">
						<div className="flex items-center justify-between">
							<Label htmlFor="password">Password</Label>
							{mode === "signin" && (
								<Link
									className="text-primary text-sm hover:underline"
									href="/auth/forgot-password"
								>
									Forgot password?
								</Link>
							)}
						</div>
						<Input
							disabled={isLoading}
							id="password"
							onChange={(e) => setPassword(e.target.value)}
							placeholder="••••••••"
							required
							type="password"
							value={password}
						/>
						{mode === "signup" && (
							<p className="text-muted-foreground text-xs">
								Minimum 8 characters
							</p>
						)}
					</div>

					{mode === "signup" && (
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
					)}

					<Button className="w-full" disabled={isLoading} type="submit">
						{isLoading
							? mode === "signup"
								? "Creating account..."
								: "Signing in..."
							: mode === "signup"
								? "Create account"
								: "Sign in"}
					</Button>

					<div className="relative">
						<div className="absolute inset-0 flex items-center">
							<span className="w-full border-t" />
						</div>
						<div className="relative flex justify-center text-xs uppercase">
							<span className="bg-background px-2 text-muted-foreground">
								Or
							</span>
						</div>
					</div>

					<Button
						className="w-full"
						onClick={() => {
							setMode("magic-link");
							setError(null);
						}}
						type="button"
						variant="outline"
					>
						Use magic link instead
					</Button>

					<p className="text-center text-muted-foreground text-sm">
						{mode === "signup" ? (
							<>
								Already have an account?{" "}
								<button
									className="text-primary hover:underline"
									onClick={() => {
										setMode("signin");
										setError(null);
									}}
									type="button"
								>
									Sign in
								</button>
							</>
						) : (
							<>
								Don't have an account?{" "}
								<button
									className="text-primary hover:underline"
									onClick={() => {
										setMode("signup");
										setError(null);
									}}
									type="button"
								>
									Sign up
								</button>
							</>
						)}
					</p>
				</form>
			</CardContent>
		</Card>
	);
}
