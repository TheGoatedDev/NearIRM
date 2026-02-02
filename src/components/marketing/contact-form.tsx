"use client";

import { Turnstile } from "@marsidev/react-turnstile";
import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { toast } from "sonner";
import { submitContactForm } from "@/app/(public)/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { env } from "@/env";

function SubmitButton() {
	const { pending } = useFormStatus();
	return (
		<Button className="w-full" disabled={pending} type="submit">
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
		<form action={formAction} className="space-y-6" ref={formRef}>
			<div className="space-y-2">
				<Label htmlFor="name">Name</Label>
				<Input id="name" name="name" placeholder="Your name" required />
				{state?.errors?.name && (
					<p className="text-destructive text-sm">{state.errors.name[0]}</p>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="email">Email</Label>
				<Input
					id="email"
					name="email"
					placeholder="you@example.com"
					required
					type="email"
				/>
				{state?.errors?.email && (
					<p className="text-destructive text-sm">{state.errors.email[0]}</p>
				)}
			</div>

			<div className="space-y-2">
				<Label htmlFor="message">Message</Label>
				<Textarea
					id="message"
					name="message"
					placeholder="How can we help?"
					required
					rows={5}
				/>
				{state?.errors?.message && (
					<p className="text-destructive text-sm">{state.errors.message[0]}</p>
				)}
			</div>

			{turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} />}

			{state?.errors?._form && (
				<p className="text-destructive text-sm">{state.errors._form[0]}</p>
			)}

			<SubmitButton />
		</form>
	);
}
