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

		await page
			.getByRole("button", { name: /create schedule/i })
			.first()
			.click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.getByLabel(/^name/i).fill("Schedule for Override Test");
		await page.locator("#schedule-timezone").click();
		await page.getByRole("option", { name: "America/New_York" }).click();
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
		await page.getByText("Schedule for Override Test").first().click();
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Verify schedule detail page is displayed
		await expect(
			page.getByText("Schedule for Override Test").first(),
		).toBeVisible();

		// The calendar is clickable, and clicking a day should allow override creation
		// Look for calendar day cells (they are buttons)
		const calendarDayCell = page.getByTestId("calendar-day").first();
		await expect(calendarDayCell).toBeVisible();
	});

	test("user can open override creation form", async ({ page, orgContext }) => {
		// Create a schedule first
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		await page
			.getByRole("button", { name: /create schedule/i })
			.first()
			.click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.getByLabel(/^name/i).fill("Override Form Test Schedule");
		await page.locator("#schedule-timezone").click();
		await page.getByRole("option", { name: "America/New_York" }).click();
		await page.locator(`#team-${orgContext.teamId}`).check();
		await page.getByRole("button", { name: /^create$/i }).click();

		await expect(page.getByText(/schedule created/i)).toBeVisible({
			timeout: 10000,
		});
		await expect(page.getByRole("dialog")).not.toBeVisible();

		await invalidateByReload(page);

		// Navigate to detail page
		await page.getByText("Override Form Test Schedule").first().click();
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Click on a calendar day cell to trigger the override form
		// Calendar day cells are buttons that call onClick -> setSelectedDay -> DayDetailPanel opens -> handleCreateOverride
		const calendarDayCell = page.getByTestId("calendar-day").first();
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
		// First create a second team so we have two teams for the override
		await page.goto("/dashboard/teams");
		await page.waitForLoadState("networkidle");

		await page.getByRole("button", { name: /create team/i }).click();
		await expect(page.getByRole("dialog")).toBeVisible();
		await page.getByLabel(/^name/i).fill("Backup Team");
		await page.getByRole("button", { name: /^create$/i }).click();
		await expect(page.getByText(/team created/i)).toBeVisible({
			timeout: 10000,
		});

		// Now create a schedule with BOTH teams in the rotation
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		await page
			.getByRole("button", { name: /create schedule/i })
			.first()
			.click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.getByLabel(/^name/i).fill("Create Override Test Schedule");
		await page.locator("#schedule-timezone").click();
		await page.getByRole("option", { name: "America/New_York" }).click();
		// Select both teams for the rotation
		await page.locator(`#team-${orgContext.teamId}`).check();
		await page.getByLabel("Backup Team").check();
		await page.getByRole("button", { name: /^create$/i }).click();

		await expect(page.getByText(/schedule created/i)).toBeVisible({
			timeout: 10000,
		});
		await expect(page.getByRole("dialog")).not.toBeVisible();

		await invalidateByReload(page);

		// Navigate to detail page
		await page.getByText("Create Override Test Schedule").first().click();
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Click on a calendar day that has a team scheduled (not an empty day)
		// Days with teams show the team name inside the button
		await page
			.getByTestId("calendar-day")
			.filter({ hasText: orgContext.teamName })
			.first()
			.click();

		// Click "Create Override" button in the day detail Sheet
		const createOverrideButton = page
			.getByRole("button", {
				name: /create override/i,
			})
			.first();
		await expect(createOverrideButton).toBeVisible({ timeout: 5000 });
		await createOverrideButton.click();

		// Wait for override form dialog
		const overrideDialog = page.getByRole("dialog", {
			name: /create override/i,
		});
		await expect(overrideDialog).toBeVisible();

		// Select original team
		await overrideDialog.locator("#original-team").click();
		await page.getByRole("option", { name: orgContext.teamName }).click();

		// Select replacement team (the Backup Team we added to the schedule)
		await overrideDialog.locator("#replacement-team").click();
		await page.getByRole("option", { name: "Backup Team" }).click();

		// Set start date to tomorrow to avoid "past time period" validation error
		const tomorrow = new Date();
		tomorrow.setDate(tomorrow.getDate() + 1);
		const tomorrowStr = tomorrow.toISOString().split("T")[0];
		await overrideDialog.getByLabel(/start date/i).fill(tomorrowStr!);
		await overrideDialog.getByLabel(/end date/i).fill(tomorrowStr!);

		// Fill reason
		await overrideDialog
			.getByLabel(/reason/i)
			.fill("Testing override functionality");

		// Submit the form (scope to dialog to avoid hitting Sheet's "Create Override" button)
		await overrideDialog
			.getByRole("button", { name: /^create override$/i })
			.click();

		// Wait for success toast
		await expect(page.getByText(/override created successfully/i)).toBeVisible({
			timeout: 10000,
		});

		// Verify override form dialog closes (the day detail Sheet may remain open)
		await expect(
			page.getByRole("dialog", { name: /create override/i }),
		).not.toBeVisible();
	});
});
