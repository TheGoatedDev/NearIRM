import { expect, test } from "../../../fixtures/org-context";
import { invalidateByReload } from "../../../utils/cache-helpers";

test.describe("Schedule CRUD", () => {
	test("displays schedules list page", async ({ page, orgContext }) => {
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		// Verify page header is set to "On-Call Schedules"
		await expect(page.locator("text=On-Call Schedules").first()).toBeVisible();

		// Verify "Create Schedule" button is visible
		await expect(
			page.getByRole("button", { name: /create schedule/i }).first(),
		).toBeVisible();
	});

	test("schedules list shows empty state when no schedules", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		// Verify empty state message
		await expect(page.getByText(/no schedules yet/i)).toBeVisible();
		await expect(
			page.getByText(/create your first on-call schedule/i),
		).toBeVisible();

		// Verify CTA button in empty state
		await expect(
			page.getByRole("button", { name: /create schedule/i }).first(),
		).toBeVisible();
	});

	test("user can open create schedule dialog", async ({ page, orgContext }) => {
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		// Click "Create Schedule" button
		await page
			.getByRole("button", { name: /create schedule/i })
			.first()
			.click();

		// Verify dialog opens
		await expect(page.getByRole("dialog")).toBeVisible();
		await expect(
			page.getByRole("heading", { name: /create schedule/i }),
		).toBeVisible();

		// Verify form fields are present
		await expect(page.getByLabel(/^name/i)).toBeVisible();
		await expect(page.getByLabel(/timezone/i)).toBeVisible();
		await expect(page.getByLabel(/handoff time/i)).toBeVisible();
		await expect(page.getByLabel(/rotation start date/i)).toBeVisible();
		await expect(page.getByText(/teams in rotation/i)).toBeVisible();

		// Verify dialog has cancel and create buttons
		await expect(page.getByRole("button", { name: /^cancel$/i })).toBeVisible();
		await expect(page.getByRole("button", { name: /^create$/i })).toBeVisible();
	});

	test("user can create a schedule", async ({ page, orgContext }) => {
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		// Click "Create Schedule" button
		await page
			.getByRole("button", { name: /create schedule/i })
			.first()
			.click();

		// Wait for dialog
		await expect(page.getByRole("dialog")).toBeVisible();

		// Fill required fields
		await page.getByLabel(/^name/i).fill("Engineering On-Call");

		// Explicitly select a known timezone to avoid browser default issues
		await page.locator("#schedule-timezone").click();
		await page.getByRole("option", { name: "America/New_York" }).click();

		// Fill handoff time (default is 09:00:00)
		await page.getByLabel(/handoff time/i).fill("09:00:00");

		// Fill rotation start date (should be pre-filled with today)
		const startDateInput = page.getByLabel(/rotation start date/i);
		await expect(startDateInput).toBeVisible();

		// Select at least one team (the test org has one team created in fixture)
		// Find checkbox for the team
		const teamCheckbox = page.locator(`#team-${orgContext.teamId}`);
		await teamCheckbox.check();

		// Submit the form
		await page.getByRole("button", { name: /^create$/i }).click();

		// Wait for success toast
		await expect(page.getByText(/schedule created/i)).toBeVisible({
			timeout: 10000,
		});

		// Verify dialog closes
		await expect(page.getByRole("dialog")).not.toBeVisible();

		// Verify schedule appears in list (page should reload/invalidate)
		await page.waitForTimeout(1000); // Brief wait for mutation to complete
		await invalidateByReload(page);
		await expect(page.getByText("Engineering On-Call").first()).toBeVisible();
	});

	test("schedule detail page shows calendar", async ({ page, orgContext }) => {
		// First, create a schedule
		await page.goto("/dashboard/schedules");
		await page.waitForLoadState("networkidle");

		await page
			.getByRole("button", { name: /create schedule/i })
			.first()
			.click();
		await expect(page.getByRole("dialog")).toBeVisible();

		await page.getByLabel(/^name/i).fill("Test Schedule for Calendar");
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

		// Click on the schedule to navigate to detail page
		await page.getByText("Test Schedule for Calendar").first().click();

		// Wait for detail page URL
		await page.waitForURL(/\/dashboard\/schedules\/[a-z0-9-]+/, {
			timeout: 10000,
		});

		// Verify calendar is rendered
		// Calendar has day headers (Sun, Mon, Tue, etc.)
		await expect(page.getByText("Sun").first()).toBeVisible();
		await expect(page.getByText("Mon").first()).toBeVisible();
		await expect(page.getByText("Tue").first()).toBeVisible();

		// Verify month/year heading is visible
		const now = new Date();
		const monthNames = [
			"January",
			"February",
			"March",
			"April",
			"May",
			"June",
			"July",
			"August",
			"September",
			"October",
			"November",
			"December",
		];
		const currentMonth = monthNames[now.getMonth()];
		await expect(
			page.getByRole("heading", { name: new RegExp(currentMonth, "i") }),
		).toBeVisible();

		// Verify navigation buttons
		await expect(
			page
				.getByRole("button")
				.filter({ has: page.locator("svg") })
				.first(),
		).toBeVisible(); // Previous month button
		await expect(
			page
				.getByRole("button")
				.filter({ has: page.locator("svg") })
				.last(),
		).toBeVisible(); // Next month button

		// Verify at least one calendar cell is present with the team name
		await expect(page.getByText(orgContext.teamName).first()).toBeVisible();
	});
});
