export interface UserData {
	email: string;
	name: string;
	password: string;
	firstName: string;
	lastName: string;
}

export function generateUserData(
	workerIndex: number,
	suffix?: string,
): UserData {
	const firstName = "Test";
	const lastName = `Worker ${workerIndex}${suffix ? ` ${suffix}` : ""}`;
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
