import { getWhatsAppClient, isWhatsAppConfigured } from "./client";
import { env } from "@/env";
import { MessageType, type TemplateLanguage } from "@great-detail/whatsapp";

interface TemplateMessageParams {
	to: string; // E.164 format without +
	templateName: string;
	languageCode?: TemplateLanguage;
	parameters: string[];
}

export async function sendWhatsAppTemplate({
	to,
	templateName,
	languageCode = "en",
	parameters,
}: TemplateMessageParams): Promise<{ messageId: string } | null> {
	if (!isWhatsAppConfigured()) {
		console.warn("WhatsApp not configured, skipping message");
		return null;
	}

	const client = getWhatsAppClient();

	// Remove + prefix if present, WhatsApp API expects just digits
	const phoneNumber = to.replace(/^\+/, "");

	const response = await client.message.createMessage({
		phoneNumberID: env.WHATSAPP_PHONE_NUMBER_ID!,
		to: phoneNumber,
		type: MessageType.Template,
		template: {
			name: templateName,
			language: { code: languageCode },
			components:
				parameters.length > 0
					? [
							{
								type: "body",
								parameters: parameters.map((value) => ({
									type: "text",
									text: value,
								})),
							},
						]
					: [],
		},
	});

	const result = await response.json();
	if (!result.messages?.[0]?.id) {
		throw new Error("No message ID returned from WhatsApp API");
	}
	return { messageId: result.messages[0].id };
}

interface AlertNotificationParams {
	to: string;
	alertTitle: string;
	severity: string;
	source: string;
	timestamp: string;
	details?: string;
}

export async function sendAlertNotification({
	to,
	alertTitle,
	severity,
	source,
	timestamp,
	details = "",
}: AlertNotificationParams): Promise<{ messageId: string } | null> {
	// Using a template named "alert_notification" (must be pre-approved by Meta)
	// Template format:
	// Alert: {{1}}
	// Severity: {{2}}
	// Source: {{3}}
	// Time: {{4}}
	// Details: {{5}}
	return sendWhatsAppTemplate({
		to,
		templateName: "alert_notification",
		parameters: [alertTitle, severity, source, timestamp, details],
	});
}
