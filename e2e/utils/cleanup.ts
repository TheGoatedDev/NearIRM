import { logger } from "../../src/lib/logger";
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

import { getTestPrisma } from "./db-helpers";

/**
 * Clean up ALL test data created by E2E tests.
 *
 * Deletes in FK-safe order (leaves first, roots last) to prevent
 * constraint violations. Handles empty arrays gracefully.
 *
 * @param testEmailPattern - Domain suffix to match test user emails (default: '@e2e-test.local')
 */
export async function cleanupTestData(
	testEmailPattern = "@e2e-test.local",
): Promise<void> {
	const prisma = await getTestPrisma();

	try {
		// === STEP 1: Find test users ===
		const testUsers = await prisma.user.findMany({
			where: { email: { endsWith: testEmailPattern } },
			select: { id: true },
		});

		if (testUsers.length === 0) {
			// No test data to clean up
			return;
		}

		const userIds = testUsers.map((u) => u.id);

		// === STEP 2: Find test organizations ===
		const testOrgRecords = await prisma.member.findMany({
			where: { userId: { in: userIds } },
			select: { organizationId: true },
		});

		const orgIds = [...new Set(testOrgRecords.map((o) => o.organizationId))];

		// === TIER 1: Deepest leaves (no children reference them) ===

		if (orgIds.length > 0) {
			// Get alert IDs for acknowledgment tokens and deliveries
			const testAlerts = await prisma.alert.findMany({
				where: { organizationId: { in: orgIds } },
				select: { id: true },
			});
			const alertIds = testAlerts.map((a) => a.id);

			if (alertIds.length > 0) {
				// Delete acknowledgment tokens (FK: alerts)
				await prisma.acknowledgmentToken.deleteMany({
					where: { alertId: { in: alertIds } },
				});

				// Delete notification deliveries (FK: alerts, alertEscalations, user)
				await prisma.notificationDelivery.deleteMany({
					where: { alertId: { in: alertIds } },
				});

				// Delete alert deliveries (FK: alerts, notificationTargets, organization)
				await prisma.alertDelivery.deleteMany({
					where: { alertId: { in: alertIds } },
				});

				// Delete alert audit log (FK: alerts, user)
				await prisma.alertAuditLog.deleteMany({
					where: { alertId: { in: alertIds } },
				});
			}

			// Get team IDs for team audit log
			const testTeams = await prisma.team.findMany({
				where: { organizationId: { in: orgIds } },
				select: { id: true },
			});
			const teamIds = testTeams.map((t) => t.id);

			if (teamIds.length > 0) {
				// Delete team audit log (FK: teams, user)
				await prisma.teamAuditLog.deleteMany({
					where: { teamId: { in: teamIds } },
				});

				// Get schedule layer IDs for scheduleLayerTeams
				const testSchedules = await prisma.schedule.findMany({
					where: { organizationId: { in: orgIds } },
					select: { id: true },
				});
				const scheduleIds = testSchedules.map((s) => s.id);

				if (scheduleIds.length > 0) {
					const testLayers = await prisma.scheduleLayer.findMany({
						where: { scheduleId: { in: scheduleIds } },
						select: { id: true },
					});
					const layerIds = testLayers.map((l) => l.id);

					if (layerIds.length > 0) {
						// Delete scheduleLayerTeams (FK: scheduleLayers, teams)
						await prisma.scheduleLayerTeam.deleteMany({
							where: { layerId: { in: layerIds } },
						});
					}
				}
			}

			// Delete whatsapp verification codes (FK: user, organization)
			await prisma.whatsappVerificationCode.deleteMany({
				where: { userId: { in: userIds } },
			});
		}

		// === TIER 2: Mid-level (children from Tier 1 already deleted) ===

		if (orgIds.length > 0) {
			// Get alert IDs again for escalations
			const testAlerts = await prisma.alert.findMany({
				where: { organizationId: { in: orgIds } },
				select: { id: true },
			});
			const alertIds = testAlerts.map((a) => a.id);

			if (alertIds.length > 0) {
				// Delete alert escalations (FK: alerts, notificationPolicies, user)
				await prisma.alertEscalation.deleteMany({
					where: { alertId: { in: alertIds } },
				});
			}

			// Get schedule IDs for overrides and layers
			const testSchedules = await prisma.schedule.findMany({
				where: { organizationId: { in: orgIds } },
				select: { id: true },
			});
			const scheduleIds = testSchedules.map((s) => s.id);

			if (scheduleIds.length > 0) {
				// Delete schedule overrides (FK: schedules, teams, user)
				await prisma.scheduleOverride.deleteMany({
					where: { scheduleId: { in: scheduleIds } },
				});

				// Delete schedule layers (FK: schedules)
				await prisma.scheduleLayer.deleteMany({
					where: { scheduleId: { in: scheduleIds } },
				});
			}

			// Get policy IDs for escalation steps
			const testPolicies = await prisma.notificationPolicy.findMany({
				where: { organizationId: { in: orgIds } },
				select: { id: true },
			});
			const policyIds = testPolicies.map((p) => p.id);

			if (policyIds.length > 0) {
				// Delete policy escalation steps (FK: notificationPolicies, teams, schedules, user)
				await prisma.policyEscalationStep.deleteMany({
					where: { policyId: { in: policyIds } },
				});
			}

			// Delete notification targets (FK: organization, user)
			await prisma.notificationTarget.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete user notification preferences (FK: user, organization)
			await prisma.userNotificationPreference.deleteMany({
				where: { organizationId: { in: orgIds } },
			});
		}

		// === TIER 3: Domain parents ===

		if (orgIds.length > 0) {
			// Delete alerts (FK: organization, integrations, user)
			await prisma.alert.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete notification policies (FK: organization)
			await prisma.notificationPolicy.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete suppression windows (FK: organization, user)
			await prisma.suppressionWindow.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete schedules (FK: organization)
			await prisma.schedule.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete team members (FK: teams, user)
			const testTeams = await prisma.team.findMany({
				where: { organizationId: { in: orgIds } },
				select: { id: true },
			});
			const teamIds = testTeams.map((t) => t.id);

			if (teamIds.length > 0) {
				await prisma.teamMember.deleteMany({
					where: { teamId: { in: teamIds } },
				});
			}

			// Delete teams (FK: organization)
			await prisma.team.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete integrations (FK: organization)
			await prisma.integration.deleteMany({
				where: { organizationId: { in: orgIds } },
			});
		}

		// === TIER 4: BetterAuth tables ===

		if (orgIds.length > 0) {
			// Delete invitations (FK: organization, user)
			await prisma.invitation.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete members (FK: organization, user)
			await prisma.member.deleteMany({
				where: { organizationId: { in: orgIds } },
			});

			// Delete subscriptions (no FK constraint, but references organization.id via referenceId)
			await prisma.subscription.deleteMany({
				where: { referenceId: { in: orgIds } },
			});
		}

		// Delete verification tokens for test users
		// Multiple patterns: email-based, userId-based
		await prisma.verification.deleteMany({
			where: { value: { endsWith: testEmailPattern } },
		});
		await prisma.verification.deleteMany({
			where: { value: { in: userIds } },
		});

		// Delete sessions (FK: user)
		await prisma.session.deleteMany({
			where: { userId: { in: userIds } },
		});

		// Delete accounts (FK: user)
		await prisma.account.deleteMany({
			where: { userId: { in: userIds } },
		});

		// === TIER 5: Roots ===

		if (orgIds.length > 0) {
			// Delete organizations
			await prisma.organization.deleteMany({
				where: { id: { in: orgIds } },
			});
		}

		// Delete users (final step)
		await prisma.user.deleteMany({
			where: { id: { in: userIds } },
		});
	} catch (error) {
		logger.error("Error during test data cleanup:", error);
		// Re-throw to ensure cleanup failures are visible
		throw error;
	}
}
