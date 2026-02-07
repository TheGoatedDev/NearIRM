import { and, eq } from "drizzle-orm";
import { isChannelDisabled } from "@/lib/notifications";
import { isWhatsAppConfigured } from "@/lib/whatsapp";
import { db } from "@/server/db";
import { userNotificationPreferences } from "@/server/db/schema/preferences";

type NotificationChannel = "push" | "whatsapp_message" | "whatsapp_call";
type NotificationSeverity = "standard" | "important" | "critical";

interface ChannelResolution {
	channel: NotificationChannel;
	destination: string; // userId for push, phone number for WhatsApp
	usedFallback: boolean;
	fallbackReason?: string;
}

const defaults: Record<NotificationSeverity, NotificationChannel> = {
	standard: "push",
	important: "push",
	critical: "push",
};

export async function resolveNotificationChannel(
	userId: string,
	organizationId: string,
	severity: NotificationSeverity,
): Promise<ChannelResolution> {
	const pref = await db.query.userNotificationPreferences.findFirst({
		where: and(
			eq(userNotificationPreferences.userId, userId),
			eq(userNotificationPreferences.organizationId, organizationId),
		),
	});

	// No preferences set - use defaults
	if (!pref) {
		return {
			channel: defaults[severity],
			destination: userId,
			usedFallback: false,
		};
	}

	// Map severity to configured channel
	const channelMap: Record<NotificationSeverity, NotificationChannel> = {
		standard: pref.standardChannel as NotificationChannel,
		important: pref.importantChannel as NotificationChannel,
		critical: pref.criticalChannel as NotificationChannel,
	};

	const configuredChannel = channelMap[severity];

	// Check if channel is globally disabled
	if (isChannelDisabled(configuredChannel)) {
		return {
			channel: "push",
			destination: userId,
			usedFallback: true,
			fallbackReason: "Channel disabled by administrator",
		};
	}

	// Check if WhatsApp channel can be used
	if (
		configuredChannel === "whatsapp_message" ||
		configuredChannel === "whatsapp_call"
	) {
		// Check if WhatsApp is configured system-wide
		if (!isWhatsAppConfigured()) {
			return {
				channel: "push",
				destination: userId,
				usedFallback: true,
				fallbackReason: "WhatsApp not configured in system",
			};
		}

		// Check if user has verified WhatsApp number
		if (!pref.whatsappPhoneNumber || !pref.whatsappVerified) {
			return {
				channel: "push",
				destination: userId,
				usedFallback: true,
				fallbackReason: pref.whatsappPhoneNumber
					? "WhatsApp number not verified"
					: "WhatsApp number not set",
			};
		}

		return {
			channel: configuredChannel,
			destination: pref.whatsappPhoneNumber,
			usedFallback: false,
		};
	}

	// Push notification
	return {
		channel: configuredChannel,
		destination: userId,
		usedFallback: false,
	};
}
