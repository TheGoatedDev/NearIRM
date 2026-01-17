import { chromium, type FullConfig } from "@playwright/test";
import { getTestDb } from "../utils/db-helpers";
import { generateTestUserData, generateTestOrgData } from "../utils/test-data";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	user,
	organization,
	member,
	session,
} from "../../src/server/db/schema/better-auth";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Set up authenticated state for tests
 * This runs after global-setup.ts
 */
async function setupAuth(config: FullConfig) {
	console.log("🔐 Setting up authentication state...");

	const { baseURL } = config.projects[0]!.use;

	// Create test user and organization in database
	const db = getTestDb();
	const userData = generateTestUserData();
	const orgData = generateTestOrgData();

	try {
		// Insert test user
		await db.insert(user).values({
			id: userData.id,
			name: userData.name,
			email: userData.email,
			emailVerified: userData.emailVerified,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		console.log(`✅ Test user created: ${userData.email}`);

		// Insert test organization
		await db.insert(organization).values({
			id: orgData.id,
			name: orgData.name,
			slug: orgData.slug,
			createdAt: new Date(),
		});

		console.log(`✅ Test organization created: ${orgData.slug}`);

		// Link user to organization
		await db.insert(member).values({
			id: `member-${userData.id}`,
			organizationId: orgData.id,
			userId: userData.id,
			role: "owner",
			createdAt: new Date(),
		});

		console.log("✅ User linked to organization");

		// Create a session for the user
		// Generate a proper session token that Better Auth will recognize
		const sessionId = `session-${userData.id}`;
		const sessionToken = `${sessionId}.${Buffer.from(JSON.stringify({ userId: userData.id })).toString("base64")}`;
		const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

		await db.insert(session).values({
			id: sessionId,
			token: sessionToken,
			userId: userData.id,
			expiresAt,
			activeOrganizationId: orgData.id,
			createdAt: new Date(),
			updatedAt: new Date(),
		});

		console.log("✅ Session created in database");

		// Now launch browser and set the cookie
		const browser = await chromium.launch();
		const context = await browser.newContext({ baseURL });

		// Set the session cookie before navigating
		await context.addCookies([
			{
				name: "better-auth.session_token",
				value: sessionToken,
				domain: "localhost",
				path: "/",
				expires: Math.floor(expiresAt.getTime() / 1000),
				httpOnly: true,
				secure: false,
				sameSite: "Lax",
			},
		]);

		console.log("✅ Session cookie set");

		// Navigate to the home page to verify auth works
		const page = await context.newPage();
		await page.goto("/");

		// Wait a bit for auth to process
		await page.waitForTimeout(2000);

		// Check if we're authenticated (not redirected to /auth)
		const currentUrl = page.url();
		console.log(`📍 Current URL after navigation: ${currentUrl}`);

		if (currentUrl.includes("/auth")) {
			console.warn(
				"⚠️  Warning: Still on auth page, session may not be working",
			);
		} else {
			console.log("✅ Successfully authenticated");
		}

		// Save the authenticated state
		const authFile = path.resolve(__dirname, "../.auth/user.json");
		await context.storageState({ path: authFile });

		await browser.close();

		console.log("✅ Authentication state saved");

		// Store test user info in global state for cleanup
		(global as any).__TEST_USER__ = userData;
		(global as any).__TEST_ORG__ = orgData;
	} catch (error) {
		console.error("❌ Failed to set up authentication:", error);
		throw error;
	}
}

export default setupAuth;
