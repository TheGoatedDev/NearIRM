"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Turnstile } from "@marsidev/react-turnstile";
import { toast } from "sonner";
import { submitContactForm } from "@/app/(public)/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { env } from "@/env";

function SubmitButton() {
	const { pending } = useFormStatus();
	return (
		<Button type="submit" disabled={pending} className="w-full">
			{pending ? "Sending..." : "Send Message"}
		</Button>
	);
}

export function ContactForm() {
	const [state, formAction] = useActionState(submitContactForm, null);
	const formRef = useRef<HTMLFormElement>(null);

	// Show toast and clear form on success
	useEffect(() => {
		if (state?.success) {
			toast.success(state.message);
			formRef.current?.reset();
		}
	}, [state]);

	const turnstileSiteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

	return (
		<form ref={formRef} action={formAction} className="space-y-6">
			<div className="space-y-2">
				<Label htmlFor="name">Name</Label>
				<Input id="name" name="name" placeholder="Your name" required />
				{state?.errors?.name && (
					<p className="text-sm text-destructive">{state.errors.name[0]}</p>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="email">Email</Label>
				<Input
					id="email"
					name="email"
					type="email"
					placeholder="you@example.com"
					required
				/>
				{state?.errors?.email && (
					<p className="text-sm text-destructive">{state.errors.email[0]}</p>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="message">Message</Label>
				<Textarea
					id="message"
					name="message"
					placeholder="How can we help?"
					rows={5}
					required
				/>
				{state?.errors?.message && (
					<p className="text-sm text-destructive">{state.errors.message[0]}</p>
				)}
			</div>

			{turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} />}

			{state?.errors?._form && (
				<p className="text-sm text-destructive">{state.errors._form[0]}</p>
			)}

			<SubmitButton />
		</form>
	);
}
