/**
 * Suppression Window Checking
 *
 * Determines if alerts should be suppressed during maintenance windows.
 * Supports UTC timestamp-based range checking.
 */

import type { SuppressionWindow } from "@prisma/client";
import { prisma } from "@/server/db";

/**
 * Check if alerts should be suppressed at a given time.
 *
 * Returns true if any active suppression window covers the specified timestamp.
 *
 * @param organizationId - Organization to check suppression for
 * @param atTime - Time to check (defaults to now)
 * @returns True if alerts should be suppressed, false otherwise
 */
export async function isAlertSuppressed(
	organizationId: string,
	atTime: Date = new Date(),
): Promise<boolean> {
	const activeWindow = await prisma.suppressionWindow.findFirst({
		where: {
			organizationId,
			startTime: { lte: atTime },
			endTime: { gte: atTime },
		},
	});

	return activeWindow != null;
}

/**
 * Get all active suppression windows at a given time.
 *
 * Useful for UI display of active maintenance windows.
 *
 * @param organizationId - Organization to get windows for
 * @param atTime - Time to check (defaults to now)
 * @returns Array of active suppression windows, ordered by end time
 */
export async function getActiveSuppressionWindows(
	organizationId: string,
	atTime: Date = new Date(),
): Promise<SuppressionWindow[]> {
	return prisma.suppressionWindow.findMany({
		where: {
			organizationId,
			startTime: { lte: atTime },
			endTime: { gte: atTime },
		},
		orderBy: { endTime: "asc" },
	});
}
