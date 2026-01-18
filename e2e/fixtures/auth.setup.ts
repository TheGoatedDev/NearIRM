import { chromium, type FullConfig, type BrowserContext, type Page } from "@playwright/test";
import { createId } from "@paralleldrive/cuid2";
import { eq } from "drizzle-orm";
import { getTestDb } from "../utils/db-helpers";
import { generateTestUserData, generateTestOrgData } from "../utils/test-data";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	user,
	organization,
	member,
	verification,
} from "../../src/server/db/schema/better-auth";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

interface OrgData {
	id: string;
	name: string;
	slug: string;
}

interface UserData {
	id: string;
	name: string;
	email: string;
	emailVerified: boolean;
}

/**
 * Complete the auth flow after obtaining a verification token.
 */
async function verifyAndCompleteAuth(
	page: Page,
	context: BrowserContext,
	baseURL: string,
	verificationToken: string,
	orgData: OrgData,
	userData: UserData,
) {
	// Verify the magic link token - this creates a signed session
	console.log("🔓 Verifying magic link token...");

	// Navigate to verify endpoint (this sets the session cookies)
	await page.goto(`${baseURL}/api/auth/magic-link/verify?token=${verificationToken}`);
	await page.waitForLoadState("networkidle");

	const currentUrl = page.url();
	console.log(`📍 URL after verification: ${currentUrl}`);

	// Check cookies
	const cookies = await context.cookies();
	const sessionCookie = cookies.find(c => c.name === "better-auth.session_token");

	if (!sessionCookie) {
		console.log("   Available cookies:", cookies.map(c => c.name));
		throw new Error("Session cookie not set after magic link verification");
	}
	console.log(`✅ Session cookie obtained: ${sessionCookie.value.substring(0, 10)}...`);

	// Set the active organization for the session
	console.log("🏢 Setting active organization...");
	const setActiveResponse = await page.request.post(
		`${baseURL}/api/auth/organization/set-active`,
		{
			data: {
				organizationId: orgData.id,
			},
		},
	);

	if (!setActiveResponse.ok()) {
		const errorText = await setActiveResponse.text();
		console.warn(`⚠️ Failed to set active org: ${setActiveResponse.status()} - ${errorText}`);
	} else {
		console.log("✅ Active organization set");
	}

	// Verify the session works
	const sessionResponse = await page.request.get(`${baseURL}/api/auth/get-session`);
	const sessionData = await sessionResponse.json().catch(() => null);

	if (sessionData?.user) {
		console.log(`✅ Session verified for user: ${sessionData.user.email}`);
	} else {
		console.warn("⚠️ Session data:", JSON.stringify(sessionData, null, 2));
	}

	// Navigate to home to verify authentication
	await page.goto("/");
	await page.waitForLoadState("networkidle");

	const finalUrl = page.url();
	console.log(`📍 Final URL: ${finalUrl}`);

	if (finalUrl.includes("/auth")) {
		console.warn("⚠️ Warning: Still on auth page after setup");
	} else {
		console.log("✅ Successfully authenticated");
	}

	// Save the authenticated state
	const authFile = path.resolve(__dirname, "../.auth/user.json");
	await context.storageState({ path: authFile });

	console.log("✅ Authentication state saved");

	// Store test user info for cleanup
	(global as any).__TEST_USER__ = userData;
	(global as any).__TEST_ORG__ = orgData;
}

/**
 * Set up authenticated state for tests.
 *
 * Uses Better Auth's magic link flow to create a properly signed session:
 * 1. Create user and org in database
 * 2. Request magic link via HTTP (token stored in verification table)
 * 3. Extract token from database
 * 4. Verify token via HTTP (creates signed session cookies)
 * 5. Save cookies for Playwright tests
 */
async function setupAuth(config: FullConfig) {
	console.log("🔐 Setting up authentication state...");

	// Must match the baseURL in playwright.config.ts for cookies to work
	const baseURL = "http://localhost:3000";
	const db = getTestDb();
	const userData = generateTestUserData();
	const orgData = generateTestOrgData();

	let browser;

	try {
		// Step 1: Insert test user
		await db.insert(user).values({
			id: userData.id,
			name: userData.name,
			email: userData.email,
			emailVerified: userData.emailVerified,
			createdAt: new Date(),
			updatedAt: new Date(),
		});
		console.log(`✅ Test user created: ${userData.email}`);

		// Step 2: Insert test organization
		await db.insert(organization).values({
			id: orgData.id,
			name: orgData.name,
			slug: orgData.slug,
			createdAt: new Date(),
		});
		console.log(`✅ Test organization created: ${orgData.slug}`);

		// Step 3: Link user to organization as owner
		await db.insert(member).values({
			id: `member-${userData.id}`,
			organizationId: orgData.id,
			userId: userData.id,
			role: "owner",
			createdAt: new Date(),
		});
		console.log("✅ User linked to organization");

		// Step 4: Launch browser and request magic link
		browser = await chromium.launch();
		const context = await browser.newContext({ baseURL });
		const page = await context.newPage();

		// Request magic link - this creates a verification token in the database
		console.log("📧 Requesting magic link...");
		const magicLinkResponse = await page.request.post(
			`${baseURL}/api/auth/sign-in/magic-link`,
			{
				data: {
					email: userData.email,
					callbackURL: "/",
				},
			},
		);

		if (!magicLinkResponse.ok()) {
			const errorText = await magicLinkResponse.text();
			throw new Error(`Magic link request failed: ${magicLinkResponse.status()} - ${errorText}`);
		}
		console.log("✅ Magic link requested");

		// Step 5: Extract the verification token from the database
		// Wait for the token to be stored
		await new Promise(resolve => setTimeout(resolve, 500));

		// Debug: Check all verification entries
		const allVerifications = await db.select().from(verification);
		console.log(`   All verifications in DB: ${allVerifications.length}`);
		for (const v of allVerifications) {
			console.log(`   - identifier (token): ${v.identifier.substring(0, 20)}...`);
			console.log(`   - value (metadata): ${v.value?.substring(0, 50)}...`);
		}

		// Better Auth stores:
		// - identifier: The verification token (this is what we need)
		// - value: JSON metadata containing the email
		// Find the verification entry that contains our email in the value (JSON)
		let verificationToken: string | undefined;

		for (const v of allVerifications) {
			try {
				// The value is JSON containing the email
				if (v.value.includes(userData.email)) {
					verificationToken = v.identifier;
					console.log(`   Found verification for ${userData.email}`);
					break;
				}
			} catch {
				// Value might not be valid JSON, skip
			}
		}

		if (!verificationToken) {
			throw new Error(`No verification token found for email ${userData.email}`);
		}

		console.log(`✅ Verification token extracted: ${verificationToken.substring(0, 10)}...`);

		// Complete the auth flow
		await verifyAndCompleteAuth(page, context, baseURL, verificationToken, orgData, userData);

		await browser.close();
	} catch (error) {
		console.error("❌ Failed to set up authentication:", error);
		if (browser) {
			await browser.close();
		}
		throw error;
	}
}

export default setupAuth;
