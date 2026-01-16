import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink, organization } from "better-auth/plugins";

import { env } from "@/env";
import { db } from "@/server/db";
import { sendEmailSMTP } from "@/server/notifications/senders";
import { createId } from "@paralleldrive/cuid2";
import { schema } from "../db";

export const auth = betterAuth({
	appName: "near-irm",
	secret: env.BETTER_AUTH_SECRET,

	database: drizzleAdapter(db, {
		provider: "mysql", // or "pg" or "mysql"
		schema: schema,
	}),

	advanced: {
		database: {
			generateId: () => createId(),
		},
	},

	plugins: [
		organization(),
		magicLink({
			sendMagicLink: async ({ email, url }) => {
				await sendEmailSMTP({
					to: email,
					subject: "Sign in to IRM Alerts",
					html: `
						<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
							<h2>Sign in to IRM Alerts</h2>
							<p>Click the link below to sign in to your account:</p>
							<p>
								<a href="${url}" style="display: inline-block; padding: 12px 24px; background-color: #0070f3; color: white; text-decoration: none; border-radius: 5px;">
									Sign In
								</a>
							</p>
							<p style="color: #666; font-size: 14px;">
								This link will expire in 10 minutes. If you didn't request this email, you can safely ignore it.
							</p>
						</div>
					`,
					text: `Sign in to IRM Alerts\n\nClick this link to sign in: ${url}\n\nThis link will expire in 10 minutes.`,
				});
			},
			expiresIn: 60 * 10, // 10 minutes
			disableSignUp: false,
		}),
	],
});

export type Session = typeof auth.$Infer.Session;
