import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, sql } from "drizzle-orm";
import { z } from "zod";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import {
	schedules,
	scheduleLayers,
	scheduleLayerTeams,
	scheduleOverrides,
} from "@/server/db/schema/schedules";
import { teams } from "@/server/db/schema/teams";
import {
	createShiftSwap,
	cancelShiftSwap,
} from "@/lib/schedules/shift-swap";

// Validation schemas
const timezoneSchema = z.string().refine(
	(tz) => {
		try {
			const supportedTimezones = Intl.supportedValuesOf("timeZone");
			return supportedTimezones.includes(tz);
		} catch {
			return false;
		}
	},
	{ message: "Invalid IANA timezone" },
);

const handoffTimeSchema = z
	.string()
	.regex(
		/^([01]?\d|2[0-3]):([0-5]\d):([0-5]\d)$/,
		"Handoff time must be in HH:MM:SS format",
	);

const teamIdsSchema = z
	.array(z.string().min(1))
	.min(1, "At least one team is required")
	.max(10, "Maximum 10 teams allowed in rotation");

export const schedulesRouter = createTRPCRouter({
	// Query: List all active schedules in organization
	list: orgGuard.query(async ({ ctx, input }) => {
		const schedulesList = await ctx.db
			.select({
				id: schedules.id,
				name: schedules.name,
				description: schedules.description,
				timezone: schedules.timezone,
				isActive: schedules.isActive,
				createdAt: schedules.createdAt,
				updatedAt: schedules.updatedAt,
				layerCount: sql<number>`count(distinct ${scheduleLayers.id})`,
				teamCount: sql<number>`count(distinct ${scheduleLayerTeams.teamId})`,
			})
			.from(schedules)
			.leftJoin(scheduleLayers, eq(schedules.id, scheduleLayers.scheduleId))
			.leftJoin(
				scheduleLayerTeams,
				eq(scheduleLayers.id, scheduleLayerTeams.layerId),
			)
			.where(
				and(
					eq(schedules.organizationId, input.organizationId),
					eq(schedules.isActive, true),
				),
			)
			.groupBy(schedules.id)
			.orderBy(desc(schedules.createdAt));

		return schedulesList;
	}),

	// Query: Get single schedule with full details
	get: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			// Verify schedule belongs to organization
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get layers with teams (ordered by orderIndex)
			const layers = await ctx.db
				.select({
					layerId: scheduleLayers.id,
					layerName: scheduleLayers.name,
					rotationType: scheduleLayers.rotationType,
					rotationStartDate: scheduleLayers.rotationStartDate,
					rotationLengthSeconds: scheduleLayers.rotationLengthSeconds,
					handoffTime: scheduleLayers.handoffTime,
					teamId: scheduleLayerTeams.teamId,
					teamName: teams.name,
					orderIndex: scheduleLayerTeams.orderIndex,
				})
				.from(scheduleLayers)
				.leftJoin(
					scheduleLayerTeams,
					eq(scheduleLayers.id, scheduleLayerTeams.layerId),
				)
				.leftJoin(teams, eq(scheduleLayerTeams.teamId, teams.id))
				.where(eq(scheduleLayers.scheduleId, input.scheduleId))
				.orderBy(
					scheduleLayers.id,
					scheduleLayerTeams.orderIndex,
				);

			// Group teams by layer
			const layersWithTeams = layers.reduce(
				(acc, row) => {
					const layerId = row.layerId;
					if (!acc[layerId]) {
						acc[layerId] = {
							id: layerId,
							name: row.layerName,
							rotationType: row.rotationType,
							rotationStartDate: row.rotationStartDate,
							rotationLengthSeconds: row.rotationLengthSeconds,
							handoffTime: row.handoffTime,
							teams: [],
						};
					}
					if (row.teamId && row.teamName && row.orderIndex !== null) {
						acc[layerId].teams.push({
							teamId: row.teamId,
							teamName: row.teamName,
							orderIndex: row.orderIndex,
						});
					}
					return acc;
				},
				{} as Record<
					string,
					{
						id: string;
						name: string;
						rotationType: "weekly";
						rotationStartDate: Date;
						rotationLengthSeconds: number;
						handoffTime: string;
						teams: Array<{
							teamId: string;
							teamName: string;
							orderIndex: number;
						}>;
					}
				>,
			);

			return {
				...schedule,
				layers: Object.values(layersWithTeams),
			};
		}),

	// Query: Get current on-call team for schedule
	getCurrentOnCall: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			// Verify schedule belongs to organization
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Import resolution logic dynamically
			// This will be available once 03-04 is complete
			try {
				const { getCurrentOnCallTeam } = await import(
					"@/lib/schedules/resolve"
				);
				const result = await getCurrentOnCallTeam(input.scheduleId);
				return result;
			} catch (error) {
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message:
						"Schedule resolution not yet implemented. Complete plan 03-04 first.",
					cause: error,
				});
			}
		}),

	// Mutation: Create new schedule with initial layer and teams
	create: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				name: z.string().min(1).max(255),
				timezone: timezoneSchema,
				description: z.string().optional(),
				handoffTime: handoffTimeSchema,
				rotationStartDate: z.date(),
				teamIds: teamIdsSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const scheduleId = createId();
			const layerId = createId();

			// Verify all teams exist and belong to organization
			const teamRecords = await ctx.db.query.teams.findMany({
				where: and(
					eq(teams.organizationId, input.organizationId),
					eq(teams.isArchived, false),
				),
			});

			const teamMap = new Map(teamRecords.map((t) => [t.id, t]));
			for (const teamId of input.teamIds) {
				if (!teamMap.has(teamId)) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: `Team ${teamId} not found or not in this organization`,
					});
				}
			}

			// Use transaction to ensure atomicity
			await ctx.db.transaction(async (tx) => {
				// Create schedule
				await tx.insert(schedules).values({
					id: scheduleId,
					organizationId: input.organizationId,
					name: input.name,
					timezone: input.timezone,
					description: input.description,
					isActive: true,
				});

				// Create initial layer (weekly rotation, 7 days = 604800 seconds)
				await tx.insert(scheduleLayers).values({
					id: layerId,
					scheduleId,
					name: "Default Layer",
					rotationType: "weekly",
					rotationStartDate: input.rotationStartDate,
					rotationLengthSeconds: 604800,
					handoffTime: input.handoffTime,
				});

				// Create team assignments with orderIndex
				const teamAssignments = input.teamIds.map((teamId, index) => ({
					id: createId(),
					layerId,
					teamId,
					orderIndex: index,
				}));

				await tx.insert(scheduleLayerTeams).values(teamAssignments);
			});

			// Return the created schedule
			const createdSchedule = await ctx.db.query.schedules.findFirst({
				where: eq(schedules.id, scheduleId),
			});

			return createdSchedule;
		}),

	// Mutation: Update schedule name/description/timezone
	update: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
				name: z.string().min(1).max(255).optional(),
				description: z.string().nullable().optional(),
				timezone: timezoneSchema.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify schedule belongs to org
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Build update object
			const updateData: {
				name?: string;
				description?: string | null;
				timezone?: string;
			} = {};
			if (input.name !== undefined) updateData.name = input.name;
			if (input.description !== undefined)
				updateData.description = input.description;
			if (input.timezone !== undefined)
				updateData.timezone = input.timezone;

			if (Object.keys(updateData).length === 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "No updates provided",
				});
			}

			// Update schedule
			await ctx.db
				.update(schedules)
				.set(updateData)
				.where(eq(schedules.id, input.scheduleId));

			// Return updated schedule
			const updatedSchedule = await ctx.db.query.schedules.findFirst({
				where: eq(schedules.id, input.scheduleId),
			});

			return updatedSchedule;
		}),

	// Mutation: Update rotation teams and settings
	updateRotation: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
				teamIds: teamIdsSchema,
				handoffTime: handoffTimeSchema.optional(),
				rotationStartDate: z.date().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify schedule belongs to org
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get the schedule's layer
			const layer = await ctx.db.query.scheduleLayers.findFirst({
				where: eq(scheduleLayers.scheduleId, input.scheduleId),
			});

			if (!layer) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Schedule layer not found",
				});
			}

			// Verify all teams exist and belong to organization
			const teamRecords = await ctx.db.query.teams.findMany({
				where: and(
					eq(teams.organizationId, input.organizationId),
					eq(teams.isArchived, false),
				),
			});

			const teamMap = new Map(teamRecords.map((t) => [t.id, t]));
			for (const teamId of input.teamIds) {
				if (!teamMap.has(teamId)) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: `Team ${teamId} not found or not in this organization`,
					});
				}
			}

			// Use transaction to replace team assignments
			await ctx.db.transaction(async (tx) => {
				// Delete existing team assignments
				await tx
					.delete(scheduleLayerTeams)
					.where(eq(scheduleLayerTeams.layerId, layer.id));

				// Insert new team assignments with orderIndex
				const teamAssignments = input.teamIds.map((teamId, index) => ({
					id: createId(),
					layerId: layer.id,
					teamId,
					orderIndex: index,
				}));

				await tx.insert(scheduleLayerTeams).values(teamAssignments);

				// Update layer settings if provided
				const layerUpdateData: {
					handoffTime?: string;
					rotationStartDate?: Date;
				} = {};
				if (input.handoffTime !== undefined)
					layerUpdateData.handoffTime = input.handoffTime;
				if (input.rotationStartDate !== undefined)
					layerUpdateData.rotationStartDate = input.rotationStartDate;

				if (Object.keys(layerUpdateData).length > 0) {
					await tx
						.update(scheduleLayers)
						.set(layerUpdateData)
						.where(eq(scheduleLayers.id, layer.id));
				}
			});

			// Return updated schedule
			const updatedSchedule = await ctx.db.query.schedules.findFirst({
				where: eq(schedules.id, input.scheduleId),
			});

			return updatedSchedule;
		}),

	// Mutation: Activate/deactivate schedule
	setActive: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
				isActive: z.boolean(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify schedule belongs to org
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Update isActive flag
			await ctx.db
				.update(schedules)
				.set({ isActive: input.isActive })
				.where(eq(schedules.id, input.scheduleId));

			return { success: true };
		}),

	// Mutation: Delete schedule (cascade deletes layers, teams, overrides)
	delete: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify schedule belongs to org
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Delete schedule (cascade will handle layers, teams, overrides)
			await ctx.db
				.delete(schedules)
				.where(eq(schedules.id, input.scheduleId));

			return { success: true };
		}),

	// Mutation: Create shift swap/override
	createOverride: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
				originalTeamId: z.string().min(1),
				replacementTeamId: z.string().min(1),
				startTime: z.date(),
				endTime: z.date(),
				reason: z.string().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify schedule belongs to org
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Verify both teams belong to org
			const teamRecords = await ctx.db.query.teams.findMany({
				where: eq(teams.organizationId, input.organizationId),
			});

			const teamIds = teamRecords.map(t => t.id);
			if (!teamIds.includes(input.originalTeamId)) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Original team not found in organization",
				});
			}
			if (!teamIds.includes(input.replacementTeamId)) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Replacement team not found in organization",
				});
			}

			// Create shift swap using library function (auto-approved)
			const result = await createShiftSwap(
				{
					scheduleId: input.scheduleId,
					originalTeamId: input.originalTeamId,
					replacementTeamId: input.replacementTeamId,
					startTime: input.startTime,
					endTime: input.endTime,
					reason: input.reason,
					requestedBy: ctx.user.id,
				},
				true, // auto-approve
			);

			// Return created override
			const override = await ctx.db.query.scheduleOverrides.findFirst({
				where: eq(scheduleOverrides.id, result.overrideId),
			});

			return override;
		}),

	// Query: List overrides for a schedule
	listOverrides: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
				status: z.enum(["pending", "approved", "rejected"]).optional(),
			}),
		)
		.query(async ({ ctx, input }) => {
			// Verify schedule belongs to org
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Query overrides with team names
			const whereConditions = [eq(scheduleOverrides.scheduleId, input.scheduleId)];
			if (input.status) {
				whereConditions.push(eq(scheduleOverrides.status, input.status));
			}

			const overrides = await ctx.db
				.select({
					id: scheduleOverrides.id,
					scheduleId: scheduleOverrides.scheduleId,
					originalTeamId: scheduleOverrides.originalTeamId,
					replacementTeamId: scheduleOverrides.replacementTeamId,
					startTime: scheduleOverrides.startTime,
					endTime: scheduleOverrides.endTime,
					reason: scheduleOverrides.reason,
					requestedBy: scheduleOverrides.requestedBy,
					approvedBy: scheduleOverrides.approvedBy,
					status: scheduleOverrides.status,
					createdAt: scheduleOverrides.createdAt,
				})
				.from(scheduleOverrides)
				.where(and(...whereConditions))
				.orderBy(desc(scheduleOverrides.startTime));

			// Fetch team names separately to avoid complex joins
			const teamIds = new Set<string>();
			overrides.forEach(o => {
				teamIds.add(o.originalTeamId);
				teamIds.add(o.replacementTeamId);
			});

			const teamsData = await ctx.db.query.teams.findMany({
				where: eq(teams.organizationId, input.organizationId),
			});

			const teamMap = new Map(teamsData.map(t => [t.id, t.name]));

			// Enhance overrides with team names
			return overrides.map(o => ({
				...o,
				originalTeamName: teamMap.get(o.originalTeamId) ?? "Unknown",
				replacementTeamName: teamMap.get(o.replacementTeamId) ?? "Unknown",
			}));
		}),

	// Mutation: Cancel/reject an override
	cancelOverride: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				scheduleId: z.string().min(1),
				overrideId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify schedule belongs to org
			const schedule = await ctx.db.query.schedules.findFirst({
				where: and(
					eq(schedules.id, input.scheduleId),
					eq(schedules.organizationId, input.organizationId),
				),
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Verify override belongs to schedule
			const override = await ctx.db.query.scheduleOverrides.findFirst({
				where: eq(scheduleOverrides.id, input.overrideId),
			});

			if (!override || override.scheduleId !== input.scheduleId) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Override not found",
				});
			}

			// Cancel using library function
			await cancelShiftSwap(input.overrideId, ctx.user.id);

			return { success: true };
		}),
});
