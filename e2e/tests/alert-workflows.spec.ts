import { test, expect } from "../fixtures/test-helpers";

test.describe("Alert Management Workflows", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.waitForLoadState("networkidle");
	});

	test("should display dashboard with organization name", async ({ page }) => {
		// Verify we're on dashboard
		await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
		
		// Should show stats cards
		await expect(page.getByText("Alerts")).toBeVisible();
		await expect(page.getByText("Active Targets")).toBeVisible();
	});

	test("should display empty state when no alerts exist", async ({ page }) => {
		// Navigate to alerts section (it's visible on page load)
		const alertsSection = page.locator("#alerts");
		await expect(alertsSection).toBeVisible();
		
		// Should show empty state
		await expect(page.getByText("No alerts yet.")).toBeVisible();
		await expect(page.getByText("Create your first alert to get started.")).toBeVisible();
	});

	test("should create a new alert with title and body", async ({ page }) => {
		// Click on Create tab in Alerts section
		await page.getByRole("tab", { name: "Create" }).click();
		
		// Fill in alert form
		const alertTitle = "Test Production Outage";
		const alertBody = "API service is experiencing high latency";
		
		await page.locator("#alert-title").fill(alertTitle);
		await page.locator("#alert-body").fill(alertBody);
		
		// Select severity (defaults to low, but let's set to high)
		await page.locator("#alert-severity").click();
		await page.getByRole("option", { name: /high/i }).click();
		
		// Submit form
		await page.getByRole("button", { name: "Create alert" }).click();
		
		// Wait for success toast
		await expect(page.getByText("Alert created successfully")).toBeVisible();
		
		// Switch to "All Alerts" tab to verify alert appears
		await page.getByRole("tab", { name: "All Alerts" }).click();
		
		// Verify alert appears in the table
		await expect(page.getByRole("cell", { name: alertTitle })).toBeVisible();
		
		// Verify severity badge is displayed
		const highBadge = page.getByRole("row").filter({ hasText: alertTitle }).getByText("high");
		await expect(highBadge).toBeVisible();
	});

	test("should show validation by disabling submit when fields are empty", async ({ page }) => {
		// Go to create tab
		await page.getByRole("tab", { name: "Create" }).click();
		
		// Create button should be disabled when fields are empty
		const createButton = page.getByRole("button", { name: "Create alert" });
		await expect(createButton).toBeDisabled();
		
		// Fill only title
		await page.locator("#alert-title").fill("Test Alert");
		await expect(createButton).toBeDisabled();
		
		// Fill body - now button should be enabled
		await page.locator("#alert-body").fill("Test body");
		await expect(createButton).toBeEnabled();
	});

	test("should display alert count badge", async ({ page }) => {
		// Check initial count badge
		const alertsBadge = page.locator("#alerts").getByRole("heading", { name: "Alerts" }).locator("..").getByRole("status");
		
		// Badge should exist (even if 0)
		await expect(alertsBadge).toBeVisible();
		
		// Get initial count
		const initialCountText = await alertsBadge.textContent();
		const initialCount = Number.parseInt(initialCountText || "0", 10);
		
		// Create a new alert
		await page.getByRole("tab", { name: "Create" }).click();
		await page.locator("#alert-title").fill("Count Test Alert");
		await page.locator("#alert-body").fill("Testing count increment");
		await page.getByRole("button", { name: "Create alert" }).click();
		
		// Wait for success
		await expect(page.getByText("Alert created successfully")).toBeVisible();
		
		// Badge should increment
		await expect(alertsBadge).toHaveText(String(initialCount + 1));
	});

	test("should allow selecting different severity levels", async ({ page }) => {
		await page.getByRole("tab", { name: "Create" }).click();
		
		// Fill required fields
		await page.locator("#alert-title").fill("Severity Test");
		await page.locator("#alert-body").fill("Testing severity selection");
		
		// Test each severity level
		const severities = ["low", "medium", "high", "critical"];
		
		for (const severity of severities) {
			// Select severity
			await page.locator("#alert-severity").click();
			await page.getByRole("option", { name: new RegExp(severity, "i") }).click();
			
			// Verify it's selected
			const triggerText = await page.locator("#alert-severity").textContent();
			expect(triggerText?.toLowerCase()).toContain(severity);
		}
	});
});
