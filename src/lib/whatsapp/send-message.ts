import { logger } from "@/lib/logger";
import { isWhatsAppConfigured, sendTextMessage } from "./client";

interface AlertNotificationParams {
	to: string;
	alertTitle: string;
	severity: string;
	source: string;
	timestamp: string;
	details?: string;
}

/**
 * Send an alert notification via WhatsApp as a formatted text message
 */
export async function sendAlertNotification({
	to,
	alertTitle,
	severity,
	source,
	timestamp,
	details = "",
}: AlertNotificationParams): Promise<{ messageId: string } | null> {
	if (!isWhatsAppConfigured()) {
		logger.warn("WAHA not configured, skipping alert notification");
		return null;
	}

	// Format alert as readable text message
	const message = `Alert: ${alertTitle}
Severity: ${severity}
Source: ${source}
Time: ${timestamp}${details ? `\nDetails: ${details}` : ""}`;

	return sendTextMessage(to, message);
}

/**
 * Send a verification code via WhatsApp
 */
export async function sendVerificationMessage(
	to: string,
	code: string,
): Promise<{ messageId: string } | null> {
	if (!isWhatsAppConfigured()) {
		logger.warn("WAHA not configured, skipping verification message");
		return null;
	}

	const message = `Your verification code is: ${code}\n\nThis code expires in 10 minutes.`;

	return sendTextMessage(to, message);
}
