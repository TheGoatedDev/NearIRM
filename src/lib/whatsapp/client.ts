import Client from "@great-detail/whatsapp";
import { env } from "@/env";

let whatsappClient: Client | null = null;

export function isWhatsAppConfigured(): boolean {
	return !!(
		env.WHATSAPP_ACCESS_TOKEN &&
		env.WHATSAPP_PHONE_NUMBER_ID &&
		env.WHATSAPP_BUSINESS_ACCOUNT_ID
	);
}

export function getWhatsAppClient(): Client {
	if (!isWhatsAppConfigured()) {
		throw new Error("WhatsApp not configured - missing env variables");
	}

	if (!whatsappClient) {
		whatsappClient = new Client({
			request: {
				headers: {
					Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
				},
			},
		});
	}

	return whatsappClient;
}
