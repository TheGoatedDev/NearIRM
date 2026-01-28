/**
 * Shift Swap Validation and Creation
 *
 * Handles validation and creation of shift swaps (schedule overrides) for on-call schedules.
 * Validates time ranges, team membership, and detects conflicting overrides.
 */

import { db } from "@/server/db";
import { scheduleOverrides, scheduleLayerTeams, scheduleLayers } from "@/server/db/schema/schedules";
import { createId } from "@paralleldrive/cuid2";
import { eq, and, lte, gte } from "drizzle-orm";

export interface ShiftSwapRequest {
  scheduleId: string;
  originalTeamId: string;
  replacementTeamId: string;
  startTime: Date;
  endTime: Date;
  reason?: string;
  requestedBy: string;
}

export interface ShiftSwapValidation {
  valid: boolean;
  errors: string[];
}

/**
 * Validate a shift swap request before creation.
 *
 * Checks:
 * - Time range validity (start < end, not in past)
 * - Teams are in schedule rotation
 * - No conflicting approved overrides
 * - Not swapping team with itself
 */
export async function validateShiftSwap(request: ShiftSwapRequest): Promise<ShiftSwapValidation> {
  const errors: string[] = [];

  // 1. Validate time range
  if (request.startTime >= request.endTime) {
    errors.push("Start time must be before end time");
  }

  if (request.startTime < new Date()) {
    errors.push("Cannot create override for past time period");
  }

  // 2. Validate teams are in schedule rotation
  const layer = await db.query.scheduleLayers.findFirst({
    where: eq(scheduleLayers.scheduleId, request.scheduleId),
    with: {
      scheduleLayerTeams: true,
    },
  });

  if (!layer) {
    errors.push("Schedule has no rotation layer");
    return { valid: false, errors };
  }

  const teamIds = layer.scheduleLayerTeams.map(t => t.teamId);
  if (!teamIds.includes(request.originalTeamId)) {
    errors.push("Original team is not in schedule rotation");
  }
  if (!teamIds.includes(request.replacementTeamId)) {
    errors.push("Replacement team is not in schedule rotation");
  }

  // 3. Check for conflicting approved overrides
  const conflictingOverride = await db.query.scheduleOverrides.findFirst({
    where: and(
      eq(scheduleOverrides.scheduleId, request.scheduleId),
      eq(scheduleOverrides.status, "approved"),
      // Time ranges overlap: existing.start < new.end AND existing.end > new.start
      lte(scheduleOverrides.startTime, request.endTime),
      gte(scheduleOverrides.endTime, request.startTime)
    ),
  });

  if (conflictingOverride) {
    errors.push("Conflict with existing approved override for this time period");
  }

  // 4. Prevent self-swap
  if (request.originalTeamId === request.replacementTeamId) {
    errors.push("Cannot swap team with itself");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

/**
 * Create a shift swap (schedule override).
 *
 * Auto-approves by default for team-to-team swaps.
 *
 * @param request - Shift swap request details
 * @param autoApprove - Whether to auto-approve (default: true)
 * @returns Created override ID and status
 * @throws Error if validation fails
 */
export async function createShiftSwap(
  request: ShiftSwapRequest,
  autoApprove: boolean = true
): Promise<{ overrideId: string; status: "pending" | "approved" }> {
  // Validate first
  const validation = await validateShiftSwap(request);
  if (!validation.valid) {
    throw new Error(validation.errors.join(", "));
  }

  // Create override
  const overrideId = createId();
  const status = autoApprove ? "approved" : "pending";

  await db.insert(scheduleOverrides).values({
    id: overrideId,
    scheduleId: request.scheduleId,
    originalTeamId: request.originalTeamId,
    replacementTeamId: request.replacementTeamId,
    startTime: request.startTime,
    endTime: request.endTime,
    reason: request.reason,
    requestedBy: request.requestedBy,
    approvedBy: autoApprove ? request.requestedBy : null,
    status,
  });

  return { overrideId, status };
}

/**
 * Cancel a shift swap (schedule override).
 *
 * Can only cancel pending or future approved overrides.
 * Cannot cancel rejected overrides or overrides that have already started.
 *
 * @param overrideId - Override ID to cancel
 * @param cancelledBy - User ID cancelling the override
 * @throws Error if override not found or cannot be cancelled
 */
export async function cancelShiftSwap(
  overrideId: string,
  cancelledBy: string
): Promise<void> {
  const override = await db.query.scheduleOverrides.findFirst({
    where: eq(scheduleOverrides.id, overrideId),
  });

  if (!override) {
    throw new Error("Override not found");
  }

  // Only pending or future approved overrides can be cancelled
  if (override.status === "rejected") {
    throw new Error("Cannot cancel rejected override");
  }

  if (override.startTime < new Date() && override.status === "approved") {
    throw new Error("Cannot cancel override that has already started");
  }

  await db
    .update(scheduleOverrides)
    .set({ status: "rejected" })
    .where(eq(scheduleOverrides.id, overrideId));
}
