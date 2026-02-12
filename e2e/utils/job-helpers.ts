/**
 * Database polling utilities for BullMQ job verification in E2E tests.
 */

import { getTestPrisma } from "./db-helpers";

interface PollOptions {
	timeout?: number; // Max wait in ms (default: 10000)
	interval?: number; // Poll interval in ms (default: 200)
	label?: string; // Description for error messages
}

/**
 * Generic database polling utility that checks repeatedly until condition is met or timeout expires.
 */
export async function pollDatabase<T>(
	checkFn: () => Promise<T | null>,
	options?: PollOptions,
): Promise<T> {
	const timeout = options?.timeout ?? 10000;
	const interval = options?.interval ?? 200;
	const label = options?.label ?? "condition";

	const startTime = Date.now();

	while (true) {
		const result = await checkFn();

		if (result !== null) {
			return result;
		}

		const elapsed = Date.now() - startTime;

		if (elapsed >= timeout) {
			throw new Error(
				`Timeout waiting for ${label} after ${elapsed}ms (timeout: ${timeout}ms)`,
			);
		}

		await new Promise((resolve) => setTimeout(resolve, interval));
	}
}

/**
 * Wait for a notification delivery to reach 'sent' status.
 */
export async function waitForNotificationDelivery(
	alertId: string,
	options?: PollOptions,
) {
	const prisma = await getTestPrisma();

	return pollDatabase(
		async () => {
			const deliveries = await prisma.notificationDelivery.findMany({
				where: { alertId },
			});

			const sent = deliveries.find((d) => d.status === "sent");
			return sent ?? null;
		},
		{
			...options,
			label: options?.label ?? `notification delivery for alert ${alertId}`,
		},
	);
}

/**
 * Wait for an alert escalation to be escalated (escalatedAt is not null).
 */
export async function waitForAlertEscalation(
	alertId: string,
	options?: PollOptions,
) {
	const prisma = await getTestPrisma();

	return pollDatabase(
		async () => {
			const escalation = await prisma.alertEscalation.findFirst({
				where: {
					alertId,
					lastEscalatedAt: { not: null },
				},
			});

			return escalation ?? null;
		},
		{
			...options,
			label: options?.label ?? `alert escalation for alert ${alertId}`,
		},
	);
}

/**
 * Wait for an alert to reach a specific status.
 * Note: alerts table uses 'state' column (not 'status') with values: "firing", "acknowledged", "resolved"
 */
export async function waitForAlertStatus(
	alertId: string,
	expectedState: "firing" | "acknowledged" | "resolved",
	options?: PollOptions,
) {
	const prisma = await getTestPrisma();

	return pollDatabase(
		async () => {
			const alert = await prisma.alert.findFirst({
				where: {
					id: alertId,
					state: expectedState,
				},
			});

			return alert ?? null;
		},
		{
			...options,
			label:
				options?.label ?? `alert ${alertId} to reach state '${expectedState}'`,
		},
	);
}
