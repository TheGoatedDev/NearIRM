import { createId } from "@paralleldrive/cuid2";
import { checkout, polar, portal, webhooks } from "@polar-sh/better-auth";
import { Polar } from "@polar-sh/sdk";
import { betterAuth, type SecondaryStorage } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { magicLink, organization } from "better-auth/plugins";
import { InvitationEmail } from "@/emails/invitation-email";
import { MagicLinkEmail } from "@/emails/magic-link-email";
import { PasswordResetEmail } from "@/emails/password-reset-email";
import { VerifyEmailEmail } from "@/emails/verify-email-email";
import { env } from "@/env";
import { BILLING_CONFIG } from "@/lib/billing-config";
import { logger } from "@/lib/logger";
import { syncPolarSubscriptionToDb } from "@/server/api/utils/subscription-helpers";
import { db } from "@/server/db";
import { sendEmailTemplate } from "@/server/notifications/senders";
import { hashPassword, verifyPassword } from "@/server/utils/password";
import { redisConnection } from "../queue/connection";

// Use placeholder during build when env vars are not available (SKIP_ENV_VALIDATION=1)
export const polarClient = new Polar({
	accessToken: env.POLAR_ACCESS_TOKEN ?? "pat_placeholder_for_build",
	...(env.POLAR_SERVER_URL
		? { serverURL: env.POLAR_SERVER_URL }
		: {
				server:
					process.env.NODE_ENV === "production" ? "production" : "sandbox",
			}),
});

