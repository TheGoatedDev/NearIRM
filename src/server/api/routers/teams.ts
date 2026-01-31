import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, sql } from "drizzle-orm";
import { z } from "zod";
import {
	orgGuard,
	orgGuardWithSubscription,
	requireOrgMember,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";
import { teams, teamMembers, teamAuditLog } from "@/server/db/schema/teams";
import { member, user } from "@/server/db/schema/better-auth";
import { db } from "@/server/db";

// Validation schemas
const teamNameSchema = z.string().min(3).max(100);
const teamRoleSchema = z.enum(["member", "admin"]);

// Helper function to create audit log entries
async function createAuditEntry(
	tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
	teamId: string,
	action: string,
	actorId: string,
	targetUserId?: string,
	metadata?: Record<string, unknown>,
) {
	await tx.insert(teamAuditLog).values({
		id: createId(),
		teamId,
		action,
		actorId,
		targetUserId,
		metadata: metadata ? JSON.stringify(metadata) : null,
	});
}

export const teamsRouter = createTRPCRouter({
	// Query: List all non-archived teams in organization
	list: orgGuard.query(async ({ ctx, input }) => {
		const teamsList = await ctx.db
			.select({
				id: teams.id,
				name: teams.name,
				description: teams.description,
				createdAt: teams.createdAt,
				updatedAt: teams.updatedAt,
				memberCount: sql<number>`count(${teamMembers.id})`,
			})
			.from(teams)
			.leftJoin(teamMembers, eq(teams.id, teamMembers.teamId))
			.where(
				and(
					eq(teams.organizationId, input.organizationId),
					eq(teams.isArchived, false),
				),
			)
			.groupBy(teams.id)
			.orderBy(desc(teams.createdAt));

		return teamsList;
	}),

	// Query: Get single team with members
	get: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				teamId: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			// Verify team belongs to organization
			const team = await ctx.db.query.teams.findFirst({
				where: and(
					eq(teams.id, input.teamId),
					eq(teams.organizationId, input.organizationId),
				),
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get members with user details
			const members = await ctx.db
				.select({
					id: teamMembers.id,
					userId: teamMembers.userId,
					role: teamMembers.role,
					addedAt: teamMembers.addedAt,
					userName: user.name,
					userEmail: user.email,
				})
				.from(teamMembers)
				.innerJoin(user, eq(teamMembers.userId, user.id))
				.where(eq(teamMembers.teamId, input.teamId));

			return {
				...team,
				members,
			};
		}),

	// Query: List teams the current user belongs to
	listMyTeams: orgGuard.query(async ({ ctx, input }) => {
		const myTeams = await ctx.db
			.select({
				id: teams.id,
				name: teams.name,
				description: teams.description,
				role: teamMembers.role,
				createdAt: teams.createdAt,
			})
			.from(teams)
			.innerJoin(teamMembers, eq(teams.id, teamMembers.teamId))
			.where(
				and(
					eq(teams.organizationId, input.organizationId),
					eq(teamMembers.userId, ctx.user.id),
					eq(teams.isArchived, false),
				),
			)
			.orderBy(desc(teams.createdAt));

		return myTeams;
	}),

	// Query: Get members of a team
	getMembers: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				teamId: z.string().min(1),
			}),
		)
		.query(async ({ ctx, input }) => {
			// Verify team belongs to organization
			const team = await ctx.db.query.teams.findFirst({
				where: and(
					eq(teams.id, input.teamId),
					eq(teams.organizationId, input.organizationId),
				),
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			const members = await ctx.db
				.select({
					id: teamMembers.id,
					userId: teamMembers.userId,
					role: teamMembers.role,
					addedAt: teamMembers.addedAt,
					userName: user.name,
					userEmail: user.email,
					userImage: user.image,
				})
				.from(teamMembers)
				.innerJoin(user, eq(teamMembers.userId, user.id))
				.where(eq(teamMembers.teamId, input.teamId))
				.orderBy(teamMembers.addedAt);

			return members;
		}),

	// Query: List organization members (for add-member dropdown)
	listOrgMembers: orgGuard
		.input(
			z.object({
				organizationId: z.string().min(1),
				excludeTeamId: z.string().optional(),
			}),
		)
		.query(async ({ ctx, input }) => {
			// Get all org members with user details
			const orgMembers = await ctx.db
				.select({
					userId: member.userId,
					userName: user.name,
					userEmail: user.email,
					userImage: user.image,
					role: member.role,
				})
				.from(member)
				.innerJoin(user, eq(member.userId, user.id))
				.where(eq(member.organizationId, input.organizationId));

			// If excludeTeamId provided, filter out users already in that team
			if (input.excludeTeamId) {
				const teamMemberIds = await ctx.db
					.select({ userId: teamMembers.userId })
					.from(teamMembers)
					.where(eq(teamMembers.teamId, input.excludeTeamId));

				const excludeIds = new Set(teamMemberIds.map((m) => m.userId));
				return orgMembers.filter((m) => !excludeIds.has(m.userId));
			}

			return orgMembers;
		}),

	// Mutation: Create new team
	create: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				name: teamNameSchema,
				description: z.string().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const teamId = createId();

			// Use transaction to ensure atomicity
			await ctx.db.transaction(async (tx) => {
				// Create team
				await tx.insert(teams).values({
					id: teamId,
					organizationId: input.organizationId,
					name: input.name,
					description: input.description,
					isArchived: false,
				});

				// Add creator as team admin
				await tx.insert(teamMembers).values({
					id: createId(),
					teamId,
					userId: ctx.user.id,
					role: "admin",
					addedBy: ctx.user.id,
				});

				// Create audit log entry
				await createAuditEntry(
					tx,
					teamId,
					"team_created",
					ctx.user.id,
					undefined,
					{
						name: input.name,
						description: input.description,
					},
				);
			});

			// Return the created team
			const createdTeam = await ctx.db.query.teams.findFirst({
				where: eq(teams.id, teamId),
			});

			return createdTeam;
		}),

	// Mutation: Update team name/description
	update: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				teamId: z.string().min(1),
				name: teamNameSchema.optional(),
				description: z.string().optional(),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify team belongs to org
			const team = await ctx.db.query.teams.findFirst({
				where: and(
					eq(teams.id, input.teamId),
					eq(teams.organizationId, input.organizationId),
				),
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Update team
			await ctx.db.transaction(async (tx) => {
				const updateData: { name?: string; description?: string } = {};
				if (input.name !== undefined) updateData.name = input.name;
				if (input.description !== undefined)
					updateData.description = input.description;

				await tx
					.update(teams)
					.set(updateData)
					.where(eq(teams.id, input.teamId));

				// Create audit log entry
				await createAuditEntry(
					tx,
					input.teamId,
					"team_updated",
					ctx.user.id,
					undefined,
					updateData,
				);
			});

			// Return updated team
			const updatedTeam = await ctx.db.query.teams.findFirst({
				where: eq(teams.id, input.teamId),
			});

			return updatedTeam;
		}),

	// Mutation: Archive a team (soft delete)
	archive: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				teamId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify team belongs to org
			const team = await ctx.db.query.teams.findFirst({
				where: and(
					eq(teams.id, input.teamId),
					eq(teams.organizationId, input.organizationId),
				),
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Archive team
			await ctx.db.transaction(async (tx) => {
				await tx
					.update(teams)
					.set({ isArchived: true })
					.where(eq(teams.id, input.teamId));

				// Create audit log entry
				await createAuditEntry(
					tx,
					input.teamId,
					"team_archived",
					ctx.user.id,
				);
			});
		}),

	// Mutation: Add org member to team
	addMember: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				teamId: z.string().min(1),
				userId: z.string().min(1),
				role: teamRoleSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify team belongs to org
			const team = await ctx.db.query.teams.findFirst({
				where: and(
					eq(teams.id, input.teamId),
					eq(teams.organizationId, input.organizationId),
				),
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Verify target user is org member
			await requireOrgMember(ctx.db, input.userId, input.organizationId);

			// Verify user not already in team
			const existingMember = await ctx.db.query.teamMembers.findFirst({
				where: and(
					eq(teamMembers.teamId, input.teamId),
					eq(teamMembers.userId, input.userId),
				),
			});

			if (existingMember) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "User is already a member of this team",
				});
			}

			// Add member to team
			await ctx.db.transaction(async (tx) => {
				await tx.insert(teamMembers).values({
					id: createId(),
					teamId: input.teamId,
					userId: input.userId,
					role: input.role,
					addedBy: ctx.user.id,
				});

				// Create audit log entry
				await createAuditEntry(
					tx,
					input.teamId,
					"member_added",
					ctx.user.id,
					input.userId,
					{ role: input.role },
				);
			});
		}),

	// Mutation: Remove member from team
	removeMember: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				teamId: z.string().min(1),
				userId: z.string().min(1),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify team belongs to org
			const team = await ctx.db.query.teams.findFirst({
				where: and(
					eq(teams.id, input.teamId),
					eq(teams.organizationId, input.organizationId),
				),
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get the member to remove
			const memberToRemove = await ctx.db.query.teamMembers.findFirst({
				where: and(
					eq(teamMembers.teamId, input.teamId),
					eq(teamMembers.userId, input.userId),
				),
			});

			if (!memberToRemove) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "User is not a member of this team",
				});
			}

			// If removing an admin, check if they're the last admin
			if (memberToRemove.role === "admin") {
				const adminCount = await ctx.db
					.select({ count: sql<number>`count(*)` })
					.from(teamMembers)
					.where(
						and(
							eq(teamMembers.teamId, input.teamId),
							eq(teamMembers.role, "admin"),
						),
					);

				if (adminCount[0]?.count === 1) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							"Cannot remove the last admin from a team. Add another admin first.",
					});
				}
			}

			// Remove member from team
			await ctx.db.transaction(async (tx) => {
				await tx
					.delete(teamMembers)
					.where(
						and(
							eq(teamMembers.teamId, input.teamId),
							eq(teamMembers.userId, input.userId),
						),
					);

				// Create audit log entry
				await createAuditEntry(
					tx,
					input.teamId,
					"member_removed",
					ctx.user.id,
					input.userId,
					{ role: memberToRemove.role },
				);
			});
		}),

	// Mutation: Update member's team role
	updateMemberRole: orgGuardWithSubscription
		.input(
			z.object({
				organizationId: z.string().min(1),
				teamId: z.string().min(1),
				userId: z.string().min(1),
				newRole: teamRoleSchema,
			}),
		)
		.mutation(async ({ ctx, input }) => {
			// Verify team belongs to org
			const team = await ctx.db.query.teams.findFirst({
				where: and(
					eq(teams.id, input.teamId),
					eq(teams.organizationId, input.organizationId),
				),
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get current member
			const currentMember = await ctx.db.query.teamMembers.findFirst({
				where: and(
					eq(teamMembers.teamId, input.teamId),
					eq(teamMembers.userId, input.userId),
				),
			});

			if (!currentMember) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "User is not a member of this team",
				});
			}

			// If demoting from admin, verify not last admin
			if (
				currentMember.role === "admin" &&
				input.newRole === "member"
			) {
				const adminCount = await ctx.db
					.select({ count: sql<number>`count(*)` })
					.from(teamMembers)
					.where(
						and(
							eq(teamMembers.teamId, input.teamId),
							eq(teamMembers.role, "admin"),
						),
					);

				if (adminCount[0]?.count === 1) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							"Cannot demote the last admin. Add another admin first.",
					});
				}
			}

			// Update role
			await ctx.db.transaction(async (tx) => {
				await tx
					.update(teamMembers)
					.set({ role: input.newRole })
					.where(
						and(
							eq(teamMembers.teamId, input.teamId),
							eq(teamMembers.userId, input.userId),
						),
					);

				// Create audit log entry
				await createAuditEntry(
					tx,
					input.teamId,
					"role_changed",
					ctx.user.id,
					input.userId,
					{
						oldRole: currentMember.role,
						newRole: input.newRole,
					},
				);
			});
		}),
});
