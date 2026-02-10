/**
 * Grafana webhook integration E2E tests.
 *
 * Tests webhook-to-UI alert ingestion flow:
 * 1. Webhook endpoint receives Grafana payload
 * 2. BullMQ worker processes alert job
 * 3. Alert appears in database
 * 4. Alert is visible in UI
 */

import { and, eq } from "drizzle-orm";
import { alerts } from "../../../../src/server/db/schema/alerts";
import { expect, test } from "../../../fixtures/org-context";
import { getTestDb } from "../../../utils/db-helpers";
import { pollDatabase, waitForAlertStatus } from "../../../utils/job-helpers";
import {
	createGrafanaPayload,
	createTestIntegration,
	sendWebhook,
} from "../../../utils/webhook-helpers";

test.describe("Grafana Webhook Ingestion", () => {
	test("Grafana webhook creates alert visible in alert list UI", async ({
		page,
		testId,
		orgContext,
	}) => {
		// Create a Grafana integration for this test
		const integration = await createTestIntegration(
			orgContext.orgId,
			"grafana",
		);

		// Build a Grafana firing alert payload
		const alertname = `HighCPU-${testId}`;
		const payload = createGrafanaPayload({
			alertname,
			severity: "critical",
			status: "firing",
			labels: { instance: "web-01", job: "api" },
			annotations: { summary: "CPU above 90%" },
		});

		// Send webhook
		const response = await sendWebhook(
			integration.webhookUrl,
			integration.apiKey,
			payload,
		);
		expect(response.status).toBe(202);

		// Poll database for alert creation (15-second timeout for worker processing)
		const db = await getTestDb();
		const alert = await pollDatabase(
			async () => {
				const results = await db
					.select()
					.from(alerts)
					.where(
						and(
							eq(alerts.alertname, alertname),
							eq(alerts.organizationId, orgContext.orgId),
						),
					);
				return results[0] ?? null;
			},
			{ timeout: 15000, label: `alert ${alertname}` },
		);

		// Verify alert properties
		expect(alert.severity).toBe("critical");
		expect(alert.state).toBe("firing");
		expect(alert.source).toBe("grafana");
		expect(alert.labels).toMatchObject({
			alertname,
			severity: "critical",
			instance: "web-01",
			job: "api",
		});
		expect(alert.annotations).toMatchObject({ summary: "CPU above 90%" });

		// Navigate to alert list and verify UI shows the alert
		await page.goto("/dashboard/alerts");
		await page.waitForLoadState("networkidle");

		// Verify alert appears in list (use .first() for strict mode compliance)
		await expect(page.getByText(alertname).first()).toBeVisible();

		// Click alert row to view detail page
		await page.getByText(alertname).first().click();
		await page.waitForLoadState("networkidle");

		// Verify annotation summary is visible on detail page
		await expect(page.getByText("CPU above 90%").first()).toBeVisible();
	});

	test("Grafana resolved webhook updates existing alert state", async ({
		page,
		testId,
		orgContext,
	}) => {
		// Create integration
		const integration = await createTestIntegration(
			orgContext.orgId,
			"grafana",
		);

		const alertname = `NetworkDown-${testId}`;
		const firingPayload = createGrafanaPayload({
			alertname,
			severity: "high",
			status: "firing",
			labels: { service: "database" },
			annotations: { description: "Network connectivity lost" },
		});

		// Send firing webhook
		const firingResponse = await sendWebhook(
			integration.webhookUrl,
			integration.apiKey,
			firingPayload,
		);
		expect(firingResponse.status).toBe(202);

		// Poll for alert creation
		const db = await getTestDb();
		const firingAlert = await pollDatabase(
			async () => {
				const results = await db
					.select()
					.from(alerts)
					.where(
						and(
							eq(alerts.alertname, alertname),
							eq(alerts.organizationId, orgContext.orgId),
						),
					);
				return results[0] ?? null;
			},
			{ timeout: 15000, label: `firing alert ${alertname}` },
		);

		expect(firingAlert.state).toBe("firing");

		// Send resolved webhook with same alertname/fingerprint
		const resolvedPayload = createGrafanaPayload({
			alertname,
			severity: "high",
			status: "resolved",
			labels: { service: "database" },
			annotations: { description: "Network connectivity restored" },
		});

		const resolvedResponse = await sendWebhook(
			integration.webhookUrl,
			integration.apiKey,
			resolvedPayload,
		);
		expect(resolvedResponse.status).toBe(202);

		// Poll for state update to resolved
		const resolvedAlert = await waitForAlertStatus(firingAlert.id, "resolved", {
			timeout: 15000,
		});

		expect(resolvedAlert.state).toBe("resolved");
		expect(resolvedAlert.resolvedAt).not.toBeNull();

		// Navigate to detail page to verify resolved state in UI
		await page.goto(`/dashboard/alerts/${firingAlert.id}`);
		await page.waitForLoadState("networkidle");

		// Verify resolved status badge is visible
		await expect(
			page.getByText("Resolved", { exact: false }).first(),
		).toBeVisible();
	});
});
