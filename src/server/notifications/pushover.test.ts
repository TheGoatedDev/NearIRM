import { beforeEach, describe, expect, test, vi } from "vitest";

const dbMock = {
	notificationDelivery: {
		findMany: vi.fn(async () => []),
	},
};

vi.mock("@/server/db", () => ({
	db: dbMock,
}));

describe("Pushover notification client", () => {
	beforeEach(() => {
		vi.restoreAllMocks();
		dbMock.notificationDelivery.findMany.mockResolvedValue([]);
	});

	test("sendPushoverMessage includes emergency retry fields for priority 2", async () => {
		const fetchMock = vi.fn(async () =>
			Response.json({ status: 1, request: "req-1", receipt: "receipt-1" }),
		);
		vi.stubGlobal("fetch", fetchMock);

		const { sendPushoverMessage } = await import("./pushover");

		const result = await sendPushoverMessage({
			appToken: "a".repeat(30),
			userKey: "u".repeat(30),
			title: "CPU High",
			message: "CPU is high",
			priority: 2,
			url: "https://example.com/ack",
			urlTitle: "Acknowledge in NearIRM",
			tags: "alert-1",
		});

		expect(result.receipt).toBe("receipt-1");
		expect(fetchMock).toHaveBeenCalledWith(
			"https://api.pushover.net/1/messages.json",
			expect.objectContaining({
				method: "POST",
				body: JSON.stringify({
					token: "a".repeat(30),
					user: "u".repeat(30),
					title: "CPU High",
					message: "CPU is high",
					priority: 2,
					url: "https://example.com/ack",
					url_title: "Acknowledge in NearIRM",
					retry: 60,
					expire: 1800,
					tags: "alert-1",
				}),
			}),
		);
	});

	test("validatePushoverUser throws API error details", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () =>
				Response.json(
					{ status: 0, errors: ["user identifier is invalid"] },
					{ status: 400 },
				),
			),
		);

		const { validatePushoverUser } = await import("./pushover");

		await expect(
			validatePushoverUser({
				appToken: "a".repeat(30),
				userKey: "u".repeat(30),
			}),
		).rejects.toThrow("user identifier is invalid");
	});

	test("cancelAlertPushoverRetries cancels critical receipts only", async () => {
		const fetchMock = vi.fn(async () => Response.json({ status: 1 }));
		vi.stubGlobal("fetch", fetchMock);
		dbMock.notificationDelivery.findMany.mockResolvedValue([
			{
				id: "delivery-1",
				destination: JSON.stringify({
					appToken: "a".repeat(30),
					userKey: "u".repeat(30),
				}),
				providerMessageId: "r".repeat(30),
			},
		]);

		const { cancelAlertPushoverRetries } = await import("./pushover");

		await cancelAlertPushoverRetries("alert-1");

		expect(dbMock.notificationDelivery.findMany).toHaveBeenCalledWith(
			expect.objectContaining({
				where: expect.objectContaining({
					alertId: "alert-1",
					channel: "pushover",
					tier: "critical",
				}),
			}),
		);
		expect(fetchMock).toHaveBeenCalledWith(
			`https://api.pushover.net/1/receipts/${"r".repeat(30)}/cancel.json`,
			expect.any(Object),
		);
	});
});
