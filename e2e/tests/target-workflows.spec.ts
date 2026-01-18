import { test, expect } from "../fixtures/test-helpers";

test.describe("Target Management Workflows", () => {
	test.beforeEach(async ({ page }) => {
		await page.goto("/");
		await page.waitForLoadState("networkidle");
	});

	test("should display empty state when no targets exist", async ({ page }) => {
		const targetsSection = page.locator("#targets");
		await expect(targetsSection).toBeVisible();
		
		// Should show empty state
		await expect(page.getByText("No targets configured.")).toBeVisible();
		await expect(page.getByText("Add a target to start sending alerts.")).toBeVisible();
	});

	test("should open add target dialog when clicking add button", async ({ page }) => {
		// Click "Add target" button
		await page.getByRole("button", { name: "Add target" }).click();
		
		// Dialog should open
		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(page.getByRole("heading", { name: "Add notification target" })).toBeVisible();
		await expect(page.getByText("Configure where alerts should be sent.")).toBeVisible();
	});

	test("should create an email target", async ({ page }) => {
		// Open dialog
		await page.getByRole("button", { name: "Add target" }).click();
		
		// Fill in target details
		const targetName = "On-call Engineer";
		const targetEmail = "oncall@example.com";
		
		await page.locator("#target-name").fill(targetName);
		
		// Select email type (should be default, but let's be explicit)
		await page.locator("#target-type").click();
		await page.getByRole("option", { name: /email/i }).click();
		
		// Fill email address
		await page.locator("#target-value").fill(targetEmail);
		
		// Submit
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		
		// Wait for success toast
		await expect(page.getByText("Target added successfully")).toBeVisible();
		
		// Verify target appears in table
		await expect(page.getByRole("cell", { name: targetName })).toBeVisible();
		await expect(page.getByRole("row").filter({ hasText: targetName }).getByText("email")).toBeVisible();
		await expect(page.getByRole("row").filter({ hasText: targetName }).getByText("Active")).toBeVisible();
	});

	test("should create a Slack webhook target", async ({ page }) => {
		await page.getByRole("button", { name: "Add target" }).click();
		
		const targetName = "Slack Alerts Channel";
		const webhookUrl = "https://hooks.slack.com/services/TEST/WEBHOOK/URL";
		
		await page.locator("#target-name").fill(targetName);
		
		// Select slack type
		await page.locator("#target-type").click();
		await page.getByRole("option", { name: /slack/i }).click();
		
		// Fill webhook URL
		await page.locator("#target-value").fill(webhookUrl);
		
		// Submit
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		
		// Verify
		await expect(page.getByText("Target added successfully")).toBeVisible();
		await expect(page.getByRole("cell", { name: targetName })).toBeVisible();
		await expect(page.getByRole("row").filter({ hasText: targetName }).getByText("slack")).toBeVisible();
	});

	test("should create a generic webhook target", async ({ page }) => {
		await page.getByRole("button", { name: "Add target" }).click();
		
		const targetName = "Custom Webhook";
		const webhookUrl = "https://api.example.com/webhooks/alerts";
		
		await page.locator("#target-name").fill(targetName);
		
		// Select webhook type
		await page.locator("#target-type").click();
		await page.getByRole("option", { name: /^webhook/i }).click();
		
		// Fill webhook URL
		await page.locator("#target-value").fill(webhookUrl);
		
		// Submit
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		
		// Verify
		await expect(page.getByText("Target added successfully")).toBeVisible();
		await expect(page.getByRole("cell", { name: targetName })).toBeVisible();
		await expect(page.getByRole("row").filter({ hasText: targetName }).getByText("webhook")).toBeVisible();
	});

	test("should disable submit button when fields are empty", async ({ page }) => {
		await page.getByRole("button", { name: "Add target" }).click();
		
		const addButton = page.getByRole("dialog").getByRole("button", { name: "Add target" });
		
		// Should be disabled initially
		await expect(addButton).toBeDisabled();
		
		// Fill only name
		await page.locator("#target-name").fill("Test Target");
		await expect(addButton).toBeDisabled();
		
		// Fill value - should enable
		await page.locator("#target-value").fill("test@example.com");
		await expect(addButton).toBeEnabled();
	});

	test("should display target count badge", async ({ page }) => {
		const targetsBadge = page.locator("#targets").getByRole("heading", { name: "Targets" }).locator("..").getByRole("status");
		
		// Badge should exist
		await expect(targetsBadge).toBeVisible();
		
		// Get initial count
		const initialCountText = await targetsBadge.textContent();
		const initialCount = Number.parseInt(initialCountText || "0", 10);
		
		// Create a new target
		await page.getByRole("button", { name: "Add target" }).click();
		await page.locator("#target-name").fill("Count Test Target");
		await page.locator("#target-value").fill("count@example.com");
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		
		// Wait for success
		await expect(page.getByText("Target added successfully")).toBeVisible();
		
		// Badge should increment
		await expect(targetsBadge).toHaveText(String(initialCount + 1));
	});

	test("should close dialog when clicking cancel", async ({ page }) => {
		await page.getByRole("button", { name: "Add target" }).click();
		
		// Dialog should be open
		await expect(page.getByRole("dialog")).toBeVisible();
		
		// Click cancel
		await page.getByRole("button", { name: "Cancel" }).click();
		
		// Dialog should close
		await expect(page.getByRole("dialog")).not.toBeVisible();
	});

	test("should show different input labels based on target type", async ({ page }) => {
		await page.getByRole("button", { name: "Add target" }).click();
		
		// Email type should show "Email address"
		await page.locator("#target-type").click();
		await page.getByRole("option", { name: /email/i }).click();
		await expect(page.getByText("Email address")).toBeVisible();
		
		// Slack type should show "Slack webhook URL"
		await page.locator("#target-type").click();
		await page.getByRole("option", { name: /slack/i }).click();
		await expect(page.getByText("Slack webhook URL")).toBeVisible();
		
		// Webhook type should show "Webhook URL"
		await page.locator("#target-type").click();
		await page.getByRole("option", { name: /^webhook/i }).click();
		await expect(page.getByText("Webhook URL")).toBeVisible();
	});

	test("should open delete confirmation dialog", async ({ page }) => {
		// First create a target to delete
		await page.getByRole("button", { name: "Add target" }).click();
		await page.locator("#target-name").fill("Target To Delete");
		await page.locator("#target-value").fill("delete@example.com");
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		await expect(page.getByText("Target added successfully")).toBeVisible();
		
		// Find the target row and click actions menu
		const targetRow = page.getByRole("row").filter({ hasText: "Target To Delete" });
		await targetRow.getByRole("button", { name: "Actions" }).click();
		
		// Click delete
		await page.getByRole("menuitem", { name: "Delete" }).click();
		
		// Delete confirmation dialog should appear
		await expect(page.getByRole("alertdialog")).toBeVisible();
		await expect(page.getByRole("heading", { name: "Delete target" })).toBeVisible();
		await expect(page.getByText(/Are you sure you want to delete/)).toBeVisible();
		await expect(page.getByText(/Target To Delete/)).toBeVisible();
	});

	test("should cancel target deletion", async ({ page }) => {
		// Create a target
		await page.getByRole("button", { name: "Add target" }).click();
		await page.locator("#target-name").fill("Target To Keep");
		await page.locator("#target-value").fill("keep@example.com");
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		await expect(page.getByText("Target added successfully")).toBeVisible();
		
		// Open delete dialog
		const targetRow = page.getByRole("row").filter({ hasText: "Target To Keep" });
		await targetRow.getByRole("button", { name: "Actions" }).click();
		await page.getByRole("menuitem", { name: "Delete" }).click();
		
		// Cancel deletion
		await page.getByRole("button", { name: "Cancel" }).click();
		
		// Target should still be visible
		await expect(page.getByRole("cell", { name: "Target To Keep" })).toBeVisible();
	});

	test("should delete a target", async ({ page }) => {
		// Create a target
		await page.getByRole("button", { name: "Add target" }).click();
		await page.locator("#target-name").fill("Target To Delete");
		await page.locator("#target-value").fill("delete@example.com");
		await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();
		await expect(page.getByText("Target added successfully")).toBeVisible();
		
		// Get initial count
		const targetsBadge = page.locator("#targets").getByRole("heading", { name: "Targets" }).locator("..").getByRole("status");
		const initialCountText = await targetsBadge.textContent();
		const initialCount = Number.parseInt(initialCountText || "0", 10);
		
		// Delete the target
		const targetRow = page.getByRole("row").filter({ hasText: "Target To Delete" });
		await targetRow.getByRole("button", { name: "Actions" }).click();
		await page.getByRole("menuitem", { name: "Delete" }).click();
		await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
		
		// Wait for success
		await expect(page.getByText("Target deleted")).toBeVisible();
		
		// Target should be removed
		await expect(page.getByRole("cell", { name: "Target To Delete" })).not.toBeVisible();
		
		// Count should decrement
		await expect(targetsBadge).toHaveText(String(initialCount - 1));
	});
});
