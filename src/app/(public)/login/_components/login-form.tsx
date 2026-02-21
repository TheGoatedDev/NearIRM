"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useReducer } from "react";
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

interface FormState {
	mode: AuthMode;
	email: string;
	password: string;
	name: string;
	isLoading: boolean;
	error: string | null;
	magicLinkSent: boolean;
}

type FormAction =
	| { type: "SET_MODE"; value: AuthMode }
	| { type: "SET_EMAIL"; value: string }
	| { type: "SET_PASSWORD"; value: string }
	| { type: "SET_NAME"; value: string }
	| { type: "SET_LOADING"; value: boolean }
	| { type: "SET_ERROR"; value: string | null }
	| { type: "SET_MAGIC_LINK_SENT"; value: boolean }
	| { type: "RESET_FORM" };

const initialFormState: FormState = {
	mode: "signin",
	email: "",
	password: "",
	name: "",
	isLoading: false,
	error: null,
	magicLinkSent: false,
};

function formReducer(state: FormState, action: FormAction): FormState {
	switch (action.type) {
		case "SET_MODE":
			return { ...state, mode: action.value };
		case "SET_EMAIL":
			return { ...state, email: action.value };
		case "SET_PASSWORD":
			return { ...state, password: action.value };
		case "SET_NAME":
			return { ...state, name: action.value };
		case "SET_LOADING":
			return { ...state, isLoading: action.value };
		case "SET_ERROR":
			return { ...state, error: action.value };
		case "SET_MAGIC_LINK_SENT":
			return { ...state, magicLinkSent: action.value };
		case "RESET_FORM":
			return { ...state, email: "", password: "", name: "", error: null };
	}
}

export function LoginForm() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [form, dispatch] = useReducer(formReducer, initialFormState);

	const handlePasswordSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		dispatch({ type: "SET_ERROR", value: null });

		if (form.password.length < 8) {
			dispatch({
				type: "SET_ERROR",
				value: "Password must be at least 8 characters",
			});
			return;
		}

		dispatch({ type: "SET_LOADING", value: true });

		const result = await authClient.signIn.email({
			email: form.email,
			password: form.password,
		});

		dispatch({ type: "SET_LOADING", value: false });

		if (result.error) {
			if (result.error.message?.includes("verify")) {
				router.push(
					`/auth/verify-email?email=${encodeURIComponent(form.email)}`,
				);
				return;
			}
			dispatch({
				type: "SET_ERROR",
				value: result.error.message ?? "Sign in failed",
			});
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
		dispatch({ type: "SET_ERROR", value: null });
		dispatch({ type: "SET_LOADING", value: true });

		const redirectUrl = searchParams.get("redirect") || "/dashboard";
		const isInternalUrl =
			redirectUrl.startsWith("/") && !redirectUrl.startsWith("//");
		const callbackURL = isInternalUrl ? redirectUrl : "/dashboard";

		await authClient.signIn.magicLink(
			{
				email: form.email,
				name: form.name || undefined,
				callbackURL,
			},
			{
				onSuccess: () => {
					dispatch({ type: "SET_LOADING", value: false });
					dispatch({ type: "SET_MAGIC_LINK_SENT", value: true });
				},
				onError: (ctx) => {
					dispatch({ type: "SET_LOADING", value: false });
					dispatch({ type: "SET_ERROR", value: ctx.error.message });
				},
			},
		);
	};

	// Magic link sent success screen
	if (form.magicLinkSent) {
		return (
			<Card className="w-full max-w-md">
				<CardHeader className="text-center">
					<CardTitle className="text-2xl">Check your email</CardTitle>
					<CardDescription>
						We've sent a magic link to {form.email}
					</CardDescription>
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
							dispatch({ type: "SET_MAGIC_LINK_SENT", value: false });
							dispatch({ type: "RESET_FORM" });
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
	if (form.mode === "magic-link") {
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
						{form.error && (
							<div className="rounded-md bg-destructive/10 p-3 text-destructive text-sm">
								{form.error}
							</div>
						)}
						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<Input
								disabled={form.isLoading}
								id="email"
								onChange={(e) =>
									dispatch({ type: "SET_EMAIL", value: e.target.value })
								}
								placeholder="name@example.com"
								required
								type="email"
								value={form.email}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="name">Name (optional)</Label>
							<Input
								disabled={form.isLoading}
								id="name"
								onChange={(e) =>
									dispatch({ type: "SET_NAME", value: e.target.value })
								}
								placeholder="John Doe"
								type="text"
								value={form.name}
							/>
							<p className="text-muted-foreground text-xs">
								Only needed if you're signing up for the first time
							</p>
						</div>
						<Button className="w-full" disabled={form.isLoading} type="submit">
							{form.isLoading ? "Sending..." : "Send magic link"}
						</Button>
						<Button
							className="w-full"
							onClick={() => {
								dispatch({ type: "SET_MODE", value: "signin" });
								dispatch({ type: "SET_ERROR", value: null });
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
					{form.error && (
						<div className="rounded-md bg-destructive/10 p-3 text-destructive text-sm">
							{form.error}
						</div>
					)}

					<div className="space-y-2">
						<Label htmlFor="email">Email</Label>
						<Input
							disabled={form.isLoading}
							id="email"
							onChange={(e) =>
								dispatch({ type: "SET_EMAIL", value: e.target.value })
							}
							placeholder="name@example.com"
							required
							type="email"
							value={form.email}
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
							disabled={form.isLoading}
							id="password"
							onChange={(e) =>
								dispatch({ type: "SET_PASSWORD", value: e.target.value })
							}
							placeholder="••••••••"
							required
							type="password"
							value={form.password}
						/>
					</div>

					<Button className="w-full" disabled={form.isLoading} type="submit">
						{form.isLoading ? "Signing in..." : "Sign in"}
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
							dispatch({ type: "SET_MODE", value: "magic-link" });
							dispatch({ type: "SET_ERROR", value: null });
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
									? `/signup?redirect=${encodeURIComponent(searchParams.get("redirect") ?? "")}`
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
