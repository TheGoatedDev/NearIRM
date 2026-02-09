import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
	testDir: "./e2e/tests",

	/* Run tests in files in parallel */
	fullyParallel: true,

	/* Fail the build on CI if you accidentally left test.only in the source code. */
	forbidOnly: !!process.env.CI,

	/* Retry on CI only */
	retries: process.env.CI ? 2 : 0,

	/* Opt out of parallel tests on CI. */
	workers: process.env.CI ? 4 : 4,

	/* Reporter to use. See https://playwright.dev/docs/test-reporters */
	reporter: [["html", { outputFolder: "e2e/playwright-report" }], ["list"]],

	/* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
	use: {
		/* Base URL to use in actions like `await page.goto('/')`. */
		baseURL: "http://localhost:3000",

		/* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
		trace: "on-first-retry",

		/* Screenshots on failure only */
		screenshot: "only-on-failure",

		/* Video on retry only to save space */
		video: "retain-on-failure",
	},

	/* Global setup and teardown */
	globalSetup: path.resolve(__dirname, "./e2e/setup/global-setup.ts"),
	globalTeardown: path.resolve(__dirname, "./e2e/setup/global-teardown.ts"),

	/* Web server for tests - builds and starts production server */
	webServer: {
		command: "pnpm build && pnpm start",
		url: "http://localhost:3000",
		reuseExistingServer: !process.env.CI,
		timeout: 120_000,
		stdout: "pipe",
		stderr: "pipe",
		env: {
			// Point Polar SDK to mock server during tests
			POLAR_SERVER_URL: "http://localhost:3001",
			// Disable Better Auth rate limiting for parallel E2E workers
			E2E_TEST: "true",
			// Use test secrets for API key authentication
			BETTER_AUTH_SECRET: "e2e-test-secret-at-least-32-chars-long",
			API_KEY_SECRET: "e2e-test-secret-at-least-32-chars-long",
		},
	},

	/* Configure projects for major browsers */
	projects: [
		{
			name: "chromium",
			use: {
				...devices["Desktop Chrome"],
				// Use stored auth state
				storageState: "e2e/.auth/user.json",
			},
		},

		// Uncomment to test on other browsers
		// {
		// 	name: "firefox",
		// 	use: {
		// 		...devices["Desktop Firefox"],
		// 		storageState: "e2e/.auth/user.json",
		// 	},
		// },

		// {
		// 	name: "webkit",
		// 	use: {
		// 		...devices["Desktop Safari"],
		// 		storageState: "e2e/.auth/user.json",
		// 	},
		// },
	],

	/* Test output directories */
	outputDir: "e2e/test-results",
});
