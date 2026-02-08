import { faker } from "@faker-js/faker";

export interface UserData {
	email: string;
	name: string;
	password: string;
	firstName: string;
	lastName: string;
}

function hashString(str: string): number {
	let hash = 0;
	for (let i = 0; i < str.length; i++) {
		const char = str.charCodeAt(i);
		hash = (hash << 5) - hash + char;
		hash = hash & hash; // Convert to 32bit integer
	}
	return Math.abs(hash);
}

export function generateUserData(
	workerIndex: number,
	suffix?: string,
): UserData {
	// Calculate deterministic seed
	const suffixHash = suffix ? hashString(suffix) : 0;
	const seed = workerIndex * 1000 + suffixHash;

	// Seed faker for deterministic output
	faker.seed(seed);

	const firstName = faker.person.firstName();
	const lastName = faker.person.lastName();
	const name = `${firstName} ${lastName}`;

	// Build email with worker index and optional suffix
	const emailPrefix = `worker${workerIndex}${suffix ? `-${suffix}` : ""}`;
	const email = `${emailPrefix}@e2e-test.local`;

	return {
		email,
		name,
		password: "TestPassword123!",
		firstName,
		lastName,
	};
}

export function generateUsers(workerIndex: number, count: number): UserData[] {
	const users: UserData[] = [];
	for (let i = 0; i < count; i++) {
		users.push(generateUserData(workerIndex, `user${i}`));
	}
	return users;
}
