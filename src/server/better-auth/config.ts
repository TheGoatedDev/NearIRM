import { stripe } from "@better-auth/stripe";
import { createId } from "@paralleldrive/cuid2";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink, organization } from "better-auth/plugins";
import Stripe from "stripe";
import { and, eq, inArray } from "drizzle-orm";
import { env } from "@/env";
import { db } from "@/server/db";
import { sendEmailSMTP } from "@/server/notifications/senders";
import { schema } from "../db";
import { member, subscription } from "../db/schema/better-auth";

const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
	apiVersion: "2025-12-15.clover",
});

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
		organization({
			allowUserToCreateOrganization: async (user) => {
				// Query database for organizations where user is owner
				const ownedOrgs = await db.query.member.findMany({
					where: and(eq(member.userId, user.id), eq(member.role, "owner")),
					with: {
						organization: true,
					},
				});

				// If no owned orgs, allow creation
				if (ownedOrgs.length === 0) {
					return true;
				}

				// Get all organization IDs
				const orgIds = ownedOrgs.map((m) => m.organizationId);

				// Query subscriptions for all these organizations
				// Note: referenceId is stored as text, matching organization IDs
				const subscriptions = await db
					.select()
					.from(subscription)
					.where(inArray(subscription.referenceId, orgIds))
					.execute();

				// Create a set of org IDs that have paid (non-free) active subscriptions
				const paidOrgIds = new Set(
					subscriptions
						.filter((sub) => sub.plan !== "free" && sub.status === "active")
						.map((sub) => sub.referenceId),
				);

				// Count free tier organizations (no subscription or free plan)
				const freeOrgCount = ownedOrgs.filter((m) => {
					const orgId = m.organizationId;
					return !paidOrgIds.has(orgId);
				}).length;

				// Block creation if user already has 2+ free orgs
				if (freeOrgCount >= 2) {
					throw new APIError("FORBIDDEN", {
						message:
							"You've reached the limit of 2 free organizations. Upgrade an existing organization to create more.",
					});
				}

				return true;
			},
		}),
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
		stripe({
			stripeClient,
			stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
			createCustomerOnSignUp: true,
			subscription: {
				enabled: true,
				customerType: "organization",
				plans: [
					{
						name: "free",
						priceId: undefined, // No price ID for free plan
					},
					{
						name: "pro",
						priceId: "price_pro_monthly", // Replace with your actual Stripe price ID
					},
					{
						name: "pro-annual",
						priceId: "price_pro_annual", // Replace with your actual Stripe price ID
					},
					{
						name: "enterprise",
						priceId: "price_enterprise_monthly", // Replace with your actual Stripe price ID
					},
				],
			},
			organization: {
				enabled: true,
			},
		}),
	],
});

export type Session = typeof auth.$Infer.Session;
