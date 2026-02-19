import { env } from "@/env";
import { logger } from "@/lib/logger";

/**
 * Check if WhatsApp (WAHA) is configured
 */
export function isWhatsAppConfigured(): boolean {
	return !!env.WAHA_API_URL;
}

/**
 * Get headers for WAHA API requests
 * Includes API key if configured
 */
function getWahaHeaders(): HeadersInit {
	const headers: HeadersInit = {
		"Content-Type": "application/json",
	};
	if (env.WAHA_API_KEY) {
		headers["X-Api-Key"] = env.WAHA_API_KEY;
	}
	return headers;
}

interface SendTextResponse {
	id: string;
	timestamp: number;
	body?: string;
}

interface SessionStatusResponse {
	name: string;
	status: string;
	config?: {
		webhooks?: unknown[];
	};
}

/**
 * Send a text message via WAHA
 */
export async function sendTextMessage(
	to: string,
	text: string,
): Promise<{ messageId: string } | null> {
	if (!isWhatsAppConfigured()) {
		logger.warn("WAHA not configured, skipping WhatsApp message");
		return null;
	}

	try {
		// Format phone number with WhatsApp chat ID format
		// Remove + prefix if present, then append @c.us
		const phoneNumber = to.replace(/^\+/, "");
		const chatId = `${phoneNumber}@c.us`;

		const response = await fetch(`${env.WAHA_API_URL}/api/sendText`, {
			method: "POST",
			headers: getWahaHeaders(),
			body: JSON.stringify({
				chatId,
				text,
				session: "default",
			}),
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`WAHA API error: ${response.status} - ${errorText}`);
		}

		const result = (await response.json()) as SendTextResponse;

		if (!result.id) {
			throw new Error("No message ID returned from WAHA API");
		}

		return { messageId: result.id };
	} catch (error) {
		logger.error("Failed to send WhatsApp message via WAHA:", error);
		throw error;
	}
}

/**
 * Get WAHA session status (for health checks)
 */
export async function getWahaSessionStatus(): Promise<{ status: string }> {
	if (!isWhatsAppConfigured()) {
		throw new Error("WAHA not configured");
	}

	try {
		const response = await fetch(`${env.WAHA_API_URL}/api/sessions/default`, {
			method: "GET",
			headers: getWahaHeaders(),
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`WAHA API error: ${response.status} - ${errorText}`);
		}

		const result = (await response.json()) as SessionStatusResponse;

		return { status: result.status };
	} catch (error) {
		logger.error("Failed to get WAHA session status:", error);
		throw error;
	}
}
