import { stripe } from "@better-auth/stripe";
import { createId } from "@paralleldrive/cuid2";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink, organization } from "better-auth/plugins";
import Stripe from "stripe";
import { and, eq, inArray } from "drizzle-orm";
import { env } from "@/env";
import { MagicLinkEmail } from "@/emails/magic-link-email";
import { TrialExpiredEmail } from "@/emails/trial-expired-email";
import { TrialStartedEmail } from "@/emails/trial-started-email";
import { db } from "@/server/db";
import { sendEmailTemplate } from "@/server/notifications/senders";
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
				});

				// First org: always allow (they'll start trial via UI)
				if (ownedOrgs.length === 0) {
					return true;
				}

				// Additional orgs: require active subscription
				const orgIds = ownedOrgs.map((m) => m.organizationId);
				const subscriptions = await db
					.select()
					.from(subscription)
					.where(inArray(subscription.referenceId, orgIds))
					.execute();

				const hasActiveSubscription = subscriptions.some(
					(sub) => sub.status === "active" || sub.status === "trialing",
				);

				if (!hasActiveSubscription) {
					throw new APIError("FORBIDDEN", {
						message:
							"Start a trial on your existing organization to create more organizations.",
					});
				}

				return true;
			},
			organizationHooks: {
				afterCreateOrganization: async ({ organization }) => {
					// Organization created - user needs to initiate trial via UI
					console.log(
						`Org created: ${organization.id} - user should start trial`,
					);
				},
			},
		}),
		magicLink({
			sendMagicLink: async ({ email, url }) => {
				await sendEmailTemplate({
					to: email,
					subject: "Sign in to IRM Alerts",
					template: MagicLinkEmail({ url }),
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
						name: "basic",
						priceId: "price_basic_monthly", // TODO: Replace with actual Stripe price ID from Dashboard
						freeTrial: {
							days: 30,
							onTrialStart: async (subscription) => {
								// Send welcome email with trial info
								const trialEndsAt = new Date(
									Date.now() + 30 * 24 * 60 * 60 * 1000,
								);
								const billingUrl = `${env.BETTER_AUTH_URL}/billing`;

								await sendEmailTemplate({
									to: subscription.referenceId, // TODO: Get org owner email
									subject:
										"Welcome to IRM Alerts - Your 30-Day Trial Has Started!",
									template: TrialStartedEmail({
										planName: "Basic",
										trialEndsAt,
										billingUrl,
									}),
								});
							},
							onTrialEnd: async ({ subscription }) => {
								console.log("Trial ended for org:", subscription.referenceId);
							},
							onTrialExpired: async (subscription) => {
								// Send trial expired email
								const billingUrl = `${env.BETTER_AUTH_URL}/billing`;

								await sendEmailTemplate({
									to: subscription.referenceId, // TODO: Get org owner email
									subject: "Your IRM Alerts Trial Has Expired",
									template: TrialExpiredEmail({
										planName: "Basic",
										billingUrl,
									}),
								});
							},
						},
					},
					{
						name: "pro",
						priceId: "price_pro_monthly", // TODO: Replace with actual Stripe price ID from Dashboard
						freeTrial: {
							days: 30,
							onTrialStart: async (subscription) => {
								const trialEndsAt = new Date(
									Date.now() + 30 * 24 * 60 * 60 * 1000,
								);
								const billingUrl = `${env.BETTER_AUTH_URL}/billing`;

								await sendEmailTemplate({
									to: subscription.referenceId, // TODO: Get org owner email
									subject:
										"Welcome to IRM Alerts Pro - Your 30-Day Trial Has Started!",
									template: TrialStartedEmail({
										planName: "Pro",
										trialEndsAt,
										billingUrl,
									}),
								});
							},
							onTrialEnd: async ({ subscription }) => {
								console.log("Trial ended for org:", subscription.referenceId);
							},
							onTrialExpired: async (subscription) => {
								const billingUrl = `${env.BETTER_AUTH_URL}/billing`;

								await sendEmailTemplate({
									to: subscription.referenceId, // TODO: Get org owner email
									subject: "Your IRM Alerts Pro Trial Has Expired",
									template: TrialExpiredEmail({
										planName: "Pro",
										billingUrl,
									}),
								});
							},
						},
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
