import path from "node:path";
import { config } from "dotenv";
import { defineConfig } from "vitest/config";

// Load .env file for unit tests
config();

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		exclude: ["**/node_modules/**", "**/e2e/**", "**/dist/**"],
	},
	resolve: {
		alias: {
			"~": path.resolve(__dirname, "./src"),
			"@": path.resolve(__dirname, "./src"),
		},
	},
});
