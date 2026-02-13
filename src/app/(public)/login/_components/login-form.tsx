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

type AuthMode = "signin" | "magic-link";

export function LoginForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [mode, setMode] = useState<AuthMode>("signin");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [name, setName] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [magicLinkSent, setMagicLinkSent] = useState(false);

	const resetForm = () => {
		setEmail("");
		setPassword("");
		setName("");
		setError(null);
	};

	const handlePasswordSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);

		if (password.length < 8) {
			setError("Password must be at least 8 characters");
			return;
		}

		setIsLoading(true);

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

		// Honor return URL or default to dashboard
		const redirectUrl = searchParams.get("redirect") || "/dashboard";

		// Security: validate return URL is internal
		const isInternalUrl =
			redirectUrl.startsWith("/") && !redirectUrl.startsWith("//");
		router.push(isInternalUrl ? redirectUrl : "/dashboard");
	};

	const handleMagicLinkSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setIsLoading(true);

		const redirectUrl = searchParams.get("redirect") || "/dashboard";
		const isInternalUrl =
			redirectUrl.startsWith("/") && !redirectUrl.startsWith("//");
		const callbackURL = isInternalUrl ? redirectUrl : "/dashboard";

		await authClient.signIn.magicLink(
			{
				email,
				name: name || undefined,
				callbackURL,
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

	// Password signin form
	return (
		<Card className="w-full max-w-md">
			<CardHeader className="text-center">
				<CardTitle className="text-2xl">Sign in</CardTitle>
				<CardDescription>
					Enter your credentials to access your account
				</CardDescription>
			</CardHeader>
			<CardContent>
				<form className="space-y-4" onSubmit={handlePasswordSubmit}>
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
						<div className="flex items-center justify-between">
							<Label htmlFor="password">Password</Label>
							<Link
								className="text-primary text-sm hover:underline"
								href="/auth/forgot-password"
							>
								Forgot password?
							</Link>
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
					</div>

					<Button className="w-full" disabled={isLoading} type="submit">
						{isLoading ? "Signing in..." : "Sign in"}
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
						Don't have an account?{" "}
						<Link
							className="text-primary hover:underline"
							href={
								searchParams.get("redirect")
									? `/signup?redirect=${encodeURIComponent(searchParams.get("redirect")!)}`
									: "/signup"
							}
						>
							Sign up
						</Link>
					</p>
				</form>
			</CardContent>
		</Card>
	);
}
