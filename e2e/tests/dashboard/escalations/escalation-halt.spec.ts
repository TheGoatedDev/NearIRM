/**
 * Escalation Halt on Acknowledgment E2E Tests
 *
 * Validates that acknowledging an alert stops the escalation chain.
 * Tests that no further escalation steps execute after acknowledgment.
 */

import { eq } from "drizzle-orm";
import { alerts } from "../../../../src/server/db/schema/alerts";
import { expect, test } from "../../../fixtures/org-context";
import { getTestDb } from "../../../utils/db-helpers";
import {
	countNotificationDeliveries,
	createEscalationPolicy,
	waitForEscalationStatus,
	waitForEscalationStep,
} from "../../../utils/escalation-helpers";
import { pollDatabase } from "../../../utils/job-helpers";
import {
	createGrafanaPayload,
	createTestIntegration,
	sendWebhook,
} from "../../../utils/webhook-helpers";

test.describe("Escalation Halt on Acknowledgment", () => {
	// Longer timeout for tests that verify no progression over time
	test.describe.configure({ timeout: 120_000 });

	test("acknowledging alert stops escalation and sets status to acknowledged", async ({
		page,
		orgContext,
		testId,
	}) => {
		// Create 2-step escalation policy
		await createEscalationPolicy(orgContext.orgId, orgContext.teamId, [
			{ stepNumber: 1, timeoutMinutes: 1, notificationTier: "important" },
			{ stepNumber: 2, timeoutMinutes: 1, notificationTier: "critical" },
		]);

		// Create integration and send critical webhook
		const { webhookUrl, apiKey } = await createTestIntegration(
			orgContext.orgId,
			"grafana",
		);

		const payload = createGrafanaPayload({
			alertname: `escalation-halt-ack-${testId}`,
			severity: "critical",
			status: "firing",
			annotations: { summary: "Escalation halt acknowledgment test" },
		});

		const response = await sendWebhook(webhookUrl, apiKey, payload);
		expect(response.status).toBe(202);

		// Poll for alert creation
		const db = await getTestDb();
		const alert = await pollDatabase(
			async () => {
				const foundAlerts = await db
					.select()
					.from(alerts)
					.where(eq(alerts.alertname, `escalation-halt-ack-${testId}`))
					.limit(1);
				return foundAlerts[0] ?? null;
			},
			{ timeout: 15000, label: `alert creation for ${testId}` },
		);

		expect(alert).toBeTruthy();

		// Wait for step 1 to execute
		await waitForEscalationStep(alert.id, 1, { timeout: 15000 });

		// Navigate to alert detail page
		await page.goto(`/dashboard/alerts/${alert.id}`);

		// Click the Acknowledge button
		await page
			.getByRole("button", { name: /acknowledge/i })
			.first()
			.click();

		// Wait for UI to show acknowledged state
		await expect(page.getByText(/acknowledged/i).first()).toBeVisible({
			timeout: 10000,
		});

		// Verify escalation status via database
		const escalationAfterAck = await waitForEscalationStatus(
			alert.id,
			"acknowledged",
			{ timeout: 10000 },
		);

		expect(escalationAfterAck).toBeTruthy();
		expect(escalationAfterAck.escalationStatus).toBe("acknowledged");
		expect(escalationAfterAck.acknowledgedBy).toBe(orgContext.userId);
	});

	test("no further escalation steps execute after acknowledgment", async ({
		page,
		orgContext,
		testId,
	}) => {
		// Create 2-step escalation policy with 1-minute timeout
		await createEscalationPolicy(orgContext.orgId, orgContext.teamId, [
			{ stepNumber: 1, timeoutMinutes: 1, notificationTier: "important" },
			{ stepNumber: 2, timeoutMinutes: 1, notificationTier: "critical" },
		]);

		// Create integration and send critical webhook
		const { webhookUrl, apiKey } = await createTestIntegration(
			orgContext.orgId,
			"grafana",
		);

		const payload = createGrafanaPayload({
			alertname: `escalation-halt-no-step2-${testId}`,
			severity: "critical",
			status: "firing",
			annotations: { summary: "No step 2 after acknowledgment test" },
		});

		const response = await sendWebhook(webhookUrl, apiKey, payload);
		expect(response.status).toBe(202);

		// Poll for alert creation
		const db = await getTestDb();
		const alert = await pollDatabase(
			async () => {
				const foundAlerts = await db
					.select()
					.from(alerts)
					.where(eq(alerts.alertname, `escalation-halt-no-step2-${testId}`))
					.limit(1);
				return foundAlerts[0] ?? null;
			},
			{ timeout: 15000, label: `alert creation for ${testId}` },
		);

		expect(alert).toBeTruthy();

		// Wait for step 1 to execute
		const escalationAfterStep1 = await waitForEscalationStep(alert.id, 1, {
			timeout: 15000,
		});
		expect(escalationAfterStep1.currentStepNumber).toBe(1);

		// Navigate to alert detail page and acknowledge
		await page.goto(`/dashboard/alerts/${alert.id}`);
		await page
			.getByRole("button", { name: /acknowledge/i })
			.first()
			.click();

		// Wait for escalation status to be acknowledged
		await waitForEscalationStatus(alert.id, "acknowledged", {
			timeout: 10000,
		});

		// Record notification count after acknowledgment
		const countAfterAck = await countNotificationDeliveries(alert.id);
		expect(countAfterAck).toBeGreaterThanOrEqual(1);

		// Wait 75 seconds (past the 60-second step 2 delay)
		await new Promise((resolve) => setTimeout(resolve, 75_000));

		// Verify notification count has NOT increased
		const countAfterWait = await countNotificationDeliveries(alert.id);
		expect(countAfterWait).toBe(countAfterAck);

		// Verify escalation is still on step 1 (did not progress to step 2)
		const escalationAfterWait = await db
			.select()
			.from(
				await import("../../../../src/server/db/schema/policies").then(
					(m) => m.alertEscalations,
				),
			)
			.where(
				eq(
					(
						await import("../../../../src/server/db/schema/policies").then(
							(m) => m.alertEscalations,
						)
					).alertId,
					alert.id,
				),
			)
			.limit(1);

		const finalEscalation = escalationAfterWait[0];
		expect(finalEscalation).toBeTruthy();
		expect(finalEscalation.currentStepNumber).toBe(1); // Still on step 1, did not progress
		expect(finalEscalation.escalationStatus).toBe("acknowledged");
	});
});
