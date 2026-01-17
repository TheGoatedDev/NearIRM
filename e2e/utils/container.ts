import { MySqlContainer, type StartedMySqlContainer } from "@testcontainers/mysql";

let mysqlContainer: StartedMySqlContainer | undefined;

/**
 * Start a MySQL Testcontainer for E2E tests
 * Returns the container instance and connection details
 */
export async function startMySqlContainer() {
	if (mysqlContainer) {
		return mysqlContainer;
	}

	console.log("🐳 Starting MySQL Testcontainer...");
	
	mysqlContainer = await new MySqlContainer("mysql:8.0")
		.withDatabase("test_db")
		.withUsername("test_user")
		.withUserPassword("test_password")
		.withExposedPorts(3306)
		.start();

	console.log("✅ MySQL Testcontainer started");
	console.log(`📍 Connection: ${mysqlContainer.getHost()}:${mysqlContainer.getPort()}`);

	return mysqlContainer;
}

/**
 * Stop the MySQL Testcontainer
 */
export async function stopMySqlContainer() {
	if (mysqlContainer) {
		console.log("🛑 Stopping MySQL Testcontainer...");
		await mysqlContainer.stop();
		mysqlContainer = undefined;
		console.log("✅ MySQL Testcontainer stopped");
	}
}

/**
 * Get the current MySQL container instance
 */
export function getMySqlContainer() {
	if (!mysqlContainer) {
		throw new Error("MySQL container not started. Call startMySqlContainer() first.");
	}
	return mysqlContainer;
}

/**
 * Get the database URL for the current container
 */
export function getDatabaseUrl() {
	const container = getMySqlContainer();
	return `mysql://${container.getUsername()}:${container.getUserPassword()}@${container.getHost()}:${container.getPort()}/${container.getDatabase()}`;
}