export const auth = betterAuth({
	appName: "near-irm",
	secret: env.BETTER_AUTH_SECRET,
	baseURL: env.BETTER_AUTH_URL,

	database: prismaAdapter(db, {
		provider: "mysql",
	}),

	advanced: {
		database: {
			generateId: () => createId(),
		},
		useSecureCookies: process.env.NODE_ENV === "production",
	},

	session: {
		cookieCache: {
			enabled: true,
			maxAge: 5 * 60,
		},
	},

	rateLimit: {
		enabled: process.env.E2E_TEST !== "true",
	},

	emailAndPassword: {
		enabled: true,
		minPasswordLength: 8,
		requireEmailVerification: true,
		password: {
			hash: hashPassword,
			verify: async ({ password, hash }) => verifyPassword(password, hash),
		},
		sendResetPassword: async ({ user, url }) => {
			await sendEmailTemplate({
				to: user.email,
				subject: "Reset your password",
				template: PasswordResetEmail({ url }),
			});
		},
	},

	emailVerification: {
		sendVerificationEmail: async ({ user, url }) => {
			await sendEmailTemplate({
				to: user.email,
				subject: "Verify your email address",
				template: VerifyEmailEmail({ url }),
			});
		},
		sendOnSignUp: true,
		sendOnSignIn: true,
	},

	plugins: [
		organization({
			allowUserToCreateOrganization: async (user) => {
				// Query database for organizations where user is owner
				const ownedOrgs = await db.member.findMany({
					where: {
						userId: user.id,
						role: "owner",
					},
				});

				// First org: always allow (they'll start trial via UI)
				if (ownedOrgs.length === 0) {
					return true;
				}

				// Additional orgs: require active subscription
				const orgIds = ownedOrgs.map(
					(m: { organizationId: string }) => m.organizationId,
				);
				const subscriptions = await db.subscription.findMany({
					where: {
						referenceId: {
							in: orgIds,
						},
					},
				});

				const hasActiveSubscription = subscriptions.some(
					(sub: { status: string }) =>
						sub.status === "active" || sub.status === "trialing",
				);

				if (!hasActiveSubscription) {
					throw new APIError("FORBIDDEN", {
						message:
							"Start a trial on your existing organization to create more organizations.",
					});
				}

				return true;
			},
			sendInvitationEmail: async (data) => {
				const acceptUrl = `${env.BETTER_AUTH_URL}/dashboard/accept-invitation?id=${data.id}`;
				await sendEmailTemplate({
					to: data.email,
					subject: `You've been invited to join ${data.organization.name}`,
					template: InvitationEmail({
						organizationName: data.organization.name,
						inviterName: data.inviter.user.name,
						role: data.role ?? "member",
						acceptUrl,
					}),
				});
			},
			organizationHooks: {
				afterCreateOrganization: async ({ organization }) => {
					// Create trial subscription automatically
					try {
						const now = new Date();
						const trialEnd = new Date();
						trialEnd.setDate(trialEnd.getDate() + BILLING_CONFIG.trialDays);

						await db.subscription.create({
							data: {
								id: createId(),
								plan: "trial",
								referenceId: organization.id,
								status: "trialing",
								trialStart: now,
								trialEnd: trialEnd,
								periodStart: now,
								periodEnd: trialEnd,
								cancelAtPeriodEnd: false,
							},
						});

						logger.info("Trial started for org:", organization.id);
					} catch (error) {
						logger.error("Failed to create trial subscription:", error);
						// Don't throw - let org creation succeed
					}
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
		polar({
			client: polarClient,
			createCustomerOnSignUp: true,
			use: [
				checkout({
					products: [
						{ productId: env.POLAR_PRODUCT_ID_MONTHLY, slug: "monthly" },
						{ productId: env.POLAR_PRODUCT_ID_YEARLY, slug: "yearly" },
					],
					successUrl: `${env.BETTER_AUTH_URL}/dashboard/welcome-pro?checkout_id={CHECKOUT_ID}`,
					authenticatedUsersOnly: true,
				}),
				portal(),
				webhooks({
					secret: env.POLAR_WEBHOOK_SECRET,
					onSubscriptionCreated: async (payload) => {
						const referenceId = payload.data.metadata?.referenceId as
							| string
							| undefined;
						if (!referenceId) {
							logger.warn(
								"Polar subscription created without referenceId:",
								payload.data.id,
							);
							return;
						}
						await syncPolarSubscriptionToDb(payload.data, referenceId);
						logger.info(
							"Polar subscription created and synced:",
							payload.data.id,
						);
					},
					onSubscriptionUpdated: async (payload) => {
						const referenceId = payload.data.metadata?.referenceId as
							| string
							| undefined;
						if (!referenceId) {
							logger.warn(
								"Polar subscription updated without referenceId:",
								payload.data.id,
							);
							return;
						}
						await syncPolarSubscriptionToDb(payload.data, referenceId);
						logger.info(
							"Polar subscription updated and synced:",
							payload.data.id,
						);
					},
					onSubscriptionActive: async (payload) => {
						const referenceId = payload.data.metadata?.referenceId as
							| string
							| undefined;
						if (!referenceId) {
							logger.warn(
								"Polar subscription active without referenceId:",
								payload.data.id,
							);
							return;
						}
						await syncPolarSubscriptionToDb(payload.data, referenceId);
						logger.info(
							"Polar subscription active and synced:",
							payload.data.id,
						);
					},
					onSubscriptionCanceled: async (payload) => {
						const referenceId = payload.data.metadata?.referenceId as
							| string
							| undefined;
						if (!referenceId) {
							logger.warn(
								"Polar subscription canceled without referenceId:",
								payload.data.id,
							);
							return;
						}
						await syncPolarSubscriptionToDb(payload.data, referenceId);
						logger.info(
							"Polar subscription canceled and synced:",
							payload.data.id,
						);
					},
					onSubscriptionRevoked: async (payload) => {
						const referenceId = payload.data.metadata?.referenceId as
							| string
							| undefined;
						if (!referenceId) {
							logger.warn(
								"Polar subscription revoked without referenceId:",
								payload.data.id,
							);
							return;
						}
						await syncPolarSubscriptionToDb(payload.data, referenceId);
						logger.info(
							"Polar subscription revoked and synced:",
							payload.data.id,
						);
					},
					onSubscriptionUncanceled: async (payload) => {
						const referenceId = payload.data.metadata?.referenceId as
							| string
							| undefined;
						if (!referenceId) {
							logger.warn(
								"Polar subscription uncanceled without referenceId:",
								payload.data.id,
							);
							return;
						}
						await syncPolarSubscriptionToDb(payload.data, referenceId);
						logger.info(
							"Polar subscription uncanceled and synced:",
							payload.data.id,
						);
					},
					onOrderPaid: async (payload) => {
						logger.info("Polar order paid:", payload.data.id);
					},
				}),
			],
		}),
	],
});

export type Session = typeof auth.$Infer.Session;
