import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
	escalationStepSchema,
	labelMatcherSchema,
	matchingRulesSchema,
} from "@/lib/schemas/policies";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";

export const policiesRouter = createTRPCRouter({
	// Query: List all policies in organization
	list: orgGuard.query(async ({ ctx, input }) => {
		const policiesList = await ctx.db.$queryRaw<
			Array<{
				id: string;
				name: string;
				description: string | null;
				position: number;
				isActive: boolean;
				isDefault: boolean;
				matchingRules: unknown;
				createdAt: Date;
				updatedAt: Date | null;
				repeatIntervalMinutes: number | null;
				stepCount: bigint;
			}>
		>`
			SELECT
				np.id, np.name, np.description, np.position,
				np.is_active as isActive,
				np.is_default as isDefault,
				np.matching_rules as matchingRules,
				np.created_at as createdAt,
				np.updated_at as updatedAt,
				np.repeat_interval_minutes as repeatIntervalMinutes,
				COUNT(DISTINCT pes.id) as stepCount
			FROM notification_policy np
			LEFT JOIN policy_escalation_step pes ON np.id = pes.policy_id
			WHERE np.organization_id = ${input.organizationId}
			GROUP BY np.id
			ORDER BY np.position ASC
		`;

		return policiesList.map((p: (typeof policiesList)[number]) => ({
			...p,
			isActive: Boolean(p.isActive),
			isDefault: Boolean(p.isDefault),
			matchingRules:
				typeof p.matchingRules === "string"
					? JSON.parse(p.matchingRules)
					: p.matchingRules,
			stepCount: Number(p.stepCount),
		}));
	}),

	// Query: Get single policy with escalation steps
	get: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				policyId: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			// Verify policy belongs to organization
			const policy = await ctx.db.notificationPolicy.findFirst({
				where: {
					id: input.policyId,
					organizationId: input.organizationId,
				},
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get escalation steps
			const steps = await ctx.db.policyEscalationStep.findMany({
				where: { policyId: input.policyId },
				orderBy: { stepNumber: "asc" },
			});

			return {
				...policy,
				escalationSteps: steps,
			};
		}),

	// Mutation: Create new policy
	create: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				name: z.string().min(1).max(255),
				description: z.string().optional(),
				matchingRules: matchingRulesSchema,
				escalationSteps: z.array(escalationStepSchema).min(1),
				repeatIntervalMinutes: z
					.number()
					.int()
					.min(1)
					.max(1440)
					.nullable()
					.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const createdPolicy = await ctx.db.$transaction(
				async (tx: typeof ctx.db) => {
					// Get max position using raw query
					const maxResult = await tx.$queryRaw<
						Array<{ maxPosition: bigint | null }>
					>`
						SELECT COALESCE(MAX(position), -1) as maxPosition
						FROM notification_policy
						WHERE organization_id = ${input.organizationId}
					`;
					const newPosition = Number(maxResult[0]?.maxPosition ?? -1) + 1;

					const policy = await tx.notificationPolicy.create({
						data: {
							organizationId: input.organizationId,
							name: input.name,
							description: input.description,
							position: newPosition,
							isActive: true,
							isDefault: false,
							matchingRules: input.matchingRules,
							repeatIntervalMinutes: input.repeatIntervalMinutes ?? null,
						},
					});

					await tx.policyEscalationStep.createMany({
						data: input.escalationSteps.map(
							(step: z.infer<typeof escalationStepSchema>, index: number) => ({
								policyId: policy.id,
								stepNumber: index + 1,
								escalationTargetType: step.targetType,
								targetTeamId: step.targetTeamId,
								targetScheduleId: step.targetScheduleId,
								targetUserId: step.targetUserId,
								targetNotificationTargetId: step.targetNotificationTargetId,
								timeoutMinutes: step.timeoutMinutes,
								notificationTier: step.notificationTier,
							}),
						),
					});

					return policy;
				},
			);

			// Return created policy with steps
			return ctx.db.notificationPolicy.findFirst({
				where: { id: createdPolicy.id },
				include: { escalationSteps: { orderBy: { stepNumber: "asc" } } },
			});
		}),

	// Mutation: Update policy
	update: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				policyId: z.string().min(1),
				name: z.string().min(1).max(255).optional(),
				description: z.string().nullable().optional(),
				matchingRules: matchingRulesSchema.optional(),
				repeatIntervalMinutes: z
					.number()
					.int()
					.min(1)
					.max(1440)
					.nullable()
					.optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify policy belongs to org
			const policy = await ctx.db.notificationPolicy.findFirst({
				where: {
					id: input.policyId,
					organizationId: input.organizationId,
				},
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Build update object (excluding isDefault and position)
			const updateData: {
				name?: string;
				description?: string | null;
				matchingRules?: z.infer<typeof matchingRulesSchema>;
				repeatIntervalMinutes?: number | null;
			} = {};
			if (input.name !== undefined) updateData.name = input.name;
			if (input.description !== undefined)
				updateData.description = input.description;
			if (input.matchingRules !== undefined)
				updateData.matchingRules = input.matchingRules;
			if (input.repeatIntervalMinutes !== undefined)
				updateData.repeatIntervalMinutes = input.repeatIntervalMinutes;

			if (Object.keys(updateData).length === 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "No updates provided",
				});
			}

			// Update policy
			await ctx.db.notificationPolicy.update({
				where: { id: input.policyId },
				data: updateData,
			});

			// Return updated policy
			return ctx.db.notificationPolicy.findFirst({
				where: { id: input.policyId },
			});
		}),

	// Mutation: Delete policy
	delete: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				policyId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify policy belongs to org
			const policy = await ctx.db.notificationPolicy.findFirst({
				where: {
					id: input.policyId,
					organizationId: input.organizationId,
				},
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Cannot delete default policy
			if (policy.isDefault) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Cannot delete default policy",
				});
			}

			await ctx.db.$transaction(async (tx: typeof ctx.db) => {
				// Delete policy (cascade deletes steps)
				await tx.notificationPolicy.delete({
					where: { id: input.policyId },
				});

				// Renormalize positions for remaining policies
				const remainingPolicies = await tx.notificationPolicy.findMany({
					where: { organizationId: input.organizationId },
					select: { id: true },
					orderBy: { position: "asc" },
				});

				// Update each policy to sequential positions
				for (let i = 0; i < remainingPolicies.length; i++) {
					const policy = remainingPolicies[i];
					if (!policy) continue;
					await tx.notificationPolicy.update({
						where: { id: policy.id },
						data: { position: i },
					});
				}
			});

			return { success: true };
		}),

	// Mutation: Reorder policy
	reorder: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				policyId: z.string().min(1),
				newPosition: z.number().int().min(0),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify policy belongs to org
			const policy = await ctx.db.notificationPolicy.findFirst({
				where: {
					id: input.policyId,
					organizationId: input.organizationId,
				},
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Cannot reorder default policy
			if (policy.isDefault) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Cannot reorder default policy (it always stays at the end)",
				});
			}

			await ctx.db.$transaction(async (tx: typeof ctx.db) => {
				// Load all org policies ordered by position
				const allPolicies = await tx.notificationPolicy.findMany({
					where: { organizationId: input.organizationId },
					select: { id: true, isDefault: true },
					orderBy: { position: "asc" },
				});

				// Remove target policy from list
				const targetIndex = allPolicies.findIndex(
					(p: (typeof allPolicies)[number]) => p.id === input.policyId,
				);
				if (targetIndex === -1) {
					throw new TRPCError({ code: "NOT_FOUND" });
				}

				const [targetPolicy] = allPolicies.splice(targetIndex, 1);

				if (!targetPolicy) {
					throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
				}

				// Insert at new position
				const clampedPosition = Math.min(input.newPosition, allPolicies.length);
				allPolicies.splice(clampedPosition, 0, targetPolicy);

				// Update all positions to be sequential
				for (let i = 0; i < allPolicies.length; i++) {
					const policy = allPolicies[i];
					if (!policy) continue;
					await tx.notificationPolicy.update({
						where: { id: policy.id },
						data: { position: i },
					});
				}
			});

			return { success: true };
		}),

	// Mutation: Set policy active/inactive
	setActive: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				policyId: z.string().min(1),
				isActive: z.boolean(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify policy belongs to org
			const policy = await ctx.db.notificationPolicy.findFirst({
				where: {
					id: input.policyId,
					organizationId: input.organizationId,
				},
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Cannot deactivate default policy
			if (policy.isDefault && !input.isActive) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Cannot deactivate default policy",
				});
			}

			// Update isActive flag
			await ctx.db.notificationPolicy.update({
				where: { id: input.policyId },
				data: { isActive: input.isActive },
			});

			return { success: true };
		}),

	// Mutation: Create default policy
	createDefaultPolicy: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Check if default policy already exists
			const existingDefault = await ctx.db.notificationPolicy.findFirst({
				where: {
					organizationId: input.organizationId,
					isDefault: true,
				},
			});

			if (existingDefault) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Default policy already exists for this organization",
				});
			}

			const policyResult = await ctx.db.$transaction(
				async (tx: typeof ctx.db) => {
					const policy = await tx.notificationPolicy.create({
						data: {
							organizationId: input.organizationId,
							name: "Default Policy (catch-all)",
							description:
								"This policy matches all alerts that don't match other policies",
							position: 999999,
							isActive: true,
							isDefault: true,
							matchingRules: {}, // Empty = matches all
						},
					});

					await tx.policyEscalationStep.create({
						data: {
							policyId: policy.id,
							stepNumber: 1,
							escalationTargetType: "team",
							targetTeamId: null,
							targetScheduleId: null,
							targetUserId: null,
							timeoutMinutes: 60,
							notificationTier: "standard",
						},
					});

					return policy;
				},
			);

			// Return created policy
			return ctx.db.notificationPolicy.findFirst({
				where: { id: policyResult.id },
				include: { escalationSteps: true },
			});
		}),

	// Mutation: Update escalation steps
	updateSteps: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				policyId: z.string().min(1),
				escalationSteps: z.array(escalationStepSchema).min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify policy exists and belongs to org
			const policy = await ctx.db.notificationPolicy.findFirst({
				where: {
					id: input.policyId,
					organizationId: input.organizationId,
				},
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Validate target references
			for (const step of input.escalationSteps) {
				if (step.targetType === "team" && step.targetTeamId) {
					const team = await ctx.db.team.findFirst({
						where: {
							id: step.targetTeamId,
							organizationId: input.organizationId,
						},
					});
					if (!team) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `Team ${step.targetTeamId} not found in organization`,
						});
					}
				}

				if (step.targetType === "schedule" && step.targetScheduleId) {
					const schedule = await ctx.db.schedule.findFirst({
						where: {
							id: step.targetScheduleId,
							organizationId: input.organizationId,
						},
					});
					if (!schedule) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `Schedule ${step.targetScheduleId} not found in organization`,
						});
					}
				}

				if (step.targetType === "user" && step.targetUserId) {
					const membership = await ctx.db.member.findFirst({
						where: {
							userId: step.targetUserId,
							organizationId: input.organizationId,
						},
					});
					if (!membership) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `User ${step.targetUserId} is not a member of this organization`,
						});
					}
				}

				if (step.targetType === "target" && step.targetNotificationTargetId) {
					const target = await ctx.db.notificationTarget.findFirst({
						where: {
							id: step.targetNotificationTargetId,
							organizationId: input.organizationId,
						},
					});
					if (!target) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `Notification target ${step.targetNotificationTargetId} not found in organization`,
						});
					}
				}
			}

			await ctx.db.$transaction(async (tx: typeof ctx.db) => {
				// Delete existing steps
				await tx.policyEscalationStep.deleteMany({
					where: { policyId: input.policyId },
				});

				// Insert new steps
				await tx.policyEscalationStep.createMany({
					data: input.escalationSteps.map(
						(step: z.infer<typeof escalationStepSchema>, index: number) => ({
							policyId: input.policyId,
							stepNumber: index + 1,
							escalationTargetType: step.targetType,
							targetTeamId: step.targetTeamId,
							targetScheduleId: step.targetScheduleId,
							targetUserId: step.targetUserId,
							targetNotificationTargetId: step.targetNotificationTargetId,
							timeoutMinutes: step.timeoutMinutes,
							notificationTier: step.notificationTier,
						}),
					),
				});
			});

			// Return updated steps
			return ctx.db.policyEscalationStep.findMany({
				where: { policyId: input.policyId },
				orderBy: { stepNumber: "asc" },
			});
		}),

	// Query: List suppression windows
	listSuppressionWindows: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				activeOnly: z.boolean().default(false),
			}),
		)
		.query(async ({ ctx, input }) => {
			const now = new Date();

			const where: Record<string, unknown> = {
				organizationId: input.organizationId,
			};

			if (input.activeOnly) {
				where.startTime = { lte: now };
				where.endTime = { gte: now };
			}

			return ctx.db.suppressionWindow.findMany({
				where,
				orderBy: { startTime: "desc" },
			});
		}),

	// Mutation: Create suppression window
	createSuppressionWindow: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				name: z.string().min(1).max(255),
				reason: z.string().optional(),
				startTime: z.date(),
				endTime: z.date(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Validate time range
			if (input.startTime >= input.endTime) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "startTime must be before endTime",
				});
			}

			const now = new Date();
			if (input.endTime <= now) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Cannot create suppression window ending in the past",
				});
			}

			// Create suppression window
			return ctx.db.suppressionWindow.create({
				data: {
					organizationId: input.organizationId,
					name: input.name,
					reason: input.reason,
					startTime: input.startTime,
					endTime: input.endTime,
					createdBy: ctx.user.id,
				},
			});
		}),

	// Mutation: Delete suppression window
	deleteSuppressionWindow: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				windowId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify window belongs to org
			const window = await ctx.db.suppressionWindow.findFirst({
				where: {
					id: input.windowId,
					organizationId: input.organizationId,
				},
			});

			if (!window) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Delete window
			await ctx.db.suppressionWindow.delete({
				where: { id: input.windowId },
			});

			return { success: true };
		}),
});
