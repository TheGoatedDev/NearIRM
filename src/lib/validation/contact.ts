import { z } from "zod";

export const contactSchema = z.object({
	name: z.string().min(1, "Name is required"),
	email: z.string().email("Please enter a valid email"),
	message: z.string().min(10, "Message must be at least 10 characters"),
	turnstileToken: z.string().optional(), // Optional for dev without Turnstile
});

export type ContactFormData = z.infer<typeof contactSchema>;
