import { beforeEach, describe, expect, test, vi } from "vitest";

const generateAckTokenMock = vi.fn(async () => ({ token: "ack-token" }));
const queueAddMock = vi.fn();

const sendEmailSMTPMock = vi.fn(async () => {});
const sendGenericWebhookMock = vi.fn(async () => {});
const sendSlackWebhookMock = vi.fn(async () => {});
const sendDiscordEmbedMock = vi.fn(async () => {});
const sendWebPushMock = vi.fn(async () => {});
const sendPushoverMessageMock = vi.fn(async () => ({
	requestId: "request-1",
	receipt: "receipt-1",
}));

const dbMock = {
	notificationDelivery: {
		create: vi.fn(async () => ({ id: "delivery-1" })),
		update: vi.fn(async () => ({ id: "delivery-1" })),
		findMany: vi.fn(async () => []),
	},
	alert: {
		findFirst: vi.fn(async () => ({
			id: "alert-1",
			alertname: "CPU High",
			annotations: {
				summary: "CPU usage exceeded threshold",
			},
			severity: "critical",
			organizationId: "org-1",
			source: "grafana",
			labels: {},
		})),
	},
	user: {
		findFirst: vi.fn(async () => ({ id: "user-1", email: "user@example.com" })),
	},
	organization: {
		findFirst: vi.fn(async () => ({ name: "NearIRM" })),
	},
};

vi.mock("@/env", () => ({
	env: {
		BETTER_AUTH_URL: "http://localhost:3000",
		WAHA_API_URL: "http://localhost:3001",
	},
}));

vi.mock("@/server/alerts/tokens", () => ({
	generateAckToken: generateAckTokenMock,
}));

vi.mock("@/server/db", () => ({
	db: dbMock,
}));

vi.mock("@/server/queue/queues", () => ({
	notificationQueue: {
		add: queueAddMock,
	},
}));

vi.mock("./senders", () => ({
	sendEmailSMTP: sendEmailSMTPMock,
	sendGenericWebhook: sendGenericWebhookMock,
	sendSlackWebhook: sendSlackWebhookMock,
	sendDiscordEmbed: sendDiscordEmbedMock,
	sendWebPush: sendWebPushMock,
}));

vi.mock("./pushover", () => ({
	sendPushoverMessage: sendPushoverMessageMock,
}));

describe("notification send utilities", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		dbMock.notificationDelivery.create.mockResolvedValue({ id: "delivery-1" });
		dbMock.notificationDelivery.update.mockResolvedValue({ id: "delivery-1" });
	});

	test("sendNotification includes resolution source in resolved email and omits ack link", async () => {
		const { sendNotification } = await import("./send");

		await sendNotification({
			alertId: "alert-1",
			userId: "user-1",
			channel: "email",
			destination: "oncall@example.com",
			tier: "standard",
			notificationType: "resolved",
			resolutionSource: "manual",
			resolvedByUserId: "resolver-1",
		});

		expect(sendEmailSMTPMock).toHaveBeenCalledTimes(1);
		const emailParams = sendEmailSMTPMock.mock.calls[0]?.[0];
		expect(emailParams.subject).toBe("[RESOLVED] CPU High");
		expect(emailParams.html).toContain("Resolved manually");
		expect(emailParams.html).not.toContain("Acknowledge Alert");
		expect(emailParams.text).toContain("Resolved manually");
		expect(generateAckTokenMock).not.toHaveBeenCalled();
	});

	test("sendNotification maps critical Pushover alerts to emergency priority", async () => {
		const { sendNotification } = await import("./send");

		await sendNotification({
			alertId: "alert-1",
			userId: "user-1",
			channel: "pushover",
			destination: JSON.stringify({
				appToken: "a".repeat(30),
				userKey: "u".repeat(30),
			}),
			tier: "critical",
		});

		expect(sendPushoverMessageMock).toHaveBeenCalledWith(
			expect.objectContaining({
				appToken: "a".repeat(30),
				userKey: "u".repeat(30),
				priority: 2,
				url: "http://localhost:3000/api/alerts/alert-1/acknowledge?token=ack-token",
				urlTitle: "Acknowledge in NearIRM",
				tags: "alert-1",
			}),
		);
		expect(dbMock.notificationDelivery.update).toHaveBeenLastCalledWith(
			expect.objectContaining({
				data: expect.objectContaining({
					providerMessageId: "receipt-1",
				}),
			}),
		);
	});

	test("sendNotification maps resolved Pushover alerts to normal priority", async () => {
		const { sendNotification } = await import("./send");

		await sendNotification({
			alertId: "alert-1",
			userId: "user-1",
			channel: "pushover",
			destination: JSON.stringify({
				appToken: "a".repeat(30),
				userKey: "u".repeat(30),
			}),
			tier: "standard",
			notificationType: "resolved",
			resolutionSource: "external",
		});

		expect(sendPushoverMessageMock).toHaveBeenCalledWith(
			expect.objectContaining({
				title: "[RESOLVED] CPU High",
				priority: 0,
			}),
		);
		expect(generateAckTokenMock).not.toHaveBeenCalled();
	});

	test("sendResolveNotification enqueues distinct successful recipients with resolution metadata", async () => {
		dbMock.notificationDelivery.findMany.mockResolvedValue([
			{
				userId: "user-1",
				channel: "email",
				destination: "oncall@example.com",
			},
			{
				userId: "user-2",
				channel: "slack",
				destination: "https://hooks.slack.test/abc",
			},
		]);

		const { sendResolveNotification } = await import("./send");

		await sendResolveNotification({
			alertId: "alert-1",
			source: "external",
			userId: "resolver-2",
		});

		expect(dbMock.notificationDelivery.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: expect.objectContaining({
					alertId: "alert-1",
					deliveryStatus: { in: ["sent", "delivered"] },
				}),
				distinct: ["userId", "channel", "destination"],
			}),
		);
		expect(queueAddMock).toHaveBeenCalledTimes(2);
		expect(queueAddMock).toHaveBeenNthCalledWith(
			1,
			"send-notification",
			expect.objectContaining({
				alertId: "alert-1",
				userId: "user-1",
				channel: "email",
				destination: "oncall@example.com",
				notificationType: "resolved",
				resolutionSource: "external",
				resolvedByUserId: "resolver-2",
			}),
		);
		expect(queueAddMock).toHaveBeenNthCalledWith(
			2,
			"send-notification",
			expect.objectContaining({
				alertId: "alert-1",
				userId: "user-2",
				channel: "slack",
				destination: "https://hooks.slack.test/abc",
				notificationType: "resolved",
				resolutionSource: "external",
				resolvedByUserId: "resolver-2",
			}),
		);
	});
});
