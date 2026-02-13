import type { PrismaClient } from "@prisma/client";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { teamNameSchema, teamRoleSchema } from "@/lib/schemas/teams";
import {
	orgGuard,
	orgGuardWithSubscription,
	requireOrgMember,
} from "@/server/api/routers/org-guard";
import { createTRPCRouter } from "@/server/api/trpc";

// Prisma transaction client type
type TransactionClient = Omit<
	PrismaClient,
	"$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

// Helper function to create audit log entries
async function createAuditEntry(
	tx: TransactionClient,
	teamId: string,
	action: string,
	actorId: string,
	targetUserId?: string,
	metadata?: Record<string, unknown>,
) {
	await tx.teamAuditLog.create({
		data: {
			teamId,
			action,
			actorId,
			targetUserId,
			metadata: metadata ? JSON.stringify(metadata) : null,
		} as never,
	});
}

export const teamsRouter = createTRPCRouter({
	// Query: List all non-archived teams in organization
	list: orgGuard.query(async ({ ctx, input }) => {
		const teamsList = await ctx.db.team.findMany({
			where: {
				organizationId: input.organizationId,
				isArchived: false,
			},
			include: {
				_count: {
					select: { teamMembers: true },
				},
			},
			orderBy: { createdAt: "desc" },
		});

		return teamsList.map(
			({
				_count,
				...team
			}: {
				_count: { teamMembers: number };
				id: string;
				organizationId: string;
				name: string;
				description: string | null;
				isArchived: boolean;
				createdAt: Date;
				updatedAt: Date | null;
			}) => ({
				...team,
				memberCount: _count.teamMembers,
			}),
		);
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
			const team = await ctx.db.team.findFirst({
				where: {
					id: input.teamId,
					organizationId: input.organizationId,
				},
				include: {
					teamMembers: {
						include: {
							user: {
								select: { name: true, email: true },
							},
						},
					},
				},
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Transform to match existing return shape
			const { teamMembers, ...teamData } = team;
			return {
				...teamData,
				members: teamMembers.map(
					(m: {
						id: string;
						userId: string;
						role: string;
						addedAt: Date;
						user: { name: string | null; email: string };
					}) => ({
						id: m.id,
						userId: m.userId,
						role: m.role,
						addedAt: m.addedAt,
						userName: m.user.name,
						userEmail: m.user.email,
					}),
				),
			};
		}),

	// Query: List teams the current user belongs to
	listMyTeams: orgGuard.query(async ({ ctx, input }) => {
		const myTeams = await ctx.db.team.findMany({
			where: {
				organizationId: input.organizationId,
				isArchived: false,
				teamMembers: {
					some: { userId: ctx.user.id },
				},
			},
			include: {
				teamMembers: {
					where: { userId: ctx.user.id },
					select: { role: true },
				},
			},
			orderBy: { createdAt: "desc" },
		});

		return myTeams.map(
			({
				teamMembers,
				...team
			}: {
				teamMembers: Array<{ role: string }>;
				id: string;
				organizationId: string;
				name: string;
				description: string | null;
				isArchived: boolean;
				createdAt: Date;
				updatedAt: Date | null;
			}) => ({
				...team,
				role: teamMembers[0]?.role ?? "member",
			}),
		);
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
			const team = await ctx.db.team.findFirst({
				where: {
					id: input.teamId,
					organizationId: input.organizationId,
				},
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			const members = await ctx.db.teamMember.findMany({
				where: { teamId: input.teamId },
				include: {
					user: {
						select: { name: true, email: true, image: true },
					},
				},
				orderBy: { addedAt: "asc" },
			});

			return members.map(
				(m: {
					id: string;
					userId: string;
					role: string;
					addedAt: Date;
					user: { name: string | null; email: string; image: string | null };
				}) => ({
					id: m.id,
					userId: m.userId,
					role: m.role,
					addedAt: m.addedAt,
					userName: m.user.name,
					userEmail: m.user.email,
					userImage: m.user.image,
				}),
			);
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
			const orgMembers = await ctx.db.member.findMany({
				where: { organizationId: input.organizationId },
				include: {
					user: {
						select: { name: true, email: true, image: true },
					},
				},
			});

			// Transform to match existing return shape
			const result = orgMembers.map(
				(m: {
					userId: string;
					role: string;
					user: { name: string | null; email: string; image: string | null };
				}) => ({
					userId: m.userId,
					userName: m.user.name,
					userEmail: m.user.email,
					userImage: m.user.image,
					role: m.role,
				}),
			);

			// If excludeTeamId provided, filter out users already in that team
			if (input.excludeTeamId) {
				const teamMemberIds = await ctx.db.teamMember.findMany({
					where: { teamId: input.excludeTeamId },
					select: { userId: true },
				});

				const excludeIds = new Set(
					teamMemberIds.map((m: { userId: string }) => m.userId),
				);
				return result.filter(
					(m: { userId: string }) => !excludeIds.has(m.userId),
				);
			}

			return result;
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
			let teamId = "";

			// Use transaction to ensure atomicity
			await ctx.db.$transaction(async (tx: TransactionClient) => {
				// Create team
				const team = await tx.team.create({
					data: {
						organizationId: input.organizationId,
						name: input.name,
						description: input.description,
						isArchived: false,
					} as never,
				});
				teamId = team.id;

				// Add creator as team admin
				await tx.teamMember.create({
					data: {
						teamId,
						userId: ctx.user.id,
						role: "admin",
						addedBy: ctx.user.id,
					} as never,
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
			const createdTeam = await ctx.db.team.findFirst({
				where: { id: teamId },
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
			const team = await ctx.db.team.findFirst({
				where: {
					id: input.teamId,
					organizationId: input.organizationId,
				},
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Update team
			await ctx.db.$transaction(async (tx: TransactionClient) => {
				const updateData: { name?: string; description?: string } = {};
				if (input.name !== undefined) updateData.name = input.name;
				if (input.description !== undefined)
					updateData.description = input.description;

				await tx.team.update({
					where: { id: input.teamId },
					data: updateData,
				});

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
			const updatedTeam = await ctx.db.team.findFirst({
				where: { id: input.teamId },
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
			const team = await ctx.db.team.findFirst({
				where: {
					id: input.teamId,
					organizationId: input.organizationId,
				},
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Archive team
			await ctx.db.$transaction(async (tx: TransactionClient) => {
				await tx.team.update({
					where: { id: input.teamId },
					data: { isArchived: true },
				});

				// Create audit log entry
				await createAuditEntry(tx, input.teamId, "team_archived", ctx.user.id);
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
			const team = await ctx.db.team.findFirst({
				where: {
					id: input.teamId,
					organizationId: input.organizationId,
				},
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Verify target user is org member
			await requireOrgMember(ctx.db, input.userId, input.organizationId);

			// Verify user not already in team
			const existingMember = await ctx.db.teamMember.findFirst({
				where: {
					teamId: input.teamId,
					userId: input.userId,
				},
			});

			if (existingMember) {
				throw new TRPCError({
					code: "BAD_REQUEST",
					message: "User is already a member of this team",
				});
			}

			// Add member to team
			await ctx.db.$transaction(async (tx: TransactionClient) => {
				await tx.teamMember.create({
					data: {
						teamId: input.teamId,
						userId: input.userId,
						role: input.role,
						addedBy: ctx.user.id,
					} as never,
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
			const team = await ctx.db.team.findFirst({
				where: {
					id: input.teamId,
					organizationId: input.organizationId,
				},
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get the member to remove
			const memberToRemove = await ctx.db.teamMember.findFirst({
				where: {
					teamId: input.teamId,
					userId: input.userId,
				},
			});

			if (!memberToRemove) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "User is not a member of this team",
				});
			}

			// If removing an admin, check if they're the last admin
			if (memberToRemove.role === "admin") {
				const adminCount = await ctx.db.teamMember.count({
					where: {
						teamId: input.teamId,
						role: "admin",
					},
				});

				if (adminCount === 1) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message:
							"Cannot remove the last admin from a team. Add another admin first.",
					});
				}
			}

			// Remove member from team
			await ctx.db.$transaction(async (tx: TransactionClient) => {
				await tx.teamMember.deleteMany({
					where: {
						teamId: input.teamId,
						userId: input.userId,
					},
				});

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
			const team = await ctx.db.team.findFirst({
				where: {
					id: input.teamId,
					organizationId: input.organizationId,
				},
			});

			if (!team) {
				throw new TRPCError({ code: "NOT_FOUND" });
			}

			// Get current member
			const currentMember = await ctx.db.teamMember.findFirst({
				where: {
					teamId: input.teamId,
					userId: input.userId,
				},
			});

			if (!currentMember) {
				throw new TRPCError({
					code: "NOT_FOUND",
					message: "User is not a member of this team",
				});
			}

			// If demoting from admin, verify not last admin
			if (currentMember.role === "admin" && input.newRole === "member") {
				const adminCount = await ctx.db.teamMember.count({
					where: {
						teamId: input.teamId,
						role: "admin",
					},
				});

				if (adminCount === 1) {
					throw new TRPCError({
						code: "BAD_REQUEST",
						message: "Cannot demote the last admin. Add another admin first.",
					});
				}
			}

			// Update role
			await ctx.db.$transaction(async (tx: TransactionClient) => {
				await tx.teamMember.updateMany({
					where: {
						teamId: input.teamId,
						userId: input.userId,
					},
					data: { role: input.newRole },
				});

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
