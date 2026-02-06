import { z } from "zod";

export const contactSchema = z.object({
	name: z.string().min(1, "Name is required").max(200, "Name is too long"),
	email: z
		.string()
		.email("Please enter a valid email")
		.max(254, "Email is too long"),
	message: z
		.string()
		.min(10, "Message must be at least 10 characters")
		.max(5000, "Message is too long"),
	turnstileToken: z.string().optional(), // Optional for dev without Turnstile
});

export type ContactFormData = z.infer<typeof contactSchema>;
