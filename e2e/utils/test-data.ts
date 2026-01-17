import { createId } from "@paralleldrive/cuid2";

/**
 * Generate a unique test email
 */
export function generateTestEmail() {
	return `test-${createId()}@example.com`;
}

/**
 * Generate a unique test user name
 */
export function generateTestUserName() {
	return `Test User ${createId().slice(0, 8)}`;
}

/**
 * Generate a unique organization name
 */
export function generateOrgName() {
	return `Test Org ${createId().slice(0, 8)}`;
}

/**
 * Generate a unique organization slug
 */
export function generateOrgSlug() {
	return `test-org-${createId()}`;
}

/**
 * Generate test user data
 */
export function generateTestUserData() {
	return {
		id: createId(),
		name: generateTestUserName(),
		email: generateTestEmail(),
		emailVerified: true,
	};
}

/**
 * Generate test organization data
 */
export function generateTestOrgData() {
	return {
		id: createId(),
		name: generateOrgName(),
		slug: generateOrgSlug(),
	};
}

/**
 * Generate test alert data
 */
export function generateTestAlertData(organizationId: string, createdById: string) {
	return {
		id: createId(),
		organizationId,
		title: `Test Alert ${createId().slice(0, 8)}`,
		body: "This is a test alert body",
		severity: "medium" as const,
		createdById,
	};
}

/**
 * Generate test target data (notification target)
 */
export function generateTestTargetData(organizationId: string) {
	return {
		id: createId(),
		organizationId,
		name: `Test Target ${createId().slice(0, 8)}`,
		type: "email" as const,
		config: JSON.stringify({ email: generateTestEmail() }),
	};
}
