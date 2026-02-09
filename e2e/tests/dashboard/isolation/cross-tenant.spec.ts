/**
 * Cross-tenant data isolation tests.
 *
 * Verifies that organization A's users cannot see organization B's data,
 * and vice versa. This is a security-critical guarantee for multi-tenant
 * applications.
 *
 * Tests cover: alerts, teams, and notification policies.
 */

import { createId } from "@paralleldrive/cuid2";
import { test, expect } from "../../../fixtures/multi-org";
import { getTestDb } from "../../../utils/db-helpers";
import { alerts } from "../../../../src/server/db/schema/alerts";
import { integrations } from "../../../../src/server/db/schema/integrations";
import { notificationPolicies } from "../../../../src/server/db/schema/policies";
import { teams } from "../../../../src/server/db/schema/teams";

test.describe("Cross-Tenant Data Isolation", () => {
	test("org A user cannot see org B alerts", async ({ orgA, orgB }) => {
		const db = await getTestDb();

		// Generate unique identifiers to prevent collision with other tests
		const testSuffix = `${Date.now()}`;

		// Create an integration in org B's context
		const integrationB = createId();
		await db.insert(integrations).values({
			id: integrationB,
			organizationId: orgB.orgId,
			name: `Integration B ${testSuffix}`,
			type: "generic",
			apiKeyHash: createId(),
			apiKeyPrefix: createId().slice(0, 8),
			isEnabled: true,
		});

		// Create an alert in org B
		const alertBName = `SecretAlert-B-${testSuffix}`;
		await db.insert(alerts).values({
			id: createId(),
			organizationId: orgB.orgId,
			integrationId: integrationB,
			incidentKey: `incident-b-${testSuffix}`,
			alertname: alertBName,
			severity: "critical",
			state: "firing",
			labels: { test: "org-b" },
			source: "generic",
			firstSeenAt: new Date(),
			lastSeenAt: new Date(),
		});

		// Create an integration in org A's context
		const integrationA = createId();
		await db.insert(integrations).values({
			id: integrationA,
			organizationId: orgA.orgId,
			name: `Integration A ${testSuffix}`,
			type: "generic",
			apiKeyHash: createId(),
			apiKeyPrefix: createId().slice(0, 8),
			isEnabled: true,
		});

		// Create an alert in org A
		const alertAName = `PublicAlert-A-${testSuffix}`;
		await db.insert(alerts).values({
			id: createId(),
			organizationId: orgA.orgId,
			integrationId: integrationA,
			incidentKey: `incident-a-${testSuffix}`,
			alertname: alertAName,
			severity: "critical",
			state: "firing",
			labels: { test: "org-a" },
			source: "generic",
			firstSeenAt: new Date(),
			lastSeenAt: new Date(),
		});

		// Navigate org A's page to /dashboard/alerts
		await orgA.page.goto("/dashboard/alerts");
		await orgA.page.waitForLoadState("networkidle");

		// Verify org A's alert IS visible
		await expect(orgA.page.getByText(alertAName).first()).toBeVisible();

		// Verify org B's alert is NOT visible (short timeout to avoid long waits)
		await expect(
			orgA.page.getByText(alertBName),
		).not.toBeVisible({ timeout: 3000 });

		// Navigate org B's page to /dashboard/alerts
		await orgB.page.goto("/dashboard/alerts");
		await orgB.page.waitForLoadState("networkidle");

		// Verify org B's alert IS visible
		await expect(orgB.page.getByText(alertBName).first()).toBeVisible();

		// Verify org A's alert is NOT visible
		await expect(
			orgB.page.getByText(alertAName),
		).not.toBeVisible({ timeout: 3000 });
	});

	test("org A user cannot see org B teams", async ({ orgA, orgB }) => {
		const db = await getTestDb();

		// Generate unique identifiers
		const testSuffix = `${Date.now()}`;

		// Org A already has a team from fixture
		// Create an additional distinctly-named team in org B
		const teamBName = `Secret Team B ${testSuffix}`;
		await db.insert(teams).values({
			id: createId(),
			organizationId: orgB.orgId,
			name: teamBName,
		});

		// Navigate org A's page to /dashboard/teams
		await orgA.page.goto("/dashboard/teams");
		await orgA.page.waitForLoadState("networkidle");

		// Verify org A's team name IS visible
		await expect(orgA.page.getByText(orgA.teamName).first()).toBeVisible();

		// Verify org B's secret team is NOT visible
		await expect(
			orgA.page.getByText(teamBName),
		).not.toBeVisible({ timeout: 3000 });

		// Navigate org B's page to /dashboard/teams
		await orgB.page.goto("/dashboard/teams");
		await orgB.page.waitForLoadState("networkidle");

		// Verify org B's secret team IS visible
		await expect(orgB.page.getByText(teamBName).first()).toBeVisible();

		// Verify org A's team is NOT visible
		await expect(
			orgB.page.getByText(orgA.teamName),
		).not.toBeVisible({ timeout: 3000 });
	});

	test("org A user cannot see org B policies", async ({ orgA, orgB }) => {
		const db = await getTestDb();

		// Generate unique identifiers
		const testSuffix = `${Date.now()}`;

		// Create a notification policy in org B
		const policyBName = `Secret Policy B ${testSuffix}`;
		await db.insert(notificationPolicies).values({
			id: createId(),
			organizationId: orgB.orgId,
			name: policyBName,
			position: 1,
			matchingRules: { severity: ["critical"] },
			isActive: true,
		});

		// Create a policy in org A
		const policyAName = `Public Policy A ${testSuffix}`;
		await db.insert(notificationPolicies).values({
			id: createId(),
			organizationId: orgA.orgId,
			name: policyAName,
			position: 1,
			matchingRules: { severity: ["critical"] },
			isActive: true,
		});

		// Navigate org A's page to /dashboard/policies
		await orgA.page.goto("/dashboard/policies");
		await orgA.page.waitForLoadState("networkidle");

		// Verify org A's policy IS visible
		await expect(orgA.page.getByText(policyAName).first()).toBeVisible();

		// Verify org B's secret policy is NOT visible
		await expect(
			orgA.page.getByText(policyBName),
		).not.toBeVisible({ timeout: 3000 });

		// Navigate org B's page to /dashboard/policies
		await orgB.page.goto("/dashboard/policies");
		await orgB.page.waitForLoadState("networkidle");

		// Verify org B's secret policy IS visible
		await expect(orgB.page.getByText(policyBName).first()).toBeVisible();

		// Verify org A's policy is NOT visible
		await expect(
			orgB.page.getByText(policyAName),
		).not.toBeVisible({ timeout: 3000 });
	});
});
