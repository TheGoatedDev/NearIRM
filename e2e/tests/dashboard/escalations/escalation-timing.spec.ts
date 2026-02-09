/**
 * Escalation Timing Progression E2E Tests
 *
 * Validates that escalation steps fire sequentially after configured timeouts.
 * Tests the full async pipeline: webhook -> alert worker -> policy match -> escalation worker -> notification worker.
 */

import { expect, test } from "../../../fixtures/org-context";
import {
	countNotificationDeliveries,
	createEscalationPolicy,
	waitForEscalationStep,
} from "../../../utils/escalation-helpers";
import {
	createGrafanaPayload,
	createTestIntegration,
	sendWebhook,
} from "../../../utils/webhook-helpers";
import { pollDatabase } from "../../../utils/job-helpers";
import { getTestDb } from "../../../utils/db-helpers";
import { alerts } from "../../../../src/server/db/schema/alerts";
import { notificationPolicies } from "../../../../src/server/db/schema/policies";
import { eq } from "drizzle-orm";

test.describe("Escalation Timing", () => {
	// Longer timeout for tests that wait for BullMQ delayed jobs
	test.describe.configure({ timeout: 120_000 });

	test("escalation step 1 executes immediately when alert matches policy", async ({
		page,
		orgContext,
		testId,
	}) => {
		// Create 2-step escalation policy targeting orgContext.teamId
		const policyId = await createEscalationPolicy(
			orgContext.orgId,
			orgContext.teamId,
			[
				{ stepNumber: 1, timeoutMinutes: 1, notificationTier: "important" },
				{ stepNumber: 2, timeoutMinutes: 1, notificationTier: "critical" },
			],
		);

		// Verify policy was created
		const db = await getTestDb();
		const policyCheck = await db
			.select()
			.from(notificationPolicies)
			.where(eq(notificationPolicies.id, policyId))
			.limit(1);
		expect(policyCheck[0]).toBeTruthy();
		expect(policyCheck[0].organizationId).toBe(orgContext.orgId);

		// Create integration and send critical webhook (matches policy)
		const { webhookUrl, apiKey } = await createTestIntegration(
			orgContext.orgId,
			"grafana",
		);

		const payload = createGrafanaPayload({
			alertname: `escalation-test-${testId}`,
			severity: "critical",
			status: "firing",
			annotations: { summary: "Escalation timing test step 1" },
		});

		const response = await sendWebhook(webhookUrl, apiKey, payload);
		expect(response.status).toBe(202);

		// Poll for alert creation
		const alert = await pollDatabase(
			async () => {
				const foundAlerts = await db
					.select()
					.from(alerts)
					.where(eq(alerts.alertname, `escalation-test-${testId}`))
					.limit(1);
				return foundAlerts[0] ?? null;
			},
			{ timeout: 15000, label: `alert creation for ${testId}` },
		);

		expect(alert).toBeTruthy();
		expect(alert.severity).toBe("critical");

		// Poll for step 1 execution (should happen immediately during alert ingestion)
		const escalation = await waitForEscalationStep(alert.id, 1, {
			timeout: 15000,
		});

		expect(escalation).toBeTruthy();
		expect(escalation.escalationStatus).toBe("active");
		expect(escalation.currentStepNumber).toBe(1);
		expect(escalation.policyId).toBe(policyId);

		// Verify notification delivery exists for step 1
		const deliveryCount = await countNotificationDeliveries(alert.id);
		expect(deliveryCount).toBeGreaterThanOrEqual(1);

		// Navigate to dashboard and verify alert is visible
		await page.goto("/dashboard/alerts");
		await expect(
			page.getByText(`escalation-test-${testId}`).first(),
		).toBeVisible();
	});

	test("escalation progresses to step 2 after timeout", async ({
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
			alertname: `escalation-step2-${testId}`,
			severity: "critical",
			status: "firing",
			annotations: { summary: "Escalation step 2 progression test" },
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
					.where(eq(alerts.alertname, `escalation-step2-${testId}`))
					.limit(1);
				return foundAlerts[0] ?? null;
			},
			{ timeout: 15000, label: `alert creation for ${testId}` },
		);

		expect(alert).toBeTruthy();

		// Wait for step 1 to execute
		await waitForEscalationStep(alert.id, 1, { timeout: 15000 });

		// Record delivery count after step 1
		const countAfterStep1 = await countNotificationDeliveries(alert.id);
		expect(countAfterStep1).toBeGreaterThanOrEqual(1);

		// Wait for step 2 to execute (90-second timeout allows for 60-second BullMQ delay + processing)
		const escalationAfterStep2 = await waitForEscalationStep(alert.id, 2, {
			timeout: 90_000,
		});

		expect(escalationAfterStep2).toBeTruthy();
		expect(escalationAfterStep2.currentStepNumber).toBe(2);
		expect(escalationAfterStep2.escalationStatus).toBe("exhausted"); // No step 3, so marked exhausted

		// Verify notification count increased (at least 2 deliveries now)
		const countAfterStep2 = await countNotificationDeliveries(alert.id);
		expect(countAfterStep2).toBeGreaterThan(countAfterStep1);
		expect(countAfterStep2).toBeGreaterThanOrEqual(2);

		// Navigate to alert detail page to verify state
		await page.goto(`/dashboard/alerts/${alert.id}`);
		await expect(page.getByText("Firing").first()).toBeVisible();
	});
});
