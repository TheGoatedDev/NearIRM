/**
 * Generic webhook integration E2E tests.
 *
 * Tests webhook-to-UI alert ingestion flow for generic webhooks:
 * 1. Webhook endpoint receives generic payload
 * 2. BullMQ worker processes alert job
 * 3. Alert appears in database
 * 4. Alert is visible in UI
 */

import { and, eq } from "drizzle-orm";
import { alerts } from "../../../../src/server/db/schema/alerts";
import { expect, test } from "../../../fixtures/org-context";
import { getTestDb } from "../../../utils/db-helpers";
import { pollDatabase } from "../../../utils/job-helpers";
import {
	createGenericPayload,
	createTestIntegration,
	sendWebhook,
} from "../../../utils/webhook-helpers";

test.describe("Generic Webhook Ingestion", () => {
	test("Generic webhook creates alert visible in alert list UI", async ({
		page,
		testId,
		orgContext,
	}) => {
		// Create a generic integration for this test
		const integration = await createTestIntegration(
			orgContext.orgId,
			"generic",
		);

		// Build a generic firing alert payload
		const alertname = `DiskFull-${testId}`;
		const payload = createGenericPayload({
			alertname,
			severity: "high",
			status: "firing",
			labels: { host: "db-01", disk: "/data" },
			annotations: { runbook: "https://wiki.example.com/disk-full" },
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
		expect(alert.severity).toBe("high");
		expect(alert.state).toBe("firing");
		expect(alert.source).toBe("generic");
		expect(alert.labels).toMatchObject({
			host: "db-01",
			disk: "/data",
		});
		expect(alert.annotations).toMatchObject({
			runbook: "https://wiki.example.com/disk-full",
		});

		// Navigate to alert list and verify UI shows the alert
		await page.goto("/dashboard/alerts");
		await page.waitForLoadState("networkidle");

		// Verify alert appears in list (use .first() for strict mode compliance)
		await expect(page.getByText(alertname).first()).toBeVisible();

		// Click alert row to view detail page
		await page.getByText(alertname).first().click();
		await page.waitForLoadState("networkidle");

		// Verify runbook annotation is visible on detail page
		await expect(
			page.getByText("https://wiki.example.com/disk-full").first(),
		).toBeVisible();
	});

	test("Generic webhook with minimal payload uses defaults", async ({
		page,
		testId,
		orgContext,
	}) => {
		// Create integration
		const integration = await createTestIntegration(
			orgContext.orgId,
			"generic",
		);

		const alertname = `MinimalAlert-${testId}`;

		// Send webhook with only required field (alertname)
		const payload = createGenericPayload({
			alertname,
		});

		const response = await sendWebhook(
			integration.webhookUrl,
			integration.apiKey,
			payload,
		);
		expect(response.status).toBe(202);

		// Poll for alert creation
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
			{ timeout: 15000, label: `minimal alert ${alertname}` },
		);

		// Verify defaults were applied
		expect(alert.state).toBe("firing"); // Default status
		expect(alert.source).toBe("generic");
		expect(alert.alertname).toBe(alertname);

		// Navigate to alert list and verify it appears
		await page.goto("/dashboard/alerts");
		await page.waitForLoadState("networkidle");

		await expect(page.getByText(alertname).first()).toBeVisible();
	});
});
