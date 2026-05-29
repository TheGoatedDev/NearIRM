import { logger } from "@/lib/logger";
import { pushoverConfigSchema } from "@/lib/schemas/targets";
import { db } from "@/server/db";

const PUSHOVER_MESSAGES_URL = "https://api.pushover.net/1/messages.json";
const PUSHOVER_VALIDATE_URL = "https://api.pushover.net/1/users/validate.json";
const PUSHOVER_EMERGENCY_RETRY_SECONDS = 60;
const PUSHOVER_EMERGENCY_EXPIRE_SECONDS = 1800;

type PushoverPriority = 0 | 1 | 2;

interface PushoverResponse {
	status?: number;
	request?: string;
	receipt?: string;
	errors?: string[];
	[key: string]: unknown;
}

interface SendPushoverMessageParams {
	appToken: string;
	userKey: string;
	title: string;
	message: string;
	priority: PushoverPriority;
	url?: string;
	urlTitle?: string;
	tags?: string;
}

function parsePushoverResponse(body: unknown): PushoverResponse {
	return typeof body === "object" && body !== null
		? (body as PushoverResponse)
		: {};
}

function getPushoverErrorMessage(
	response: Response,
	body: PushoverResponse,
): string {
	const errors = body.errors?.join(", ");
	return errors
		? `Pushover request failed: ${response.status} ${errors}`
		: `Pushover request failed: ${response.status}`;
}

async function readPushoverJson(response: Response): Promise<PushoverResponse> {
	try {
		return parsePushoverResponse(await response.json());
	} catch {
		return {};
	}
}

export async function validatePushoverUser(params: {
	appToken: string;
	userKey: string;
}): Promise<void> {
	const response = await fetch(PUSHOVER_VALIDATE_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			token: params.appToken,
			user: params.userKey,
		}),
	});

	const body = await readPushoverJson(response);

	if (!response.ok || body.status !== 1) {
		throw new Error(getPushoverErrorMessage(response, body));
	}
}

export async function sendPushoverMessage(
	params: SendPushoverMessageParams,
): Promise<{ requestId?: string; receipt?: string }> {
	const payload: Record<string, string | number> = {
		token: params.appToken,
		user: params.userKey,
		title: params.title.slice(0, 250),
		message: params.message.slice(0, 1024),
		priority: params.priority,
	};

	if (params.url) {
		payload.url = params.url.slice(0, 512);
		payload.url_title = (params.urlTitle ?? params.url).slice(0, 100);
	}

	if (params.priority === 2) {
		payload.retry = PUSHOVER_EMERGENCY_RETRY_SECONDS;
		payload.expire = PUSHOVER_EMERGENCY_EXPIRE_SECONDS;
	}

	if (params.tags) {
		payload.tags = params.tags;
	}

	const response = await fetch(PUSHOVER_MESSAGES_URL, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(payload),
	});

	const body = await readPushoverJson(response);

	if (!response.ok || body.status !== 1) {
		throw new Error(getPushoverErrorMessage(response, body));
	}

	return {
		requestId: body.request,
		receipt: body.receipt,
	};
}

export async function cancelPushoverReceipt(params: {
	appToken: string;
	receipt: string;
}): Promise<void> {
	const response = await fetch(
		`https://api.pushover.net/1/receipts/${params.receipt}/cancel.json`,
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ token: params.appToken }),
		},
	);

	const body = await readPushoverJson(response);

	if (!response.ok || body.status !== 1) {
		throw new Error(getPushoverErrorMessage(response, body));
	}
}

export async function cancelAlertPushoverRetries(
	alertId: string,
): Promise<void> {
	const deliveries: Array<{
		id: string;
		destination: string;
		providerMessageId: string | null;
	}> = await db.notificationDelivery.findMany({
		where: {
			alertId,
			channel: "pushover",
			tier: "critical",
			providerMessageId: { not: null },
			deliveryStatus: { in: ["sent", "delivered"] },
		},
		select: {
			id: true,
			destination: true,
			providerMessageId: true,
		},
	});

	await Promise.allSettled(
		deliveries.map(async (delivery) => {
			if (!delivery.providerMessageId) return;

			const config = pushoverConfigSchema.parse(
				JSON.parse(delivery.destination),
			);
			await cancelPushoverReceipt({
				appToken: config.appToken,
				receipt: delivery.providerMessageId,
			});
		}),
	).then((results) => {
		for (const [index, result] of results.entries()) {
			if (result.status === "rejected") {
				logger.warn(
					`Failed to cancel Pushover retry for delivery ${deliveries[index]?.id}: ${result.reason}`,
				);
			}
		}
	});
}
