import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import { getDatabaseUrl } from "./container";
import * as alertsSchema from "../../src/server/db/schema/alerts";
import * as betterAuthSchema from "../../src/server/db/schema/better-auth";
import * as notificationsSchema from "../../src/server/db/schema/notifications";
import { eq } from "drizzle-orm";

const schema = {
	...betterAuthSchema,
	...alertsSchema,
	...notificationsSchema,
};

/**
 * Get database connection for tests
 */
export function getTestDb() {
	const databaseUrl = getDatabaseUrl();
	const pool = createPool({ uri: databaseUrl });
	return drizzle(pool, { schema, mode: "default" });
}

/**
 * Clean up specific user test data
 */
export async function cleanupUser(userId: string) {
	const db = getTestDb();
	
	// Delete user (cascade will handle related records)
	await db.delete(betterAuthSchema.user).where(eq(betterAuthSchema.user.id, userId));
}

/**
 * Clean up specific organization test data
 */
export async function cleanupOrganization(orgId: string) {
	const db = getTestDb();
	
	// Delete organization (cascade will handle related records)
	await db.delete(betterAuthSchema.organization).where(eq(betterAuthSchema.organization.id, orgId));
}

/**
 * Get user by email
 */
export async function getUserByEmail(email: string) {
	const db = getTestDb();
	const users = await db.select().from(betterAuthSchema.user).where(eq(betterAuthSchema.user.email, email));
	return users[0];
}

/**
 * Get organization by slug
 */
export async function getOrganizationBySlug(slug: string) {
	const db = getTestDb();
	const orgs = await db.select().from(betterAuthSchema.organization).where(eq(betterAuthSchema.organization.slug, slug));
	return orgs[0];
}
