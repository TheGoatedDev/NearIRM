import { describe, test, expect, beforeEach, afterEach } from "vitest";
import { getCurrentOnCallTeam, getScheduleResolution } from "./resolve";
import { db } from "@/server/db";
import { schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides } from "@/server/db/schema/schedules";
import { teams } from "@/server/db/schema/teams";
import { organization } from "@/server/db/schema/better-auth";
import { eq } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";

describe("Schedule Resolution", () => {
	let testOrgId: string;
	let testScheduleId: string;
	let testLayerId: string;
	let teamAId: string;
	let teamBId: string;
	let teamCId: string;

	beforeEach(async () => {
		// Create test organization
		const timestamp = Date.now();
		const orgId = "test-org-" + timestamp;
		await db.insert(organization).values({
			id: orgId,
			name: "Test Org",
			slug: "test-org-" + timestamp,
			createdAt: new Date(),
		}).execute();
		testOrgId = orgId;

		// Create test teams
		teamAId = createId();
		await db.insert(teams).values({
			id: teamAId,
			organizationId: testOrgId,
			name: "Team A",
		}).execute();

		teamBId = createId();
		await db.insert(teams).values({
			id: teamBId,
			organizationId: testOrgId,
			name: "Team B",
		}).execute();

		teamCId = createId();
		await db.insert(teams).values({
			id: teamCId,
			organizationId: testOrgId,
			name: "Team C",
		}).execute();
	});

	afterEach(async () => {
		// Clean up test data
		if (testOrgId) {
			await db.delete(organization).where(eq(organization.id, testOrgId)).execute();
		}
	});

	describe("getCurrentOnCallTeam", () => {
		test("returns null for inactive schedule", async () => {
			// Create inactive schedule
			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Inactive Schedule",
				timezone: "America/New_York",
				isActive: false,
			}).execute();
			testScheduleId = schedule.insertId;

			const result = await getCurrentOnCallTeam(testScheduleId);
			expect(result).toBeNull();
		});

		test("returns null for schedule with no layers", async () => {
			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Empty Schedule",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const result = await getCurrentOnCallTeam(testScheduleId);
			expect(result).toBeNull();
		});

		test("returns null for schedule with no teams", async () => {
			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "No Teams Schedule",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: new Date("2026-01-01T09:00:00Z"),
				rotationLengthSeconds: 7 * 24 * 60 * 60, // 1 week
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			const result = await getCurrentOnCallTeam(testScheduleId);
			expect(result).toBeNull();
		});

		test("returns first team when queried before rotation start", async () => {
			const rotationStart = new Date("2026-02-01T09:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Future Schedule",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60,
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
			]).execute();

			// Query before rotation starts
			const queryTime = new Date("2026-01-15T12:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			expect(result).toBe(teamAId);
		});

		test("basic rotation: 3 teams, weekly rotation, query middle of week 2 returns Team B", async () => {
			// Rotation starts Monday Jan 6, 2026 at 9:00 AM ET (14:00 UTC)
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Weekly Rotation",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60, // 1 week
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				{ layerId: testLayerId, teamId: teamCId, orderIndex: 2 },
			]).execute();

			// Week 1 (Jan 6-12): Team A
			// Week 2 (Jan 13-19): Team B
			// Query middle of week 2: Wednesday Jan 15 at noon
			const queryTime = new Date("2026-01-15T17:00:00Z"); // Noon ET
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			expect(result).toBe(teamBId);
		});

		test("handoff boundary: query exactly at handoff time returns new team", async () => {
			// Rotation starts Monday Jan 6, 2026 at 9:00 AM ET
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Boundary Test",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60,
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
			]).execute();

			// Query exactly at handoff time for week 2: Monday Jan 13 at 9:00 AM ET
			const handoffTime = new Date("2026-01-13T14:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, handoffTime);

			// At exactly handoff time, new team (Team B) should be on call
			expect(result).toBe(teamBId);
		});

		test("DST transition: handles spring forward correctly", async () => {
			// DST in 2026: Spring forward on March 8 at 2:00 AM -> 3:00 AM
			// Rotation starts before DST: Monday March 2, 2026 at 9:00 AM ET (14:00 UTC)
			const rotationStart = new Date("2026-03-02T14:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "DST Spring Test",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60,
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
			]).execute();

			// Week 1 (Mar 2-8): Team A
			// Week 2 starts Monday March 9 at 9:00 AM EDT (13:00 UTC - note 1 hour difference!)
			// Query after DST transition
			const queryTime = new Date("2026-03-09T17:00:00Z"); // 1:00 PM EDT
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			expect(result).toBe(teamBId);
		});
	});

	describe("getScheduleResolution", () => {
		test("returns full resolution with shift times and next handoff", async () => {
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Full Resolution Test",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60,
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
			]).execute();

			// Query during week 1: Wednesday Jan 8
			const queryTime = new Date("2026-01-08T17:00:00Z");
			const result = await getScheduleResolution(testScheduleId, queryTime);

			expect(result).not.toBeNull();
			expect(result?.scheduleId).toBe(testScheduleId);
			expect(result?.teamId).toBe(teamAId);
			expect(result?.shiftStart).toBeInstanceOf(Date);
			expect(result?.shiftEnd).toBeInstanceOf(Date);
			expect(result?.nextHandoff).toBeInstanceOf(Date);

			// Next handoff should be Monday Jan 13 at 9:00 AM ET (14:00 UTC)
			expect(result?.nextHandoff.toISOString()).toBe("2026-01-13T14:00:00.000Z");
		});

		test("returns null for inactive schedule", async () => {
			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Inactive",
				timezone: "America/New_York",
				isActive: false,
			}).execute();
			testScheduleId = schedule.insertId;

			const result = await getScheduleResolution(testScheduleId);
			expect(result).toBeNull();
		});
	});

	describe("Schedule Overrides", () => {
		test("approved override takes precedence over base rotation", async () => {
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Override Test",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60,
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
			]).execute();

			// Create approved override for Team A -> Team C during Jan 7-9
			// Fake user ID for test
			const fakeUserId = "test-user-123";
			await db.insert(scheduleOverrides).values({
				scheduleId: testScheduleId,
				originalTeamId: teamAId,
				replacementTeamId: teamCId,
				startTime: new Date("2026-01-07T05:00:00Z"), // Jan 7 midnight ET
				endTime: new Date("2026-01-09T05:00:00Z"), // Jan 9 midnight ET
				reason: "Coverage swap",
				requestedBy: fakeUserId,
				approvedBy: fakeUserId,
				status: "approved",
			}).execute();

			// Query during override period: Wednesday Jan 8
			const queryTime = new Date("2026-01-08T17:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			// Should return Team C (override), not Team A (base rotation)
			expect(result).toBe(teamCId);
		});

		test("pending override is ignored", async () => {
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Pending Override Test",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60,
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
			]).execute();

			// Create pending override
			const fakeUserId = "test-user-123";
			await db.insert(scheduleOverrides).values({
				scheduleId: testScheduleId,
				originalTeamId: teamAId,
				replacementTeamId: teamCId,
				startTime: new Date("2026-01-07T05:00:00Z"),
				endTime: new Date("2026-01-09T05:00:00Z"),
				reason: "Coverage swap",
				requestedBy: fakeUserId,
				status: "pending", // Not approved
			}).execute();

			// Query during would-be override period
			const queryTime = new Date("2026-01-08T17:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			// Should return Team A (base rotation), pending override ignored
			expect(result).toBe(teamAId);
		});

		test("rejected override is ignored", async () => {
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			const [schedule] = await db.insert(schedules).values({
				organizationId: testOrgId,
				name: "Rejected Override Test",
				timezone: "America/New_York",
				isActive: true,
			}).execute();
			testScheduleId = schedule.insertId;

			const [layer] = await db.insert(scheduleLayers).values({
				scheduleId: testScheduleId,
				name: "Primary Layer",
				rotationType: "weekly",
				rotationStartDate: rotationStart,
				rotationLengthSeconds: 7 * 24 * 60 * 60,
				handoffTime: "09:00:00",
			}).execute();
			testLayerId = layer.insertId;

			await db.insert(scheduleLayerTeams).values([
				{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
				{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
			]).execute();

			// Create rejected override
			const fakeUserId = "test-user-123";
			await db.insert(scheduleOverrides).values({
				scheduleId: testScheduleId,
				originalTeamId: teamAId,
				replacementTeamId: teamCId,
				startTime: new Date("2026-01-07T05:00:00Z"),
				endTime: new Date("2026-01-09T05:00:00Z"),
				reason: "Coverage swap",
				requestedBy: fakeUserId,
				approvedBy: fakeUserId,
				status: "rejected",
			}).execute();

			// Query during would-be override period
			const queryTime = new Date("2026-01-08T17:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			// Should return Team A (base rotation), rejected override ignored
			expect(result).toBe(teamAId);
		});
	});
});
