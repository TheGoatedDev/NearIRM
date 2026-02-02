"use server";

import { env } from "@/env";
import { contactSchema } from "@/lib/validation/contact";
import { sendEmailSMTP } from "@/server/notifications/senders";

interface TurnstileResponse {
	success: boolean;
}

type FormState = {
	success: boolean;
	message?: string;
	errors?: {
		name?: string[];
		email?: string[];
		message?: string[];
		_form?: string[];
	};
} | null;

export async function submitContactForm(
	_prevState: FormState,
	formData: FormData,
): Promise<FormState> {
	const rawData = {
		name: formData.get("name"),
		email: formData.get("email"),
		message: formData.get("message"),
		turnstileToken: formData.get("cf-turnstile-response"),
	};

	// Validate with Zod
	const parsed = contactSchema.safeParse(rawData);
	if (!parsed.success) {
		return {
			success: false,
			errors: parsed.error.flatten().fieldErrors,
		};
	}

	// Verify Turnstile token if configured
	if (env.TURNSTILE_SECRET_KEY && parsed.data.turnstileToken) {
		try {
			const turnstileResponse = await fetch(
				"https://challenges.cloudflare.com/turnstile/v0/siteverify",
				{
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						secret: env.TURNSTILE_SECRET_KEY,
						response: parsed.data.turnstileToken,
					}),
				},
			);

			const turnstileResult =
				(await turnstileResponse.json()) as TurnstileResponse;
			if (!turnstileResult.success) {
				return {
					success: false,
					errors: { _form: ["Verification failed. Please try again."] },
				};
			}
		} catch {
			// If Turnstile verification fails, log but continue
			// Better to get spam than block legitimate users
			console.error("[Contact] Turnstile verification error");
		}
	}

	// Send email via existing SMTP infrastructure
	try {
		await sendEmailSMTP({
			to: "irm@nearlunar.com",
			subject: `Contact form: ${parsed.data.name}`,
			text: `From: ${parsed.data.name} (${parsed.data.email})\n\n${parsed.data.message}`,
			html: `
				<p><strong>From:</strong> ${parsed.data.name} (${parsed.data.email})</p>
				<p><strong>Message:</strong></p>
				<p>${parsed.data.message.replace(/\n/g, "<br>")}</p>
			`,
		});

		return {
			success: true,
			message: "Message sent successfully! We'll get back to you soon.",
		};
	} catch (error) {
		console.error("[Contact] Failed to send email:", error);
		return {
			success: false,
			errors: { _form: ["Failed to send message. Please try again later."] },
		};
	}
}
