import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
	/**
	 * Specify your server-side environment variables schema here. This way you can ensure the app
	 * isn't built with invalid env vars.
	 */
	server: {
		// Better Auth
		BETTER_AUTH_SECRET:
			process.env.NODE_ENV === "production"
				? z.string()
				: z.string().optional(),
		BETTER_AUTH_URL: z.string().url(),

		// API Key Secret (for webhook authentication)
		API_KEY_SECRET: z.string().optional(), // Falls back to BETTER_AUTH_SECRET if not set

		// SMTP
		// Note: SMTP_SECURE should be true for port 465 (implicit SSL), false for port 587 (STARTTLS) or port 1025 (plain/dev)
		SMTP_HOST: z.string(),
		SMTP_PORT: z.coerce.number().default(587),
		SMTP_USER: z.string(),
		SMTP_PASS: z.string(),
		SMTP_FROM: z.email(),
		SMTP_SECURE: z
			.string()
			.default("false")
			.transform((val) => val === "true"),

		// Database
		DATABASE_URL: z.string().url(),

		// Web Push
		WEB_PUSH_PUBLIC_KEY: z.string(),
		WEB_PUSH_PRIVATE_KEY: z.string(),
		WEB_PUSH_SUBJECT: z.string(),

		// Polar
		POLAR_ACCESS_TOKEN: z.string(),
		POLAR_WEBHOOK_SECRET: z.string(),
		POLAR_PRODUCT_ID_MONTHLY: z.string(),
		POLAR_PRODUCT_ID_YEARLY: z.string(),
		POLAR_SERVER_URL: z.string().url().optional(), // Override for E2E tests to use mock server

		// Redis (for BullMQ job queue)
		REDIS_HOST: z.string().default("localhost"),
		REDIS_PORT: z.coerce.number().default(6379),
		REDIS_PASSWORD: z.string().optional(),

		// WAHA (self-hosted WhatsApp API - optional for graceful degradation)
		WAHA_API_URL: z.string().url().optional(),
		WAHA_API_KEY: z.string().optional(),

		// Subscription bypass (for development/self-hosted deployments)
		BYPASS_SUBSCRIPTION_CHECK: z
			.string()
			.default("false")
			.transform((val) => val === "true"),

		// Cloudflare Turnstile (optional - contact form spam protection)
		TURNSTILE_SECRET_KEY: z.string().optional(),

		// Disable specific notification channels globally (comma-separated)
		// e.g. "whatsapp_message,whatsapp_call"
		DISABLED_NOTIFICATION_CHANNELS: z.string().optional(),

		// Umami (analytics proxy destination — server-only, not exposed to client)
		UMAMI_BASE_URL: z.string().url().optional(),

		// OpenTelemetry (SigNoz)
		OTEL_SERVICE_NAME: z.string().optional(),
		OTEL_EXPORTER_OTLP_ENDPOINT: z.string().optional(),
		OTEL_EXPORTER_OTLP_BEARER_TOKEN: z.string().optional(),

		// Environment
		NODE_ENV: z
			.enum(["development", "test", "production"])
			.default("development"),
	},

	/**
	 * Specify your client-side environment variables schema here. This way you can ensure the app
	 * isn't built with invalid env vars. To expose them to the client, prefix them with
	 * `NEXT_PUBLIC_`.
	 */
	client: {
		NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY: z.string(),
		NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().optional(),
		// App URL (for sitemap, OG images, metadata, etc.)
		// Defaults to localhost in development, required in production
		NEXT_PUBLIC_APP_URL:
			process.env.NODE_ENV === "production"
				? z.string().url()
				: z.string().url().default("http://localhost:3000"),
		// Umami (optional analytics)
		NEXT_PUBLIC_UMAMI_WEBSITE_ID: z.string().uuid().optional(),
	},

	/**
	 * You can't destruct `process.env` as a regular object in the Next.js edge runtimes (e.g.
	 * middlewares) or client-side so we need to destruct manually.
	 */
	runtimeEnv: {
		BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
		BETTER_AUTH_URL: process.env.BETTER_AUTH_URL,
		API_KEY_SECRET: process.env.API_KEY_SECRET,
		SMTP_HOST: process.env.SMTP_HOST,
		SMTP_PORT: process.env.SMTP_PORT,
		SMTP_USER: process.env.SMTP_USER,
		SMTP_PASS: process.env.SMTP_PASS,
		SMTP_FROM: process.env.SMTP_FROM,
		SMTP_SECURE: process.env.SMTP_SECURE,
		DATABASE_URL: process.env.DATABASE_URL,
		WEB_PUSH_PUBLIC_KEY: process.env.WEB_PUSH_PUBLIC_KEY,
		WEB_PUSH_PRIVATE_KEY: process.env.WEB_PUSH_PRIVATE_KEY,
		WEB_PUSH_SUBJECT: process.env.WEB_PUSH_SUBJECT,
		POLAR_ACCESS_TOKEN: process.env.POLAR_ACCESS_TOKEN,
		POLAR_WEBHOOK_SECRET: process.env.POLAR_WEBHOOK_SECRET,
		POLAR_PRODUCT_ID_MONTHLY: process.env.POLAR_PRODUCT_ID_MONTHLY,
		POLAR_PRODUCT_ID_YEARLY: process.env.POLAR_PRODUCT_ID_YEARLY,
		POLAR_SERVER_URL: process.env.POLAR_SERVER_URL,
		REDIS_HOST: process.env.REDIS_HOST,
		REDIS_PORT: process.env.REDIS_PORT,
		REDIS_PASSWORD: process.env.REDIS_PASSWORD,
		WAHA_API_URL: process.env.WAHA_API_URL,
		WAHA_API_KEY: process.env.WAHA_API_KEY,
		BYPASS_SUBSCRIPTION_CHECK: process.env.BYPASS_SUBSCRIPTION_CHECK,
		TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
		DISABLED_NOTIFICATION_CHANNELS: process.env.DISABLED_NOTIFICATION_CHANNELS,
		OTEL_SERVICE_NAME: process.env.OTEL_SERVICE_NAME,
		OTEL_EXPORTER_OTLP_ENDPOINT: process.env.OTEL_EXPORTER_OTLP_ENDPOINT,
		OTEL_EXPORTER_OTLP_BEARER_TOKEN:
			process.env.OTEL_EXPORTER_OTLP_BEARER_TOKEN,
		NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY:
			process.env.NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY,
		NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
		NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
		NEXT_PUBLIC_UMAMI_WEBSITE_ID: process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID,
		UMAMI_BASE_URL: process.env.UMAMI_BASE_URL,
		NODE_ENV: process.env.NODE_ENV,
	},
	/**
	 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially
	 * useful for Docker builds.
	 */
	skipValidation: !!process.env.SKIP_ENV_VALIDATION,
	/**
	 * Makes it so that empty strings are treated as undefined. `SOME_VAR: z.string()` and
	 * `SOME_VAR=''` will throw an error.
	 */
	emptyStringAsUndefined: true,
});
