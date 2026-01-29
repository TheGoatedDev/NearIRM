/**
 * Suppression Window Checking
 *
 * Determines if alerts should be suppressed during maintenance windows.
 * Supports UTC timestamp-based range checking.
 */

import { db } from "@/server/db";
import { suppressionWindows } from "@/server/db/schema/policies";
import { eq, and, lte, gte, asc } from "drizzle-orm";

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
	const activeWindow = await db.query.suppressionWindows.findFirst({
		where: and(
			eq(suppressionWindows.organizationId, organizationId),
			lte(suppressionWindows.startTime, atTime),
			gte(suppressionWindows.endTime, atTime),
		),
	});

	return activeWindow !== null;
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
): Promise<Array<typeof suppressionWindows.$inferSelect>> {
	return db.query.suppressionWindows.findMany({
		where: and(
			eq(suppressionWindows.organizationId, organizationId),
			lte(suppressionWindows.startTime, atTime),
			gte(suppressionWindows.endTime, atTime),
		),
		orderBy: asc(suppressionWindows.endTime),
	});
}
