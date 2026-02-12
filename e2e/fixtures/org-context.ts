import crypto from "node:crypto";
import { createId } from "@paralleldrive/cuid2";
import { generateOrgData, generateUserData } from "../factories";
import { getTestPrisma } from "../utils/db-helpers";
import { test as authenticatedTest, expect } from "./authenticated";

export interface OrgContext {
	userId: string;
	orgId: string;
	orgName: string;
	orgSlug: string;
	teamId: string;
	teamName: string;
}

export const test = authenticatedTest.extend<{ orgContext: OrgContext }>({
	orgContext: async ({ page, testId }, use) => {
		// Generate organization data unique to this test
		const orgData = generateOrgData(testId);

		// Get database connection
		const prisma = await getTestPrisma();

		// Find the authenticated user for this worker
		// The authenticated fixture creates users with pattern: worker{N}@e2e-auth.local
		const workerIndex = test.info().parallelIndex;
		const workerEmail = `worker${workerIndex}@e2e-auth.local`;

		const testUser = await prisma.user.findFirst({
			where: { email: workerEmail },
			select: { id: true },
		});

		if (!testUser) {
			throw new Error(`Test user not found for email: ${workerEmail}`);
		}

		const userId = testUser.id;

		// Create organization (varchar(36) - use UUID)
		const orgId = crypto.randomUUID();
		await prisma.organization.create({
			data: {
				id: orgId,
				name: orgData.orgName,
				slug: orgData.orgSlug,
				createdAt: new Date(),
			},
		});

		// Create member record (owner role, varchar(36) - use UUID)
		const memberId = crypto.randomUUID();
		await prisma.member.create({
			data: {
				id: memberId,
				organizationId: orgId,
				userId: userId,
				role: "owner",
				createdAt: new Date(),
			},
		});

		// Create team (varchar(24) - use CUID2)
		const teamId = createId();
		await prisma.team.create({
			data: {
				id: teamId,
				organizationId: orgId,
				name: orgData.teamName,
			},
		});

		// Add user as team member (varchar(24) - use CUID2)
		const teamMemberId = createId();
		await prisma.teamMember.create({
			data: {
				id: teamMemberId,
				teamId: teamId,
				userId: userId,
				role: "admin",
				addedBy: userId,
			},
		});

		// Set activeOrganizationId on user's session for BetterAuth context
		await prisma.session.updateMany({
			where: { userId },
			data: { activeOrganizationId: orgId },
		});

		// No cache invalidation needed — the page hasn't navigated yet
		// (it's at about:blank with auth storage state). The first
		// page.goto() in the test will load fresh data with the
		// correct activeOrganizationId already set on the session.

		// Provide org context to test
		await use({
			userId,
			orgId,
			orgName: orgData.orgName,
			orgSlug: orgData.orgSlug,
			teamId,
			teamName: orgData.teamName,
		});
	},
});

export { expect };
export type { OrgContext };
