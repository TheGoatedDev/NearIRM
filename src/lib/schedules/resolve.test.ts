import { createId } from "@paralleldrive/cuid2";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { prisma } from "@/server/db";
import { getCurrentOnCallTeam, getScheduleResolution } from "./resolve";

describe("Schedule Resolution", () => {
	let testOrgId: string;
	let testScheduleId: string;
	let testLayerId: string;
	let teamAId: string;
	let teamBId: string;
	let teamCId: string;
	let testUserId: string;

	beforeEach(async () => {
		// Create test organization
		const timestamp = Date.now();
		const orgId = `test-org-${timestamp}`;
		const org = await prisma.organization.create({
			data: {
				id: orgId,
				name: "Test Org",
				slug: `test-org-${timestamp}`,
				createdAt: new Date(),
			},
		});
		testOrgId = org.id;

		// Create test user for overrides
		testUserId = createId();
		await prisma.user.create({
			data: {
				id: testUserId,
				name: "Test User",
				email: `test-${timestamp}@example.com`,
				emailVerified: false,
				createdAt: new Date(),
				updatedAt: new Date(),
			},
		});

		// Create test teams
		teamAId = createId();
		await prisma.team.create({
			data: {
				id: teamAId,
				organizationId: testOrgId,
				name: "Team A",
			},
		});

		teamBId = createId();
		await prisma.team.create({
			data: {
				id: teamBId,
				organizationId: testOrgId,
				name: "Team B",
			},
		});

		teamCId = createId();
		await prisma.team.create({
			data: {
				id: teamCId,
				organizationId: testOrgId,
				name: "Team C",
			},
		});
	});

	afterEach(async () => {
		// Clean up test data in FK-safe order (children before parents)
		if (testOrgId) {
			await prisma.scheduleOverride.deleteMany({
				where: { schedule: { organizationId: testOrgId } },
			});
			await prisma.scheduleLayerTeam.deleteMany({
				where: { scheduleLayer: { schedule: { organizationId: testOrgId } } },
			});
			await prisma.scheduleLayer.deleteMany({
				where: { schedule: { organizationId: testOrgId } },
			});
			await prisma.schedule.deleteMany({
				where: { organizationId: testOrgId },
			});
			await prisma.team.deleteMany({
				where: { organizationId: testOrgId },
			});
			if (testUserId) {
				await prisma.user.deleteMany({
					where: { id: testUserId },
				});
			}
			await prisma.organization.deleteMany({
				where: { id: testOrgId },
			});
		}
	});

	describe("getCurrentOnCallTeam", () => {
		test("returns null for inactive schedule", async () => {
			// Create inactive schedule
			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Inactive Schedule",
					timezone: "America/New_York",
					isActive: false,
				},
			});

			const result = await getCurrentOnCallTeam(testScheduleId);
			expect(result).toBeNull();
		});

		test("returns null for schedule with no layers", async () => {
			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Empty Schedule",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			const result = await getCurrentOnCallTeam(testScheduleId);
			expect(result).toBeNull();
		});

		test("returns null for schedule with no teams", async () => {
			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "No Teams Schedule",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: new Date("2026-01-01T09:00:00Z"),
					rotationLengthSeconds: 7 * 24 * 60 * 60, // 1 week
					handoffTime: "09:00:00",
				},
			});

			const result = await getCurrentOnCallTeam(testScheduleId);
			expect(result).toBeNull();
		});

		test("returns first team when queried before rotation start", async () => {
			const rotationStart = new Date("2026-02-01T09:00:00Z");

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Future Schedule",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60,
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				],
			});

			// Query before rotation starts
			const queryTime = new Date("2026-01-15T12:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			expect(result).toBe(teamAId);
		});

		test("basic rotation: 3 teams, weekly rotation, query middle of week 2 returns Team B", async () => {
			// Rotation starts Monday Jan 6, 2026 at 9:00 AM ET (14:00 UTC)
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Weekly Rotation",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60, // 1 week
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
					{ layerId: testLayerId, teamId: teamCId, orderIndex: 2 },
				],
			});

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

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Boundary Test",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60,
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				],
			});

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

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "DST Spring Test",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60,
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				],
			});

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

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Full Resolution Test",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60,
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				],
			});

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
			expect(result?.nextHandoff.toISOString()).toBe(
				"2026-01-13T14:00:00.000Z",
			);
		});

		test("returns null for inactive schedule", async () => {
			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Inactive",
					timezone: "America/New_York",
					isActive: false,
				},
			});

			const result = await getScheduleResolution(testScheduleId);
			expect(result).toBeNull();
		});
	});

	describe("Schedule Overrides", () => {
		test("approved override takes precedence over base rotation", async () => {
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Override Test",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60,
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				],
			});

			// Create approved override for Team A -> Team C during Jan 7-9
			// Fake user ID for test

			await prisma.scheduleOverride.create({
				data: {
					scheduleId: testScheduleId,
					originalTeamId: teamAId,
					replacementTeamId: teamCId,
					startTime: new Date("2026-01-07T05:00:00Z"), // Jan 7 midnight ET
					endTime: new Date("2026-01-09T05:00:00Z"), // Jan 9 midnight ET
					reason: "Coverage swap",
					requestedBy: testUserId,
					approvedBy: testUserId,
					overrideStatus: "approved",
				},
			});

			// Query during override period: Wednesday Jan 8
			const queryTime = new Date("2026-01-08T17:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			// Should return Team C (override), not Team A (base rotation)
			expect(result).toBe(teamCId);
		});

		test("pending override is ignored", async () => {
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Pending Override Test",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60,
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				],
			});

			// Create pending override

			await prisma.scheduleOverride.create({
				data: {
					scheduleId: testScheduleId,
					originalTeamId: teamAId,
					replacementTeamId: teamCId,
					startTime: new Date("2026-01-07T05:00:00Z"),
					endTime: new Date("2026-01-09T05:00:00Z"),
					reason: "Coverage swap",
					requestedBy: testUserId,
					overrideStatus: "pending", // Not approved
				},
			});

			// Query during would-be override period
			const queryTime = new Date("2026-01-08T17:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			// Should return Team A (base rotation), pending override ignored
			expect(result).toBe(teamAId);
		});

		test("rejected override is ignored", async () => {
			const rotationStart = new Date("2026-01-06T14:00:00Z");

			testScheduleId = createId();
			await prisma.schedule.create({
				data: {
					id: testScheduleId,
					organizationId: testOrgId,
					name: "Rejected Override Test",
					timezone: "America/New_York",
					isActive: true,
				},
			});

			testLayerId = createId();
			await prisma.scheduleLayer.create({
				data: {
					id: testLayerId,
					scheduleId: testScheduleId,
					name: "Primary Layer",
					rotationType: "weekly",
					rotationStartDate: rotationStart,
					rotationLengthSeconds: 7 * 24 * 60 * 60,
					handoffTime: "09:00:00",
				},
			});

			await prisma.scheduleLayerTeam.createMany({
				data: [
					{ layerId: testLayerId, teamId: teamAId, orderIndex: 0 },
					{ layerId: testLayerId, teamId: teamBId, orderIndex: 1 },
				],
			});

			// Create rejected override

			await prisma.scheduleOverride.create({
				data: {
					scheduleId: testScheduleId,
					originalTeamId: teamAId,
					replacementTeamId: teamCId,
					startTime: new Date("2026-01-07T05:00:00Z"),
					endTime: new Date("2026-01-09T05:00:00Z"),
					reason: "Coverage swap",
					requestedBy: testUserId,
					approvedBy: testUserId,
					overrideStatus: "rejected",
				},
			});

			// Query during would-be override period
			const queryTime = new Date("2026-01-08T17:00:00Z");
			const result = await getCurrentOnCallTeam(testScheduleId, queryTime);

			// Should return Team A (base rotation), rejected override ignored
			expect(result).toBe(teamAId);
		});
	});
});
