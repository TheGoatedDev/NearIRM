import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { and, desc, eq, gte, lte, sql } from "drizzle-orm";
import { z } from "zod";
import {
	orgGuard,
	orgGuardWithSubscription,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import { member } from "@/server/db/schema/better-auth";
import { notificationTargets } from "@/server/db/schema/notifications";
import {
	notificationPolicies,
	policyEscalationSteps,
	suppressionWindows,
} from "@/server/db/schema/policies";
import { schedules } from "@/server/db/schema/schedules";
import { teams } from "@/server/db/schema/teams";

// ============================================================================
// Validation Schemas
// ============================================================================

const labelMatcherSchema = z.object({
	key: z.string().min(1),
	value: z.string(), // "*" for key-exists
	operator: z.enum(["equals", "exists"]),
});

const matchingRulesSchema = z.object({
	severity: z
		.array(z.enum(["critical", "high", "medium", "low", "info"]))
		.optional(),
	sources: z.array(z.string()).optional(),
	labels: z.array(labelMatcherSchema).optional(),
});

const escalationStepSchema = z.object({
	targetType: z.enum(["team", "schedule", "user", "target"]),
	targetTeamId: z.string().optional(),
	targetScheduleId: z.string().optional(),
	targetUserId: z.string().optional(),
	targetNotificationTargetId: z.string().optional(),
	timeoutMinutes: z.number().int().min(1).max(1440), // 1 min to 24 hours
	notificationTier: z
		.enum(["standard", "important", "critical"])
		.default("standard"),
});

// ============================================================================
// Router
// ============================================================================

export const policiesRouter = createTRPCRouter({
	// Query: List all policies in organization
	list: orgGuard.query(async ({ ctx, input }) => {
		const policiesList = await ctx.db
			.select({
				id: notificationPolicies.id,
				name: notificationPolicies.name,
				description: notificationPolicies.description,
				position: notificationPolicies.position,
				isActive: notificationPolicies.isActive,
				isDefault: notificationPolicies.isDefault,
				matchingRules: notificationPolicies.matchingRules,
				createdAt: notificationPolicies.createdAt,
				updatedAt: notificationPolicies.updatedAt,
				stepCount: sql<number>`count(distinct ${policyEscalationSteps.id})`,
			})
			.from(notificationPolicies)
			.leftJoin(
				policyEscalationSteps,
				eq(notificationPolicies.id, policyEscalationSteps.policyId),
			)
			.where(eq(notificationPolicies.organizationId, input.organizationId))
			.groupBy(notificationPolicies.id)
			.orderBy(notificationPolicies.position);

		return policiesList;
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
			const policy = await ctx.db.query.notificationPolicies.findFirst({
				where: and(
					eq(notificationPolicies.id, input.policyId),
					eq(notificationPolicies.organizationId, input.organizationId),
				),
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get escalation steps
			const steps = await ctx.db.query.policyEscalationSteps.findMany({
				where: eq(policyEscalationSteps.policyId, input.policyId),
				orderBy: [policyEscalationSteps.stepNumber],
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
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const policyId = createId();

			await ctx.db.transaction(async (tx) => {
				// Get max position for org
				const maxPositionResult = await tx
					.select({
						maxPosition: sql<number>`COALESCE(MAX(${notificationPolicies.position}), -1)`,
					})
					.from(notificationPolicies)
					.where(eq(notificationPolicies.organizationId, input.organizationId));

				const newPosition = (maxPositionResult[0]?.maxPosition ?? -1) + 1;

				// Insert policy
				await tx.insert(notificationPolicies).values({
					id: policyId,
					organizationId: input.organizationId,
					name: input.name,
					description: input.description,
					position: newPosition,
					isActive: true,
					isDefault: false,
					matchingRules: input.matchingRules,
				});

				// Insert escalation steps
				const stepValues = input.escalationSteps.map((step, index) => ({
					id: createId(),
					policyId,
					stepNumber: index + 1,
					targetType: step.targetType,
					targetTeamId: step.targetTeamId,
					targetScheduleId: step.targetScheduleId,
					targetUserId: step.targetUserId,
					targetNotificationTargetId: step.targetNotificationTargetId,
					timeoutMinutes: step.timeoutMinutes,
					notificationTier: step.notificationTier,
				}));

				await tx.insert(policyEscalationSteps).values(stepValues);
			});

			// Return created policy with steps
			const createdPolicy = await ctx.db.query.notificationPolicies.findFirst({
				where: eq(notificationPolicies.id, policyId),
				with: {
					escalationSteps: {
						orderBy: [policyEscalationSteps.stepNumber],
					},
				},
			});

			return createdPolicy;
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
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify policy belongs to org
			const policy = await ctx.db.query.notificationPolicies.findFirst({
				where: and(
					eq(notificationPolicies.id, input.policyId),
					eq(notificationPolicies.organizationId, input.organizationId),
				),
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Build update object (excluding isDefault and position)
			const updateData: {
				name?: string;
				description?: string | null;
				matchingRules?: z.infer<typeof matchingRulesSchema>;
			} = {};
			if (input.name !== undefined) updateData.name = input.name;
			if (input.description !== undefined)
				updateData.description = input.description;
			if (input.matchingRules !== undefined)
				updateData.matchingRules = input.matchingRules;

			if (Object.keys(updateData).length === 0) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "No updates provided",
				});
			}

			// Update policy
			await ctx.db
				.update(notificationPolicies)
				.set(updateData)
				.where(eq(notificationPolicies.id, input.policyId));

			// Return updated policy
			const updatedPolicy = await ctx.db.query.notificationPolicies.findFirst({
				where: eq(notificationPolicies.id, input.policyId),
			});

			return updatedPolicy;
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
			const policy = await ctx.db.query.notificationPolicies.findFirst({
				where: and(
					eq(notificationPolicies.id, input.policyId),
					eq(notificationPolicies.organizationId, input.organizationId),
				),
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

			await ctx.db.transaction(async (tx) => {
				// Delete policy (cascade deletes steps)
				await tx
					.delete(notificationPolicies)
					.where(eq(notificationPolicies.id, input.policyId));

				// Renormalize positions for remaining policies
				const remainingPolicies = await tx
					.select({ id: notificationPolicies.id })
					.from(notificationPolicies)
					.where(eq(notificationPolicies.organizationId, input.organizationId))
					.orderBy(notificationPolicies.position);

				// Update each policy to sequential positions
				for (let i = 0; i < remainingPolicies.length; i++) {
					const policy = remainingPolicies[i];
					if (!policy) continue;
					await tx
						.update(notificationPolicies)
						.set({ position: i })
						.where(eq(notificationPolicies.id, policy.id));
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
			const policy = await ctx.db.query.notificationPolicies.findFirst({
				where: and(
					eq(notificationPolicies.id, input.policyId),
					eq(notificationPolicies.organizationId, input.organizationId),
				),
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

			await ctx.db.transaction(async (tx) => {
				// Load all org policies ordered by position
				const allPolicies = await tx
					.select({
						id: notificationPolicies.id,
						isDefault: notificationPolicies.isDefault,
					})
					.from(notificationPolicies)
					.where(eq(notificationPolicies.organizationId, input.organizationId))
					.orderBy(notificationPolicies.position);

				// Remove target policy from list
				const targetIndex = allPolicies.findIndex(
					(p) => p.id === input.policyId,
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
					await tx
						.update(notificationPolicies)
						.set({ position: i })
						.where(eq(notificationPolicies.id, policy.id));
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
			const policy = await ctx.db.query.notificationPolicies.findFirst({
				where: and(
					eq(notificationPolicies.id, input.policyId),
					eq(notificationPolicies.organizationId, input.organizationId),
				),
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
			await ctx.db
				.update(notificationPolicies)
				.set({ isActive: input.isActive })
				.where(eq(notificationPolicies.id, input.policyId));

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
			const existingDefault = await ctx.db.query.notificationPolicies.findFirst(
				{
					where: and(
						eq(notificationPolicies.organizationId, input.organizationId),
						eq(notificationPolicies.isDefault, true),
					),
				},
			);

			if (existingDefault) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "Default policy already exists for this organization",
				});
			}

			const policyId = createId();

			await ctx.db.transaction(async (tx) => {
				// Create default policy
				await tx.insert(notificationPolicies).values({
					id: policyId,
					organizationId: input.organizationId,
					name: "Default Policy (catch-all)",
					description:
						"This policy matches all alerts that don't match other policies",
					position: 999999,
					isActive: true,
					isDefault: true,
					matchingRules: {}, // Empty = matches all
				});

				// Create one no-op step
				await tx.insert(policyEscalationSteps).values({
					id: createId(),
					policyId,
					stepNumber: 1,
					targetType: "team",
					targetTeamId: null,
					targetScheduleId: null,
					targetUserId: null,
					timeoutMinutes: 60,
					notificationTier: "standard",
				});
			});

			// Return created policy
			const createdPolicy = await ctx.db.query.notificationPolicies.findFirst({
				where: eq(notificationPolicies.id, policyId),
				with: {
					escalationSteps: true,
				},
			});

			return createdPolicy;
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
			const policy = await ctx.db.query.notificationPolicies.findFirst({
				where: and(
					eq(notificationPolicies.id, input.policyId),
					eq(notificationPolicies.organizationId, input.organizationId),
				),
			});

			if (!policy) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Validate target references
			for (const step of input.escalationSteps) {
				if (step.targetType === "team" && step.targetTeamId) {
					const team = await ctx.db.query.teams.findFirst({
						where: and(
							eq(teams.id, step.targetTeamId),
							eq(teams.organizationId, input.organizationId),
						),
					});
					if (!team) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `Team ${step.targetTeamId} not found in organization`,
						});
					}
				}

				if (step.targetType === "schedule" && step.targetScheduleId) {
					const schedule = await ctx.db.query.schedules.findFirst({
						where: and(
							eq(schedules.id, step.targetScheduleId),
							eq(schedules.organizationId, input.organizationId),
						),
					});
					if (!schedule) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `Schedule ${step.targetScheduleId} not found in organization`,
						});
					}
				}

				if (step.targetType === "user" && step.targetUserId) {
					const membership = await ctx.db.query.member.findFirst({
						where: and(
							eq(member.userId, step.targetUserId),
							eq(member.organizationId, input.organizationId),
						),
					});
					if (!membership) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `User ${step.targetUserId} is not a member of this organization`,
						});
					}
				}

				if (step.targetType === "target" && step.targetNotificationTargetId) {
					const target = await ctx.db.query.notificationTargets.findFirst({
						where: and(
							eq(notificationTargets.id, step.targetNotificationTargetId),
							eq(notificationTargets.organizationId, input.organizationId),
						),
					});
					if (!target) {
						throw new TRPCError({
							code: "BAD_REQUEST",
							message: `Notification target ${step.targetNotificationTargetId} not found in organization`,
						});
					}
				}
			}

			await ctx.db.transaction(async (tx) => {
				// Delete existing steps
				await tx
					.delete(policyEscalationSteps)
					.where(eq(policyEscalationSteps.policyId, input.policyId));

				// Insert new steps
				const stepValues = input.escalationSteps.map((step, index) => ({
					id: createId(),
					policyId: input.policyId,
					stepNumber: index + 1,
					targetType: step.targetType,
					targetTeamId: step.targetTeamId,
					targetScheduleId: step.targetScheduleId,
					targetUserId: step.targetUserId,
					targetNotificationTargetId: step.targetNotificationTargetId,
					timeoutMinutes: step.timeoutMinutes,
					notificationTier: step.notificationTier,
				}));

				await tx.insert(policyEscalationSteps).values(stepValues);
			});

			// Return updated steps
			const updatedSteps = await ctx.db.query.policyEscalationSteps.findMany({
				where: eq(policyEscalationSteps.policyId, input.policyId),
				orderBy: [policyEscalationSteps.stepNumber],
			});

			return updatedSteps;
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

			const whereConditions = [
				eq(suppressionWindows.organizationId, input.organizationId),
			];

			if (input.activeOnly) {
				whereConditions.push(lte(suppressionWindows.startTime, now));
				whereConditions.push(gte(suppressionWindows.endTime, now));
			}

			const windows = await ctx.db
				.select()
				.from(suppressionWindows)
				.where(and(...whereConditions))
				.orderBy(desc(suppressionWindows.startTime));

			return windows;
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
			const windowId = createId();
			await ctx.db.insert(suppressionWindows).values({
				id: windowId,
				organizationId: input.organizationId,
				name: input.name,
				reason: input.reason,
				startTime: input.startTime,
				endTime: input.endTime,
				createdBy: ctx.user.id,
			});

			// Return created window
			const createdWindow = await ctx.db.query.suppressionWindows.findFirst({
				where: eq(suppressionWindows.id, windowId),
			});

			return createdWindow;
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
			const window = await ctx.db.query.suppressionWindows.findFirst({
				where: and(
					eq(suppressionWindows.id, input.windowId),
					eq(suppressionWindows.organizationId, input.organizationId),
				),
			});

			if (!window) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Delete window
			await ctx.db
				.delete(suppressionWindows)
				.where(eq(suppressionWindows.id, input.windowId));

			return { success: true };
		}),
});
