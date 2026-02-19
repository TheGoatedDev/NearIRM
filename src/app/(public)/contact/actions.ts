"use server";

import { env } from "@/env";
import { logger } from "@/lib/logger";
import { contactSchema } from "@/lib/validation/contact";
import { sendEmailSMTP } from "@/server/notifications/senders";

interface TurnstileResponse {
	success: boolean;
}

/** Escape HTML special characters to prevent XSS in email content. */
function escapeHtml(str: string): string {
	return str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

/** Strip control characters (CR/LF) to prevent email header injection. */
function stripControlChars(str: string): string {
	return str.replace(/[\r\n]/g, "");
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

	// Verify Turnstile token if configured -- require token when secret is set
	if (env.TURNSTILE_SECRET_KEY) {
		if (!parsed.data.turnstileToken) {
			return {
				success: false,
				errors: {
					_form: ["Verification token is required. Please try again."],
				},
			};
		}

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
			// Fail closed -- reject submission when verification cannot be performed
			logger.error("[Contact] Turnstile verification error");
			return {
				success: false,
				errors: {
					_form: ["Verification unavailable. Please try again later."],
				},
			};
		}
	}

	// Send email via existing SMTP infrastructure
	try {
		const safeName = escapeHtml(parsed.data.name);
		const safeEmail = escapeHtml(parsed.data.email);
		const safeMessage = escapeHtml(parsed.data.message).replace(/\n/g, "<br>");
		const safeSubjectName = stripControlChars(parsed.data.name);

		await sendEmailSMTP({
			to: "irm@nearlunar.com",
			subject: `Contact form: ${safeSubjectName}`,
			text: `From: ${parsed.data.name} (${parsed.data.email})\n\n${parsed.data.message}`,
			html: `
				<p><strong>From:</strong> ${safeName} (${safeEmail})</p>
				<p><strong>Message:</strong></p>
				<p>${safeMessage}</p>
			`,
		});

		return {
			success: true,
			message: "Message sent successfully! We'll get back to you soon.",
		};
	} catch (error) {
		logger.error("[Contact] Failed to send email:", error);
		return {
			success: false,
			errors: { _form: ["Failed to send message. Please try again later."] },
		};
	}
}
