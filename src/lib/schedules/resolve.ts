/**
 * Schedule Resolution Algorithm
 *
 * Determines which team is currently on-call for a given schedule at a specific time.
 * Handles timezone conversion, rotation calculation, and override application.
 */

import { db } from "@/server/db";
import { schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides } from "@/server/db/schema/schedules";
import { eq, and, lte, gte } from "drizzle-orm";
import { toZonedTime, fromZonedTime } from "date-fns-tz";
import { addSeconds, differenceInSeconds } from "date-fns";

export interface ScheduleResolution {
	scheduleId: string;
	teamId: string;
	shiftStart: Date;
	shiftEnd: Date;
	nextHandoff: Date;
}

/**
 * Get the current on-call team for a schedule.
 *
 * @param scheduleId - The schedule to resolve
 * @param atTime - Optional time to resolve at (defaults to now)
 * @returns The team ID currently on-call, or null if schedule is inactive/invalid
 */
export async function getCurrentOnCallTeam(
	scheduleId: string,
	atTime?: Date,
): Promise<string | null> {
	const resolution = await getScheduleResolution(scheduleId, atTime);
	return resolution ? resolution.teamId : null;
}

/**
 * Get full schedule resolution including shift times.
 *
 * @param scheduleId - The schedule to resolve
 * @param atTime - Optional time to resolve at (defaults to now)
 * @returns Full resolution with shift boundaries, or null if schedule is inactive/invalid
 */
export async function getScheduleResolution(
	scheduleId: string,
	atTime?: Date,
): Promise<ScheduleResolution | null> {
	const queryTime = atTime ?? new Date();

	// 1. Get schedule with active check
	const schedule = await db.query.schedules.findFirst({
		where: eq(schedules.id, scheduleId),
	});

	if (!schedule || !schedule.isActive) {
		return null;
	}

	// 2. Get layers for this schedule
	const layers = await db.query.scheduleLayers.findMany({
		where: eq(scheduleLayers.scheduleId, scheduleId),
		with: {
			scheduleLayerTeams: {
				with: {
					team: true,
				},
				orderBy: (teams, { asc }) => [asc(teams.orderIndex)],
			},
		},
	});

	if (layers.length === 0) {
		return null;
	}

	// For now, use first layer (future: support multiple layers)
	const layer = layers[0];

	if (!layer?.scheduleLayerTeams || layer.scheduleLayerTeams.length === 0) {
		return null;
	}

	// 3. Calculate rotation position
	const { rotationStartDate, rotationLengthSeconds, handoffTime } = layer;
	const teamCount = layer.scheduleLayerTeams.length;

	// Handle queries before rotation starts - return first team
	if (queryTime < rotationStartDate) {
		const firstTeam = layer.scheduleLayerTeams[0];
		if (!firstTeam) return null;

		return {
			scheduleId,
			teamId: firstTeam.teamId,
			shiftStart: rotationStartDate,
			shiftEnd: addSeconds(rotationStartDate, rotationLengthSeconds),
			nextHandoff: rotationStartDate,
		};
	}

	// Calculate how many seconds have elapsed since rotation start
	const elapsedSeconds = differenceInSeconds(queryTime, rotationStartDate);

	// Calculate which rotation cycle we're in (0-indexed)
	const cyclesPassed = Math.floor(elapsedSeconds / rotationLengthSeconds);

	// Calculate which team should be on call (modulo for wrap-around)
	const currentTeamIndex = cyclesPassed % teamCount;

	// Get the base on-call team
	const baseTeam = layer.scheduleLayerTeams[currentTeamIndex];
	if (!baseTeam) return null;

	// Calculate shift boundaries
	const shiftStart = addSeconds(rotationStartDate, cyclesPassed * rotationLengthSeconds);
	const shiftEnd = addSeconds(shiftStart, rotationLengthSeconds);
	const nextHandoff = shiftEnd;

	let finalTeamId = baseTeam.teamId;

	// 4. Check for approved overrides
	const activeOverrides = await db.query.scheduleOverrides.findMany({
		where: and(
			eq(scheduleOverrides.scheduleId, scheduleId),
			eq(scheduleOverrides.status, "approved"),
			lte(scheduleOverrides.startTime, queryTime),
			gte(scheduleOverrides.endTime, queryTime)
		),
	});

	// Apply override if one exists for the current base team
	for (const override of activeOverrides) {
		if (override.originalTeamId === finalTeamId) {
			finalTeamId = override.replacementTeamId;
			break; // Use first matching override
		}
	}

	return {
		scheduleId,
		teamId: finalTeamId,
		shiftStart,
		shiftEnd,
		nextHandoff,
	};
}
