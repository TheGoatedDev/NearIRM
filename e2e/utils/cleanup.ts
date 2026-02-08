/**
 * Comprehensive database cleanup for E2E tests.
 *
 * This utility deletes ALL test data from the database in FK-safe order
 * (children first, parents last) to prevent constraint violations.
 *
 * Strategy: Find test users by email pattern (*@e2e-test.local), find
 * their organizations, then cascade delete everything in correct order.
 *
 * Covers all 28 tables across all schema modules:
 * - BetterAuth (7): user, session, account, verification, organization, member, invitation, subscription
 * - Alerts (3): alerts, alertAuditLog, acknowledgmentTokens
 * - Teams (3): teams, teamMembers, teamAuditLog
 * - Policies (4): notificationPolicies, policyEscalationSteps, alertEscalations, suppressionWindows
 * - Schedules (4): schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides
 * - Integrations (1): integrations
 * - Notifications (3): notificationTargets, alertDeliveries, notificationDeliveries
 * - Preferences (2): userNotificationPreferences, whatsappVerificationCodes
 * - Tokens (1): acknowledgmentTokens
 */

import { like, inArray, eq } from "drizzle-orm";
import { getTestDb } from "./db-helpers";

// BetterAuth schema
import {
	user,
	session,
	account,
	verification,
	organization,
	member,
	invitation,
	subscription,
} from "../../src/server/db/schema/better-auth";

// Alert schema
import { alerts, alertAuditLog } from "../../src/server/db/schema/alerts";

// Team schema
import {
	teams,
	teamMembers,
	teamAuditLog,
} from "../../src/server/db/schema/teams";

// Policy schema
import {
	notificationPolicies,
	policyEscalationSteps,
	alertEscalations,
	suppressionWindows,
} from "../../src/server/db/schema/policies";

// Schedule schema
import {
	schedules,
	scheduleLayers,
	scheduleLayerTeams,
	scheduleOverrides,
} from "../../src/server/db/schema/schedules";

// Integration schema
import { integrations } from "../../src/server/db/schema/integrations";

// Notification schema
import {
	notificationTargets,
	alertDeliveries,
	notificationDeliveries,
} from "../../src/server/db/schema/notifications";

// Preference schema
import {
	userNotificationPreferences,
	whatsappVerificationCodes,
} from "../../src/server/db/schema/preferences";

// Token schema
import { acknowledgmentTokens } from "../../src/server/db/schema/tokens";

/**
 * Clean up ALL test data created by E2E tests.
 *
 * Deletes in FK-safe order (leaves first, roots last) to prevent
 * constraint violations. Handles empty arrays gracefully.
 *
 * @param testEmailPattern - SQL LIKE pattern to match test user emails (default: '%@e2e-test.local')
 */
