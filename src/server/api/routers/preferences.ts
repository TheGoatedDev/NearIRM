import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import {
	getEnabledEscalationChannels,
	getEnabledTargetChannels,
	isChannelDisabled,
} from "@/lib/notifications";
import { resolveNotificationChannel } from "@/lib/preferences";
import { isWhatsAppConfigured, sendVerificationMessage } from "@/lib/whatsapp";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import {
	userNotificationPreferences,
	whatsappVerificationCodes,
} from "@/server/db/schema/preferences";

// Validation schemas
const channelSchema = z.enum(["push", "whatsapp_message", "whatsapp_call"]);
const phoneNumberSchema = z
	.string()
	.regex(/^\+[1-9]\d{1,14}$/, "Phone number must be in E.164 format")
	.optional();
const severitySchema = z.enum(["standard", "important", "critical"]);

// Helper function to generate 6-digit verification code
function generateVerificationCode(): string {
	return Math.floor(100000 + Math.random() * 900000).toString();
}

export const preferencesRouter = createTRPCRouter({
	// Query: Get current user's notification preferences for org
	get: orgGuard.query(async ({ ctx, input }) => {
		const preferences =
			await ctx.db.query.userNotificationPreferences.findFirst({
				where: and(
					eq(userNotificationPreferences.userId, ctx.user.id),
					eq(userNotificationPreferences.organizationId, input.organizationId),
				),
			});

		return preferences ?? null;
	}),

	// Query: Get available (non-disabled) channels
	getAvailableChannels: orgGuard.query(async () => {
		return {
			escalationChannels: getEnabledEscalationChannels(),
			targetChannels: getEnabledTargetChannels(),
		};
	}),

	// Query: Resolve which channel to use for notification
	getChannelForSeverity: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				severity: severitySchema,
			}),
		)
		.query(async ({ ctx, input }) => {
			const resolution = await resolveNotificationChannel(
				ctx.user.id,
				input.organizationId,
				input.severity,
			);

			return resolution;
		}),

	// Mutation: Create or update notification preferences
	update: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				standardChannel: channelSchema.optional(),
				importantChannel: channelSchema.optional(),
				criticalChannel: channelSchema.optional(),
				whatsappPhoneNumber: phoneNumberSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Get existing preferences
			const existing = await ctx.db.query.userNotificationPreferences.findFirst(
				{
					where: and(
						eq(userNotificationPreferences.userId, ctx.user.id),
						eq(
							userNotificationPreferences.organizationId,
							input.organizationId,
						),
					),
				},
			);

			// Validate no disabled channels are requested
			const channels = [
				input.standardChannel,
				input.importantChannel,
				input.criticalChannel,
			];
			for (const ch of channels) {
				if (ch && isChannelDisabled(ch)) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: `The ${ch} channel is currently disabled by the administrator.`,
					});
				}
			}

			// Validate WhatsApp channel requirements
			const hasWhatsAppChannel = channels.some(
				(ch) => ch === "whatsapp_message" || ch === "whatsapp_call",
			);

			if (hasWhatsAppChannel) {
				// Check if WhatsApp is configured system-wide
				if (!isWhatsAppConfigured()) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							"WhatsApp is not configured in the system. Please contact your administrator.",
					});
				}

				// Require phone number if using WhatsApp channels
				const phoneNumber =
					input.whatsappPhoneNumber ?? existing?.whatsappPhoneNumber;
				if (!phoneNumber) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							"WhatsApp phone number is required when selecting WhatsApp channels.",
					});
				}
			}

			// Check if phone number changed
			const phoneNumberChanged =
				input.whatsappPhoneNumber !== undefined &&
				input.whatsappPhoneNumber !== existing?.whatsappPhoneNumber;

			// Build update data
			const updateData: {
				standardChannel?: "push" | "whatsapp_message" | "whatsapp_call";
				importantChannel?: "push" | "whatsapp_message" | "whatsapp_call";
				criticalChannel?: "push" | "whatsapp_message" | "whatsapp_call";
				whatsappPhoneNumber?: string | null;
				whatsappVerified?: boolean;
			} = {};

			if (input.standardChannel !== undefined) {
				updateData.standardChannel = input.standardChannel;
			}
			if (input.importantChannel !== undefined) {
				updateData.importantChannel = input.importantChannel;
			}
			if (input.criticalChannel !== undefined) {
				updateData.criticalChannel = input.criticalChannel;
			}
			if (input.whatsappPhoneNumber !== undefined) {
				updateData.whatsappPhoneNumber = input.whatsappPhoneNumber || null;
			}

			// Reset verification if phone number changed
			if (phoneNumberChanged) {
				updateData.whatsappVerified = false;
			}

			// Soft validation - log warning if phone not verified but allow save
			if (
				hasWhatsAppChannel &&
				existing &&
				!existing.whatsappVerified &&
				!phoneNumberChanged
			) {
				console.warn(
					`User ${ctx.user.id} is using WhatsApp channel but phone number is not verified`,
				);
			}

			if (existing) {
				// Update existing preferences
				await ctx.db
					.update(userNotificationPreferences)
					.set(updateData)
					.where(eq(userNotificationPreferences.id, existing.id));

				// Return updated preferences
				const updated =
					await ctx.db.query.userNotificationPreferences.findFirst({
						where: eq(userNotificationPreferences.id, existing.id),
					});

				return updated;
			} else {
				// Create new preferences
				const id = createId();
				await ctx.db.insert(userNotificationPreferences).values({
					id,
					userId: ctx.user.id,
					organizationId: input.organizationId,
					standardChannel: input.standardChannel ?? "push",
					importantChannel: input.importantChannel ?? "push",
					criticalChannel: input.criticalChannel ?? "push",
					whatsappPhoneNumber: input.whatsappPhoneNumber ?? null,
					whatsappVerified: false,
				});

				// Return created preferences
				const created =
					await ctx.db.query.userNotificationPreferences.findFirst({
						where: eq(userNotificationPreferences.id, id),
					});

				return created;
			}
		}),

	// Mutation: Send WhatsApp verification code
	sendVerificationCode: orgGuardWithSubscription.mutation(
		async ({ ctx, input }) => {
			// Check WhatsApp is configured
			if (!isWhatsAppConfigured()) {
				throw new TRPCError({
					code: "PRECONDITION_FAILED",
					message: "WhatsApp is not configured in the system",
				});
			}

			// Get user's preferences to find their phone number
			const prefs = await ctx.db.query.userNotificationPreferences.findFirst({
				where: and(
					eq(userNotificationPreferences.userId, ctx.user.id),
					eq(userNotificationPreferences.organizationId, input.organizationId),
				),
			});

			if (!prefs?.whatsappPhoneNumber) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message:
						"No WhatsApp phone number configured. Please set a phone number first.",
				});
			}

			// Generate code and expiry (10 minutes)
			const code = generateVerificationCode();
			const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

			// Delete any existing code for this user/org
			await ctx.db
				.delete(whatsappVerificationCodes)
				.where(
					and(
						eq(whatsappVerificationCodes.userId, ctx.user.id),
						eq(whatsappVerificationCodes.organizationId, input.organizationId),
					),
				);

			// Store new code
			await ctx.db.insert(whatsappVerificationCodes).values({
				id: createId(),
				userId: ctx.user.id,
				organizationId: input.organizationId,
				phoneNumber: prefs.whatsappPhoneNumber,
				code,
				expiresAt,
			});

			// Send code via WhatsApp
			const result = await sendVerificationMessage(
				prefs.whatsappPhoneNumber,
				code,
			);

			if (!result) {
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Failed to send verification code. Please try again.",
				});
			}

			return {
				sent: true,
				message: "Verification code sent to your WhatsApp number",
				expiresAt: expiresAt.toISOString(),
			};
		},
	),

	// Mutation: Verify WhatsApp number with code
	verifyWhatsApp: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				code: z.string().length(6, "Code must be 6 digits"),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Find pending verification code
			const pending = await ctx.db.query.whatsappVerificationCodes.findFirst({
				where: and(
					eq(whatsappVerificationCodes.userId, ctx.user.id),
					eq(whatsappVerificationCodes.organizationId, input.organizationId),
				),
			});

			if (!pending) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "No pending verification code. Please request a new code.",
				});
			}

			// Check if code expired
			if (new Date() > pending.expiresAt) {
				// Delete expired code
				await ctx.db
					.delete(whatsappVerificationCodes)
					.where(eq(whatsappVerificationCodes.id, pending.id));

				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Verification code has expired. Please request a new code.",
				});
			}

			// Verify code matches
			if (pending.code !== input.code) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Invalid verification code. Please check and try again.",
				});
			}

			// Code is valid - update preferences to mark as verified
			await ctx.db
				.update(userNotificationPreferences)
				.set({ whatsappVerified: true })
				.where(
					and(
						eq(userNotificationPreferences.userId, ctx.user.id),
						eq(
							userNotificationPreferences.organizationId,
							input.organizationId,
						),
					),
				);

			// Delete used verification code
			await ctx.db
				.delete(whatsappVerificationCodes)
				.where(eq(whatsappVerificationCodes.id, pending.id));

			return {
				verified: true,
				message: "WhatsApp number verified successfully",
			};
		}),
});
