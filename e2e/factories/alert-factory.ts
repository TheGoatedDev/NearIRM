import { createId } from "@paralleldrive/cuid2";
import { alertAuditLog, alerts } from "../../src/server/db/schema/alerts";
import { integrations } from "../../src/server/db/schema/integrations";
import { getTestDb } from "../utils/db-helpers";

export interface AlertData {
	id: string;
	organizationId: string;
	integrationId: string;
	incidentKey: string;
	alertname: string;
	severity: "critical" | "high" | "medium" | "low" | "info";
	state: "firing" | "acknowledged" | "resolved";
	labels: Record<string, string>;
	source: string;
	firstSeenAt: Date;
	lastSeenAt: Date;
}

export function generateAlertData(
	orgId: string,
	integrationId: string,
	overrides?: Partial<AlertData>,
): typeof alerts.$inferInsert {
	return {
		id: createId(),
		organizationId: orgId,
		integrationId: integrationId,
		incidentKey: `test-incident-${createId()}`,
		alertname: overrides?.alertname ?? `Test Alert ${createId().slice(0, 6)}`,
		severity: overrides?.severity ?? "high",
		state: overrides?.state ?? "firing",
		labels: overrides?.labels ?? {
			service: "test-service",
			environment: "test",
		},
		source: overrides?.source ?? "generic",
		firstSeenAt: overrides?.firstSeenAt ?? new Date(),
		lastSeenAt: overrides?.lastSeenAt ?? new Date(),
	};
}

export async function seedAlertTestData(orgId: string, testId: string) {
	const db = await getTestDb();

	// Create an integration for the alerts
	const integrationId = createId();
	await db.insert(integrations).values({
		id: integrationId,
		organizationId: orgId,
		name: `Test Integration ${testId}`,
		type: "generic",
		apiKeyHash: createId(),
		apiKeyPrefix: createId().slice(0, 8),
		isEnabled: true,
	});

	// Create three alerts with different states
	const firingAlert = generateAlertData(orgId, integrationId, {
		state: "firing",
		alertname: `Firing Alert ${testId}`,
		severity: "critical",
	});

	const ackedAlert = generateAlertData(orgId, integrationId, {
		state: "acknowledged",
		alertname: `Acked Alert ${testId}`,
		severity: "high",
	});

	const resolvedAlert = generateAlertData(orgId, integrationId, {
		state: "resolved",
		alertname: `Resolved Alert ${testId}`,
		severity: "low",
	});

	// Insert all three alerts
	await db.insert(alerts).values([firingAlert, ackedAlert, resolvedAlert]);

	// Create audit log entries for each alert
	await db.insert(alertAuditLog).values([
		{
			id: createId(),
			alertId: firingAlert.id,
			action: "alert.created",
			createdAt: new Date(),
		},
		{
			id: createId(),
			alertId: ackedAlert.id,
			action: "alert.created",
			createdAt: new Date(),
		},
		{
			id: createId(),
			alertId: resolvedAlert.id,
			action: "alert.created",
			createdAt: new Date(),
		},
	]);

	return {
		integrationId,
		alerts: [firingAlert, ackedAlert, resolvedAlert],
	};
}
