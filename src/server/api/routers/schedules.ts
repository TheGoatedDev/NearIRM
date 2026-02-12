import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { cancelShiftSwap, createShiftSwap } from "@/lib/schedules/shift-swap";
import {
	handoffTimeSchema,
	teamIdsSchema,
	timezoneSchema,
} from "@/lib/schemas/schedules";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";

export const schedulesRouter = createTRPCRouter({
	// Query: List all active schedules in organization
	list: orgGuard.query(async ({ ctx, input }) => {
		const schedulesList = await ctx.prisma.$queryRaw<
			Array<{
				id: string;
				name: string;
				description: string | null;
				timezone: string;
				isActive: boolean;
				createdAt: Date;
				updatedAt: Date | null;
				layerCount: bigint;
				teamCount: bigint;
			}>
		>`
			SELECT
				s.id, s.name, s.description, s.timezone,
				s.is_active as isActive,
				s.created_at as createdAt,
				s.updated_at as updatedAt,
				COUNT(DISTINCT sl.id) as layerCount,
				COUNT(DISTINCT slt.team_id) as teamCount
			FROM schedule s
			LEFT JOIN schedule_layer sl ON s.id = sl.schedule_id
			LEFT JOIN schedule_layer_team slt ON sl.id = slt.layer_id
			WHERE s.organization_id = ${input.organizationId}
				AND s.is_active = true
			GROUP BY s.id
			ORDER BY s.created_at DESC
		`;

		return schedulesList.map(
			(s: {
				id: string;
				name: string;
				description: string | null;
				timezone: string;
				isActive: boolean;
				createdAt: Date;
				updatedAt: Date | null;
				layerCount: bigint;
				teamCount: bigint;
			}) => ({
				...s,
				isActive: Boolean(s.isActive),
				layerCount: Number(s.layerCount),
				teamCount: Number(s.teamCount),
			}),
		);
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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
				include: {
					scheduleLayers: {
						orderBy: { id: "asc" },
						include: {
							scheduleLayerTeams: {
								orderBy: { orderIndex: "asc" },
								include: {
									team: { select: { name: true } },
								},
							},
						},
					},
				},
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Transform to match existing return shape
			const { scheduleLayers, ...scheduleData } = schedule;
			return {
				...scheduleData,
				layers: scheduleLayers.map(
					(layer: (typeof schedule.scheduleLayers)[number]) => ({
						id: layer.id,
						name: layer.name,
						rotationType: layer.rotationType,
						rotationStartDate: layer.rotationStartDate,
						rotationLengthSeconds: layer.rotationLengthSeconds,
						handoffTime: layer.handoffTime,
						teams: layer.scheduleLayerTeams
							.filter(
								(slt: (typeof layer.scheduleLayerTeams)[number]) =>
									slt.team !== null,
							)
							.map((slt: (typeof layer.scheduleLayerTeams)[number]) => ({
								teamId: slt.teamId,
								teamName: slt.team!.name,
								orderIndex: slt.orderIndex,
							})),
					}),
				),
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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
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
			// Verify all teams exist and belong to organization
			const teamRecords = await ctx.prisma.team.findMany({
				where: {
					organizationId: input.organizationId,
					isArchived: false,
				},
			});

			const teamMap = new Map(
				teamRecords.map((t: (typeof teamRecords)[number]) => [t.id, t]),
			);
			for (const teamId of input.teamIds) {
				if (!teamMap.has(teamId)) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: `Team ${teamId} not found or not in this organization`,
					});
				}
			}

			// Use transaction to ensure atomicity
			const { scheduleId, layerId } = await ctx.prisma.$transaction(
				async (tx: typeof ctx.prisma) => {
					const createdSchedule = await tx.schedule.create({
						data: {
							organizationId: input.organizationId,
							name: input.name,
							timezone: input.timezone,
							description: input.description,
							isActive: true,
						},
					});

					const createdLayer = await tx.scheduleLayer.create({
						data: {
							scheduleId: createdSchedule.id,
							name: "Default Layer",
							rotationType: "weekly",
							rotationStartDate: input.rotationStartDate,
							rotationLengthSeconds: 604800,
							handoffTime: input.handoffTime,
						},
					});

					await tx.scheduleLayerTeam.createMany({
						data: input.teamIds.map((teamId, index) => ({
							layerId: createdLayer.id,
							teamId,
							orderIndex: index,
						})),
					});

					return { scheduleId: createdSchedule.id, layerId: createdLayer.id };
				},
			);

			// Return the created schedule
			return ctx.prisma.schedule.findFirst({
				where: { id: scheduleId },
			});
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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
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
			if (input.timezone !== undefined) updateData.timezone = input.timezone;

			if (Object.keys(updateData).length === 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "No updates provided",
				});
			}

			// Update schedule
			await ctx.prisma.schedule.update({
				where: { id: input.scheduleId },
				data: updateData,
			});

			// Return updated schedule
			return ctx.prisma.schedule.findFirst({
				where: { id: input.scheduleId },
			});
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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get the schedule's layer
			const layer = await ctx.prisma.scheduleLayer.findFirst({
				where: { scheduleId: input.scheduleId },
			});

			if (!layer) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "Schedule layer not found",
				});
			}

			// Verify all teams exist and belong to organization
			const teamRecords = await ctx.prisma.team.findMany({
				where: {
					organizationId: input.organizationId,
					isArchived: false,
				},
			});

			const teamMap = new Map(
				teamRecords.map((t: (typeof teamRecords)[number]) => [t.id, t]),
			);
			for (const teamId of input.teamIds) {
				if (!teamMap.has(teamId)) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: `Team ${teamId} not found or not in this organization`,
					});
				}
			}

			// Use transaction to replace team assignments
			await ctx.prisma.$transaction(async (tx: typeof ctx.prisma) => {
				// Delete existing team assignments
				await tx.scheduleLayerTeam.deleteMany({
					where: { layerId: layer.id },
				});

				// Insert new team assignments with orderIndex
				await tx.scheduleLayerTeam.createMany({
					data: input.teamIds.map((teamId, index) => ({
						layerId: layer.id,
						teamId,
						orderIndex: index,
					})),
				});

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
					await tx.scheduleLayer.update({
						where: { id: layer.id },
						data: layerUpdateData,
					});
				}
			});

			// Return updated schedule
			return ctx.prisma.schedule.findFirst({
				where: { id: input.scheduleId },
			});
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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Update isActive flag
			await ctx.prisma.schedule.update({
				where: { id: input.scheduleId },
				data: { isActive: input.isActive },
			});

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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Delete schedule (cascade will handle layers, teams, overrides)
			await ctx.prisma.schedule.delete({
				where: { id: input.scheduleId },
			});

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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Verify both teams belong to org
			const teamRecords = await ctx.prisma.team.findMany({
				where: { organizationId: input.organizationId },
			});

			const teamIds = teamRecords.map(
				(t: (typeof teamRecords)[number]) => t.id,
			);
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
			return ctx.prisma.scheduleOverride.findFirst({
				where: { id: result.overrideId },
			});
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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Query overrides
			const whereClause: Record<string, unknown> = {
				scheduleId: input.scheduleId,
			};
			if (input.status) {
				whereClause.overrideStatus = input.status;
			}

			const overrides = await ctx.prisma.scheduleOverride.findMany({
				where: whereClause,
				orderBy: { startTime: "desc" },
			});

			// Fetch team names separately to avoid complex joins
			const teamIds = new Set<string>();
			overrides.forEach((o: (typeof overrides)[number]) => {
				teamIds.add(o.originalTeamId);
				teamIds.add(o.replacementTeamId);
			});

			const teamsData = await ctx.prisma.team.findMany({
				where: { organizationId: input.organizationId },
			});

			const teamMap = new Map(
				teamsData.map((t: (typeof teamsData)[number]) => [t.id, t.name]),
			);

			// Enhance overrides with team names
			return overrides.map((o: (typeof overrides)[number]) => ({
				id: o.id,
				scheduleId: o.scheduleId,
				originalTeamId: o.originalTeamId,
				replacementTeamId: o.replacementTeamId,
				startTime: o.startTime,
				endTime: o.endTime,
				reason: o.reason,
				requestedBy: o.requestedBy,
				approvedBy: o.approvedBy,
				status: o.overrideStatus,
				createdAt: o.createdAt,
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
			const schedule = await ctx.prisma.schedule.findFirst({
				where: {
					id: input.scheduleId,
					organizationId: input.organizationId,
				},
			});

			if (!schedule) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Verify override belongs to schedule
			const override = await ctx.prisma.scheduleOverride.findFirst({
				where: { id: input.overrideId },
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
