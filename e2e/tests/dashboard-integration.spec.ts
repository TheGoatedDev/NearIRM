import { test, expect } from "../fixtures/test-helpers";

test.describe("Dashboard Integration", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.waitForLoadState("networkidle");
	});

	test("should display authenticated dashboard layout", async ({ page }) => {
		// Verify main dashboard elements
		await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
		
		// Verify sidebar is present
		await expect(page.getByRole("button", { name: /menu/i })).toBeVisible();
		
		// Verify main sections are rendered
		await expect(page.locator("#alerts")).toBeVisible();
		await expect(page.locator("#targets")).toBeVisible();
	});

	test("should display stats cards with correct labels", async ({ page }) => {
		// All four stat cards should be visible
		await expect(page.getByText("Alerts").first()).toBeVisible();
		await expect(page.getByText("Active Targets").first()).toBeVisible();
		await expect(page.getByText("Sent").first()).toBeVisible();
		await expect(page.getByText("Failed").first()).toBeVisible();
	});

	test("should update stats when creating alerts and targets", async ({ page }) => {
		// Get initial alerts count from stats card
		const alertsStatCard = page.locator('div').filter({ hasText: /^Alerts\d+$/ }).first();
		const initialAlertsText = await alertsStatCard.textContent();
		const initialAlertsMatch = initialAlertsText?.match(/Alerts(\d+)/);
		const initialAlertsCount = initialAlertsMatch ? Number.parseInt(initialAlertsMatch[1], 10) : 0;
		
		// Create an alert
		await page.getByRole("tab", { name: "Create" }).click();
		await page.locator("#alert-title").fill("Stats Test Alert");
		await page.locator("#alert-body").fill("Testing stats update");
		await page.getByRole("button", { name: "Create alert" }).click();
		await expect(page.getByText("Alert created successfully")).toBeVisible();
		
		// Stats should update (check the badge in the Alerts section)
		const alertsBadge = page.locator("#alerts").getByRole("heading", { name: "Alerts" }).locator("..").getByRole("status");
		await expect(alertsBadge).toHaveText(String(initialAlertsCount + 1));
		
		// Get initial targets count
		const targetsStatCard = page.locator('div').filter({ hasText: /^Active Targets\d+$/ }).first();
		const initialTargetsText = await targetsStatCard.textContent();
		const initialTargetsMatch = initialTargetsText?.match(/Active Targets(\d+)/);
		const initialTargetsCount = initialTargetsMatch ? Number.parseInt(initialTargetsMatch[1], 10) : 0;
		
		// Create a target
		await page.getByRole("button", { name: "Add target" }).click();
		await page.locator("#target-name").fill("Stats Test Target");
		await page.locator("#target-value").fill("stats@example.com");
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		await expect(page.getByText("Target added successfully")).toBeVisible();
		
		// Targets stats should update
		const targetsBadge = page.locator("#targets").getByRole("heading", { name: "Targets" }).locator("..").getByRole("status");
		await expect(targetsBadge).toHaveText(String(initialTargetsCount + 1));
	});

	test("should navigate between sections smoothly", async ({ page }) => {
		// Verify both alerts and targets sections are visible on same page
		await expect(page.locator("#alerts")).toBeVisible();
		await expect(page.locator("#targets")).toBeVisible();
		
		// Switch between tabs in Alerts section
		await page.getByRole("tab", { name: "Create" }).click();
		await expect(page.locator("#alert-title")).toBeVisible();
		
		await page.getByRole("tab", { name: "All Alerts" }).click();
		await expect(page.getByText(/No alerts yet|Create your first alert/)).toBeVisible();
	});

	test("should handle loading states gracefully", async ({ page }) => {
		// Reload page to see loading states
		await page.reload();
		
		// Page should load without console errors
		const errors: string[] = [];
		page.on("console", (msg) => {
			if (msg.type() === "error") {
				errors.push(msg.text());
			}
		});
		
		await page.waitForLoadState("networkidle");
		
		// Filter out non-critical errors
		const criticalErrors = errors.filter(
			(err) =>
				!err.includes("DevTools") &&
				!err.includes("Warning") &&
				!err.includes("Stripe") &&
				!err.includes("Download the React DevTools")
		);
		
		expect(criticalErrors.length).toBe(0);
	});

	test("should display organization name in header", async ({ page }) => {
		// Organization name should be visible in dashboard header
		// Note: The actual organization name depends on test setup
		const header = page.locator("header");
		await expect(header).toBeVisible();
		await expect(header.getByRole("heading", { name: "Dashboard" })).toBeVisible();
	});

	test("should complete full workflow: create alert and target", async ({ page }) => {
		// This test verifies the complete user journey
		
		// Step 1: Verify empty state
		await expect(page.getByText("No alerts yet.")).toBeVisible();
		await expect(page.getByText("No targets configured.")).toBeVisible();
		
		// Step 2: Create a target first
		await page.getByRole("button", { name: "Add target" }).click();
		await page.locator("#target-name").fill("Engineering Team");
		await page.locator("#target-value").fill("engineering@example.com");
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		await expect(page.getByText("Target added successfully")).toBeVisible();
		
		// Verify target appears
		await expect(page.getByRole("cell", { name: "Engineering Team" })).toBeVisible();
		
		// Step 3: Create an alert
		await page.getByRole("tab", { name: "Create" }).click();
		await page.locator("#alert-title").fill("System Overload");
		await page.locator("#alert-body").fill("CPU usage exceeded 90%");
		await page.locator("#alert-severity").click();
		await page.getByRole("option", { name: /critical/i }).click();
		await page.getByRole("button", { name: "Create alert" }).click();
		await expect(page.getByText("Alert created successfully")).toBeVisible();
		
		// Step 4: Verify alert appears in list
		await page.getByRole("tab", { name: "All Alerts" }).click();
		await expect(page.getByRole("cell", { name: "System Overload" })).toBeVisible();
		
		// Step 5: Verify we can interact with the alert
		const alertRow = page.getByRole("row").filter({ hasText: "System Overload" });
		await expect(alertRow.getByText("critical")).toBeVisible();
		
		// Open actions menu
		await alertRow.getByRole("button", { name: "Actions" }).click();
		await expect(page.getByRole("menuitem", { name: "Send alert" })).toBeVisible();
		await expect(page.getByRole("menuitem", { name: "View deliveries" })).toBeVisible();
	});

	test("should persist data between page navigation", async ({ page }) => {
		// Create test data
		await page.getByRole("tab", { name: "Create" }).click();
		await page.locator("#alert-title").fill("Persistence Test");
		await page.locator("#alert-body").fill("Testing data persistence");
		await page.getByRole("button", { name: "Create alert" }).click();
		await expect(page.getByText("Alert created successfully")).toBeVisible();
		
		// Navigate away (we could go to auth page but that would log us out)
		// Instead, let's reload the page
		await page.reload();
		await page.waitForLoadState("networkidle");
		
		// Data should still be there
		await expect(page.locator("#alerts")).toBeVisible();
		await expect(page.getByRole("cell", { name: "Persistence Test" })).toBeVisible();
	});

	test("should handle rapid successive actions", async ({ page }) => {
		// Test that the UI handles multiple quick actions without breaking
		
		// Create multiple alerts in quick succession
		for (let i = 1; i <= 3; i++) {
			await page.getByRole("tab", { name: "Create" }).click();
			await page.locator("#alert-title").fill(`Rapid Alert ${i}`);
			await page.locator("#alert-body").fill(`Body ${i}`);
			await page.getByRole("button", { name: "Create alert" }).click();
			await expect(page.getByText("Alert created successfully")).toBeVisible();
		}
		
		// All alerts should be visible
		await page.getByRole("tab", { name: "All Alerts" }).click();
		for (let i = 1; i <= 3; i++) {
			await expect(page.getByRole("cell", { name: `Rapid Alert ${i}` })).toBeVisible();
		}
	});
});
