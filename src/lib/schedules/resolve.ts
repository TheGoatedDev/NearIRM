/**
 * Schedule Resolution Algorithm
 *
 * Determines which team is currently on-call for a given schedule at a specific time.
 * Handles timezone conversion, rotation calculation, and override application.
 */

import type { ScheduleOverride } from "@prisma/client";
import { addSeconds, differenceInSeconds } from "date-fns";
import { prisma } from "@/server/db";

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

	// 1. Get schedule with layers in one query
	const schedule = await prisma.schedule.findFirst({
		where: { id: scheduleId },
		include: {
			scheduleLayers: {
				include: {
					scheduleLayerTeams: {
						include: {
							team: true,
						},
						orderBy: { orderIndex: "asc" },
					},
				},
			},
		},
	});

	if (!schedule || !schedule.isActive) {
		return null;
	}

	if (!schedule.scheduleLayers || schedule.scheduleLayers.length === 0) {
		return null;
	}

	const layers = schedule.scheduleLayers;

	// For now, use first layer (future: support multiple layers)
	const layer = layers[0];

	if (!layer?.scheduleLayerTeams || layer.scheduleLayerTeams.length === 0) {
		return null;
	}

	// 2. Calculate rotation position
	const { rotationStartDate, rotationLengthSeconds } = layer;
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
	const shiftStart = addSeconds(
		rotationStartDate,
		cyclesPassed * rotationLengthSeconds,
	);
	const shiftEnd = addSeconds(shiftStart, rotationLengthSeconds);
	const nextHandoff = shiftEnd;

	let finalTeamId = baseTeam.teamId;

	// 3. Check for approved overrides
	const activeOverrides = await prisma.scheduleOverride.findMany({
		where: {
			scheduleId,
			overrideStatus: "approved",
			startTime: { lte: queryTime },
			endTime: { gte: queryTime },
		},
	});

	// Apply override if one exists for the current base team
	const matchingOverride = activeOverrides.find(
		(override: ScheduleOverride) => override.originalTeamId === finalTeamId,
	);
	if (matchingOverride) {
		finalTeamId = matchingOverride.replacementTeamId;
	}

	return {
		scheduleId,
		teamId: finalTeamId,
		shiftStart,
		shiftEnd,
		nextHandoff,
	};
}
