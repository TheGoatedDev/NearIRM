"use client";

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

export function AuthForm() {
	const [email, setEmail] = useState("");
	const [name, setName] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState(false);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError(null);
		setSuccess(false);

		await authClient.signIn.magicLink(
			{
				email,
				name: name || undefined,
				callbackURL: "/",
			},
			{
				onRequest: () => setIsLoading(true),
				onSuccess: () => {
					setIsLoading(false);
					setSuccess(true);
				},
				onError: (ctx) => {
					setIsLoading(false);
					setError(ctx.error.message);
				},
			},
		);
	};

	if (success) {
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
							setSuccess(false);
							setEmail("");
							setName("");
						}}
						variant="outline"
					>
						Send another link
					</Button>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card className="w-full max-w-md">
			<CardHeader className="text-center">
				<CardTitle className="text-2xl">IRM Alerts</CardTitle>
				<CardDescription>
					Multi-tenant incident response management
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
						{isLoading ? "Sending magic link..." : "Send magic link"}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
