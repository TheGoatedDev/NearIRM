import { test as authenticatedTest, expect } from "./authenticated";
import { generateOrgData, generateUserData } from "../factories";
import { getTestDb } from "../utils/db-helpers";
import { user, organization, member, session } from "../../src/server/db/schema/better-auth";
import { teams, teamMembers } from "../../src/server/db/schema/teams";
import { eq } from "drizzle-orm";
import { invalidateByReload } from "../utils/cache-helpers";
import { createId } from "@paralleldrive/cuid2";
import crypto from "node:crypto";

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
		const db = await getTestDb();

		// Find the authenticated user for this worker
		const workerIndex = test.info().parallelIndex;
		const userData = generateUserData(workerIndex);

		const [testUser] = await db
			.select({ id: user.id })
			.from(user)
			.where(eq(user.email, userData.email))
			.limit(1);

		const userId = testUser.id;

		// Create organization (varchar(36) - use UUID)
		const orgId = crypto.randomUUID();
		await db.insert(organization).values({
			id: orgId,
			name: orgData.orgName,
			slug: orgData.orgSlug,
			createdAt: new Date(),
		});

		// Create member record (owner role, varchar(36) - use UUID)
		const memberId = crypto.randomUUID();
		await db.insert(member).values({
			id: memberId,
			organizationId: orgId,
			userId: userId,
			role: "owner",
			createdAt: new Date(),
		});

		// Create team (varchar(24) - use CUID2)
		const teamId = createId();
		await db.insert(teams).values({
			id: teamId,
			organizationId: orgId,
			name: orgData.teamName,
		});

		// Add user as team member (varchar(24) - use CUID2)
		const teamMemberId = createId();
		await db.insert(teamMembers).values({
			id: teamMemberId,
			teamId: teamId,
			userId: userId,
			role: "admin",
			addedBy: userId,
		});

		// Set activeOrganizationId on user's session for BetterAuth context
		await db
			.update(session)
			.set({ activeOrganizationId: orgId })
			.where(eq(session.userId, userId));

		// Invalidate tRPC cache to ensure fresh data
		await invalidateByReload(page);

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
