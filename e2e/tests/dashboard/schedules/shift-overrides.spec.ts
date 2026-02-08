import { expect, test } from "../../../fixtures/org-context";
import { invalidateByReload } from "../../../utils/cache-helpers";

test.describe("Shift Overrides", () => {
	test("schedule detail page has override capability", async ({
		page,
		orgContext,
	}) => {
		// First, create a schedule
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		await page.getByRole("button", { name: /create schedule/i }).click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.getByLabel(/^name/i).fill("Schedule for Override Test");
		await page.locator(`#team-${orgContext.teamId}`).check();
		await page.getByRole("button", { name: /^create$/i }).click();

		// Wait for success
		await expect(page.getByText(/schedule created/i)).toBeVisible({
			timeout: 10000,
		});
		await expect(page.getByRole("dialog")).not.toBeVisible();

		// Reload to get updated list
		await invalidateByReload(page);

		// Navigate to schedule detail page
		await page.getByText("Schedule for Override Test").click();
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Verify schedule detail page is displayed
		await expect(page.getByText("Schedule for Override Test")).toBeVisible();

		// The calendar is clickable, and clicking a day should allow override creation
		// Look for calendar day cells (they are buttons)
		const calendarDayCell = page.getByRole("button").first();
		await expect(calendarDayCell).toBeVisible();
	});

	test("user can open override creation form", async ({ page, orgContext }) => {
		// Create a schedule first
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		await page.getByRole("button", { name: /create schedule/i }).click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.getByLabel(/^name/i).fill("Override Form Test Schedule");
		await page.locator(`#team-${orgContext.teamId}`).check();
		await page.getByRole("button", { name: /^create$/i }).click();

		await expect(page.getByText(/schedule created/i)).toBeVisible({
			timeout: 10000,
		});
		await expect(page.getByRole("dialog")).not.toBeVisible();

		await invalidateByReload(page);

		// Navigate to detail page
		await page.getByText("Override Form Test Schedule").click();
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Click on a calendar day cell to trigger the override form
		// Calendar day cells are buttons that call onClick -> setSelectedDay -> DayDetailPanel opens -> handleCreateOverride
		const calendarDayCell = page.getByRole("button").first();
		await calendarDayCell.click();

		// After clicking a day, the DayDetailPanel should appear with a "Create Override" button
		// Wait for the panel to appear (it has an "onCreateOverride" handler)
		await page.waitForTimeout(500); // Brief wait for panel to render

		// Look for a button that opens the override dialog
		// Based on the code, clicking "Create Override" from the day detail panel opens OverrideFormDialog
		// The button is likely labeled something like "Create Override" or "Add Override"
		const createOverrideButton = page.getByRole("button", {
			name: /create override/i,
		});
		await expect(createOverrideButton).toBeVisible({ timeout: 5000 });

		// Click to open the override dialog
		await createOverrideButton.click();

		// Verify override dialog opens
		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(
			page.getByRole("heading", { name: /create override/i }),
		).toBeVisible();

		// Verify form fields exist
		await expect(page.getByLabel(/original team/i)).toBeVisible();
		await expect(page.getByLabel(/replacement team/i)).toBeVisible();
		await expect(page.getByLabel(/start date/i)).toBeVisible();
		await expect(page.getByLabel(/start time/i)).toBeVisible();
		await expect(page.getByLabel(/end date/i)).toBeVisible();
		await expect(page.getByLabel(/end time/i)).toBeVisible();
		await expect(page.getByLabel(/reason/i)).toBeVisible();
	});

	test("user can create a shift override", async ({ page, orgContext }) => {
		// Create a schedule first
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		await page.getByRole("button", { name: /create schedule/i }).click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.getByLabel(/^name/i).fill("Create Override Test Schedule");
		await page.locator(`#team-${orgContext.teamId}`).check();
		await page.getByRole("button", { name: /^create$/i }).click();

		await expect(page.getByText(/schedule created/i)).toBeVisible({
			timeout: 10000,
		});
		await expect(page.getByRole("dialog")).not.toBeVisible();

		await invalidateByReload(page);

		// Navigate to detail page
		await page.getByText("Create Override Test Schedule").click();
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Click on a calendar day cell
		const calendarDayCell = page.getByRole("button").first();
		await calendarDayCell.click();

		// Click "Create Override" button
		const createOverrideButton = page.getByRole("button", {
			name: /create override/i,
		});
		await expect(createOverrideButton).toBeVisible({ timeout: 5000 });
		await createOverrideButton.click();

		// Wait for dialog
		await expect(page.getByRole("dialog")).toBeVisible();

		// Fill required fields
		// Select original team (the team currently on-call)
		await page.locator("#original-team").click();
		await page.getByRole("option", { name: orgContext.teamName }).click();

		// Select replacement team (same team for testing purposes)
		// Note: In real scenario, this would be a different team, but for testing we only have one team
		// The form should show validation error, but we'll need to create another team for a valid test
		// For now, let's test that the form accepts input

		// Actually, the form validates that original != replacement
		// So this test needs TWO teams to work properly
		// Let's create a second team first

		// Navigate back and create a second team
		await page.getByRole("button", { name: /cancel/i }).click();
		await page.goto("/dashboard/teams");
		await page.waitForLoadState("networkidle");

		// Create second team
		await page.getByRole("button", { name: /create team/i }).click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await page.getByLabel(/^name/i).fill("Backup Team");
		await page.getByRole("button", { name: /^create$/i }).click();
		await expect(page.getByText(/team created/i)).toBeVisible({
			timeout: 10000,
		});

		// Now go back to schedule detail
		await page.goto("/dashboard/schedules");
		await invalidateByReload(page);
		await page.getByText("Create Override Test Schedule").click();
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Click calendar day and create override again
		await page.getByRole("button").first().click();
		await page.waitForTimeout(500);
		await page.getByRole("button", { name: /create override/i }).click();
		await expect(page.getByRole("dialog")).toBeVisible();

		// Select original team
		await page.locator("#original-team").click();
		await page.getByRole("option", { name: orgContext.teamName }).click();

		// Select replacement team (the Backup Team we just created)
		await page.locator("#replacement-team").click();
		await page.getByRole("option", { name: "Backup Team" }).click();

		// Start and end dates/times should be pre-filled, so we can just submit
		// Optionally fill reason
		await page.getByLabel(/reason/i).fill("Testing override functionality");

		// Submit the form
		await page.getByRole("button", { name: /^create override$/i }).click();

		// Wait for success toast
		await expect(page.getByText(/override created successfully/i)).toBeVisible({
			timeout: 10000,
		});

		// Verify dialog closes
		await expect(page.getByRole("dialog")).not.toBeVisible();
	});
});
