import crypto from "node:crypto";
import { createId } from "@paralleldrive/cuid2";
import { generateOrgData } from "../factories";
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

		// Use Better Auth's API to set active org (updates both DB and cookie cache).
		// Direct DB updates don't work because Better Auth has cookie-based session
		// caching enabled — the client reads cached session data from cookies and
		// never sees the DB change.
		const response = await page.request.post(
			"http://localhost:3000/api/auth/organization/set-active",
			{
				data: { organizationId: orgId },
			},
		);
		if (!response.ok()) {
			throw new Error(
				`Failed to set active organization: ${response.status()} ${await response.text()}`,
			);
		}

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
