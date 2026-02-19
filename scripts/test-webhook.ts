import { logger } from "../src/lib/logger";
import "dotenv/config";
import { generateApiKey } from "../src/server/alerts/auth";
import { db } from "../src/server/db";

async function createTestIntegration() {
	// First check if test integration already exists
	const existing = await db.integration.findFirst({
		where: { name: "Test Grafana CLI" },
	});

	if (existing) {
		logger.info("Existing integration found - regenerating key");
		const { key, hash, prefix } = generateApiKey();
		await db.integration.update({
			where: { id: existing.id },
			data: { apiKeyHash: hash, apiKeyPrefix: prefix },
		});

		logger.info("Integration ID:", existing.id);
		logger.info("API Key:", key);
		logger.info(
			"Webhook URL:",
			`http://localhost:3000/api/webhooks/grafana/${existing.id}`,
		);
		process.exit(0);
	}

	// Get an organization ID from the database
	const org = await db.organization.findFirst();
	if (!org) {
		logger.error("No organization found. Please create one via the app first.");
		process.exit(1);
	}

	const { key, hash, prefix } = generateApiKey();

	const integration = await db.integration.create({
		data: {
			organizationId: org.id,
			name: "Test Grafana CLI",
			type: "grafana",
			apiKeyHash: hash,
			apiKeyPrefix: prefix,
			dedupWindowHours: 24,
			isEnabled: true,
		},
	});

	logger.info("Integration created:");
	logger.info("  ID:", integration.id);
	logger.info("  API Key:", key);
	logger.info(
		"  Webhook URL:",
		`http://localhost:3000/api/webhooks/grafana/${integration.id}`,
	);

	process.exit(0);
}

createTestIntegration().catch(console.error);