export async function cleanupTestData(
	testEmailPattern = "%@e2e-test.local",
): Promise<void> {
	const db = await getTestDb();

	try {
		// === STEP 1: Find test users ===
		const testUsers = await db
			.select({ id: user.id })
			.from(user)
			.where(like(user.email, testEmailPattern));

		if (testUsers.length === 0) {
			// No test data to clean up
			return;
		}

		const userIds = testUsers.map((u) => u.id);

		// === STEP 2: Find test organizations ===
		const testOrgRecords = await db
			.select({ id: member.organizationId })
			.from(member)
			.where(inArray(member.userId, userIds));

		const orgIds = [...new Set(testOrgRecords.map((o) => o.id))];

		// === TIER 1: Deepest leaves (no children reference them) ===

		if (orgIds.length > 0) {
			// Get alert IDs for acknowledgment tokens and deliveries
			const testAlerts = await db
				.select({ id: alerts.id })
				.from(alerts)
				.where(inArray(alerts.organizationId, orgIds));
			const alertIds = testAlerts.map((a) => a.id);

			if (alertIds.length > 0) {
				// Delete acknowledgment tokens (FK: alerts)
				await db
					.delete(acknowledgmentTokens)
					.where(inArray(acknowledgmentTokens.alertId, alertIds));

				// Delete notification deliveries (FK: alerts, alertEscalations, user)
				await db
					.delete(notificationDeliveries)
					.where(inArray(notificationDeliveries.alertId, alertIds));

				// Delete alert deliveries (FK: alerts, notificationTargets, organization)
				await db
					.delete(alertDeliveries)
					.where(inArray(alertDeliveries.alertId, alertIds));

				// Delete alert audit log (FK: alerts, user)
				await db
					.delete(alertAuditLog)
					.where(inArray(alertAuditLog.alertId, alertIds));
			}

			// Get team IDs for team audit log
			const testTeams = await db
				.select({ id: teams.id })
				.from(teams)
				.where(inArray(teams.organizationId, orgIds));
			const teamIds = testTeams.map((t) => t.id);

			if (teamIds.length > 0) {
				// Delete team audit log (FK: teams, user)
				await db
					.delete(teamAuditLog)
					.where(inArray(teamAuditLog.teamId, teamIds));

				// Get schedule layer IDs for scheduleLayerTeams
				const testSchedules = await db
					.select({ id: schedules.id })
					.from(schedules)
					.where(inArray(schedules.organizationId, orgIds));
				const scheduleIds = testSchedules.map((s) => s.id);

				if (scheduleIds.length > 0) {
					const testLayers = await db
						.select({ id: scheduleLayers.id })
						.from(scheduleLayers)
						.where(inArray(scheduleLayers.scheduleId, scheduleIds));
					const layerIds = testLayers.map((l) => l.id);

					if (layerIds.length > 0) {
						// Delete scheduleLayerTeams (FK: scheduleLayers, teams)
						await db
							.delete(scheduleLayerTeams)
							.where(inArray(scheduleLayerTeams.layerId, layerIds));
					}
				}
			}

			// Delete whatsapp verification codes (FK: user, organization)
			await db
				.delete(whatsappVerificationCodes)
				.where(inArray(whatsappVerificationCodes.userId, userIds));
		}

		// === TIER 2: Mid-level (children from Tier 1 already deleted) ===

		if (orgIds.length > 0) {
			// Get alert IDs again for escalations
			const testAlerts = await db
				.select({ id: alerts.id })
				.from(alerts)
				.where(inArray(alerts.organizationId, orgIds));
			const alertIds = testAlerts.map((a) => a.id);

			if (alertIds.length > 0) {
				// Delete alert escalations (FK: alerts, notificationPolicies, user)
				await db
					.delete(alertEscalations)
					.where(inArray(alertEscalations.alertId, alertIds));
			}

			// Get schedule IDs for overrides and layers
			const testSchedules = await db
				.select({ id: schedules.id })
				.from(schedules)
				.where(inArray(schedules.organizationId, orgIds));
			const scheduleIds = testSchedules.map((s) => s.id);

			if (scheduleIds.length > 0) {
				// Delete schedule overrides (FK: schedules, teams, user)
				await db
					.delete(scheduleOverrides)
					.where(inArray(scheduleOverrides.scheduleId, scheduleIds));

				// Delete schedule layers (FK: schedules)
				await db
					.delete(scheduleLayers)
					.where(inArray(scheduleLayers.scheduleId, scheduleIds));
			}

			// Get policy IDs for escalation steps
			const testPolicies = await db
				.select({ id: notificationPolicies.id })
				.from(notificationPolicies)
				.where(inArray(notificationPolicies.organizationId, orgIds));
			const policyIds = testPolicies.map((p) => p.id);

			if (policyIds.length > 0) {
				// Delete policy escalation steps (FK: notificationPolicies, teams, schedules, user)
				await db
					.delete(policyEscalationSteps)
					.where(inArray(policyEscalationSteps.policyId, policyIds));
			}

			// Delete notification targets (FK: organization, user)
			await db
				.delete(notificationTargets)
				.where(inArray(notificationTargets.organizationId, orgIds));

			// Delete user notification preferences (FK: user, organization)
			await db
				.delete(userNotificationPreferences)
				.where(inArray(userNotificationPreferences.organizationId, orgIds));
		}

		// === TIER 3: Domain parents ===

		if (orgIds.length > 0) {
			// Delete alerts (FK: organization, integrations, user)
			await db.delete(alerts).where(inArray(alerts.organizationId, orgIds));

			// Delete notification policies (FK: organization)
			await db
				.delete(notificationPolicies)
				.where(inArray(notificationPolicies.organizationId, orgIds));

			// Delete suppression windows (FK: organization, user)
			await db
				.delete(suppressionWindows)
				.where(inArray(suppressionWindows.organizationId, orgIds));

			// Delete schedules (FK: organization)
			await db
				.delete(schedules)
				.where(inArray(schedules.organizationId, orgIds));

			// Delete team members (FK: teams, user)
			const testTeams = await db
				.select({ id: teams.id })
				.from(teams)
				.where(inArray(teams.organizationId, orgIds));
			const teamIds = testTeams.map((t) => t.id);

			if (teamIds.length > 0) {
				await db
					.delete(teamMembers)
					.where(inArray(teamMembers.teamId, teamIds));
			}

			// Delete teams (FK: organization)
			await db.delete(teams).where(inArray(teams.organizationId, orgIds));

			// Delete integrations (FK: organization)
			await db
				.delete(integrations)
				.where(inArray(integrations.organizationId, orgIds));
		}

		// === TIER 4: BetterAuth tables ===

		if (orgIds.length > 0) {
			// Delete invitations (FK: organization, user)
			await db
				.delete(invitation)
				.where(inArray(invitation.organizationId, orgIds));

			// Delete members (FK: organization, user)
			await db.delete(member).where(inArray(member.organizationId, orgIds));

			// Delete subscriptions (no FK constraint, but references organization.id via referenceId)
			await db
				.delete(subscription)
				.where(inArray(subscription.referenceId, orgIds));
		}

		// Delete verification tokens for test users
		// Multiple patterns: email-based, userId-based
		await db.delete(verification).where(like(verification.value, testEmailPattern));
		for (const uid of userIds) {
			await db.delete(verification).where(eq(verification.value, uid));
		}

		// Delete sessions (FK: user)
		await db.delete(session).where(inArray(session.userId, userIds));

		// Delete accounts (FK: user)
		await db.delete(account).where(inArray(account.userId, userIds));

		// === TIER 5: Roots ===

		if (orgIds.length > 0) {
			// Delete organizations
			await db
				.delete(organization)
				.where(inArray(organization.id, orgIds));
		}

		// Delete users (final step)
		await db.delete(user).where(inArray(user.id, userIds));
	} catch (error) {
		console.error("Error during test data cleanup:", error);
		// Re-throw to ensure cleanup failures are visible
		throw error;
	}
}
