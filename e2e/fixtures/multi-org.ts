/**
 * Multi-org fixture for cross-tenant isolation testing.
 *
 * Provides two fully isolated organization contexts with separate browser
 * contexts and authenticated users. Each org has its own user, org, team,
 * and active session.
 *
 * IMPORTANT: Does NOT extend authenticated fixture because worker-scoped
 * storage state conflicts with creating new browser contexts. Extends
 * Playwright's base test directly.
 */

import { randomUUID } from "node:crypto";
import { createId } from "@paralleldrive/cuid2";
import {
	type BrowserContext,
	test as base,
	expect,
	type Page,
} from "@playwright/test";
import { eq } from "drizzle-orm";
import {
	member,
	organization,
	session,
} from "../../src/server/db/schema/better-auth";
import { teamMembers, teams } from "../../src/server/db/schema/teams";
import { createTestUser } from "../utils/auth-helpers";
import { getTestDb } from "../utils/db-helpers";

export interface OrgFixture {
	context: BrowserContext;
	page: Page;
	orgId: string;
	orgName: string;
	teamId: string;
	teamName: string;
	userId: string;
}

interface MultiOrgFixtures {
	testId: string;
	orgA: OrgFixture;
	orgB: OrgFixture;
}

export const test = base.extend<MultiOrgFixtures>({
	/**
	 * Generate unique test ID for data isolation.
	 */
	testId: async ({}, use) => {
		const id = `e2e-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
		await use(id);
	},

	/**
	 * Organization A fixture with isolated browser context.
	 */
	orgA: async ({ browser, testId }, use) => {
		// Create new browser context with isolated session
		const context = await browser.newContext({
			baseURL: "http://localhost:3000",
		});
		const page = await context.newPage();

		// Generate unique user data
		const email = `org-a-${testId}@e2e-test.local`;
		const password = "TestPassword123!";
		const name = "Org A Owner";

		// Create user in database (verified = true to skip email verification)
		const { userId } = await createTestUser(email, password, name, true);

		// Login via page
		await page.goto("/login");
		await page.fill("#email", email);
		await page.fill("#password", password);
		await page.click('button[type="submit"]');
		await page.waitForURL("**/dashboard**", { timeout: 15000 });

		// Create organization (varchar(36) - use UUID)
		const db = await getTestDb();
		const orgId = randomUUID();
		const orgName = `Organization A ${testId}`;
		await db.insert(organization).values({
			id: orgId,
			name: orgName,
			slug: `org-a-${testId}`,
			createdAt: new Date(),
		});

		// Create member record (owner role, varchar(36) - use UUID)
		const memberId = randomUUID();
		await db.insert(member).values({
			id: memberId,
			organizationId: orgId,
			userId: userId,
			role: "owner",
			createdAt: new Date(),
		});

		// Create team (varchar(24) - use CUID2)
		const teamId = createId();
		const teamName = `Team A ${testId}`;
		await db.insert(teams).values({
			id: teamId,
			organizationId: orgId,
			name: teamName,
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

		// Set activeOrganizationId on user's session
		await db
			.update(session)
			.set({ activeOrganizationId: orgId })
			.where(eq(session.userId, userId));

		// Provide fixture data
		await use({
			context,
			page,
			orgId,
			orgName,
			teamId,
			teamName,
			userId,
		});

		// Cleanup: close browser context
		await context.close();
	},

	/**
	 * Organization B fixture with isolated browser context.
	 */
	orgB: async ({ browser, testId }, use) => {
		// Create new browser context with isolated session
		const context = await browser.newContext({
			baseURL: "http://localhost:3000",
		});
		const page = await context.newPage();

		// Generate unique user data
		const email = `org-b-${testId}@e2e-test.local`;
		const password = "TestPassword123!";
		const name = "Org B Owner";

		// Create user in database (verified = true to skip email verification)
		const { userId } = await createTestUser(email, password, name, true);

		// Login via page
		await page.goto("/login");
		await page.fill("#email", email);
		await page.fill("#password", password);
		await page.click('button[type="submit"]');
		await page.waitForURL("**/dashboard**", { timeout: 15000 });

		// Create organization (varchar(36) - use UUID)
		const db = await getTestDb();
		const orgId = randomUUID();
		const orgName = `Organization B ${testId}`;
		await db.insert(organization).values({
			id: orgId,
			name: orgName,
			slug: `org-b-${testId}`,
			createdAt: new Date(),
		});

		// Create member record (owner role, varchar(36) - use UUID)
		const memberId = randomUUID();
		await db.insert(member).values({
			id: memberId,
			organizationId: orgId,
			userId: userId,
			role: "owner",
			createdAt: new Date(),
		});

		// Create team (varchar(24) - use CUID2)
		const teamId = createId();
		const teamName = `Team B ${testId}`;
		await db.insert(teams).values({
			id: teamId,
			organizationId: orgId,
			name: teamName,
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

		// Set activeOrganizationId on user's session
		await db
			.update(session)
			.set({ activeOrganizationId: orgId })
			.where(eq(session.userId, userId));

		// Provide fixture data
		await use({
			context,
			page,
			orgId,
			orgName,
			teamId,
			teamName,
			userId,
		});

		// Cleanup: close browser context
		await context.close();
	},
});

export { expect };
