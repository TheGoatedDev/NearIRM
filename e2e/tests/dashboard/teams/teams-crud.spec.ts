import { expect, test } from "../../../fixtures/org-context";
import { invalidateByReload } from "../../../utils/cache-helpers";

test.describe("Teams CRUD", () => {
	test("displays teams list with seeded team", async ({ page, orgContext }) => {
		await page.goto("/dashboard/teams");

		// Verify seeded team is visible in the table
		await expect(page.getByText(orgContext.teamName).first()).toBeVisible();

		// Verify Create Team button is visible
		await expect(
			page.getByRole("button", { name: /create team/i }),
		).toBeVisible();
	});

	test("user can create a new team", async ({ page, orgContext }) => {
		await page.goto("/dashboard/teams");

		// Click Create Team button
		await page.getByRole("button", { name: /create team/i }).click();

		// Fill team name
		await page.getByLabel(/^name/i).fill("Platform Team");

		// Fill description
		await page.getByLabel(/description/i).fill("Backend infrastructure");

		// Submit form
		await page.getByRole("button", { name: /^create$/i }).click();

		// Verify optimistic update - team appears immediately
		await expect(page.getByText("Platform Team").first()).toBeVisible();

		// Verify success toast
		await expect(page.getByText(/team created/i)).toBeVisible({
			timeout: 5000,
		});

		// Verify dialog is closed
		await expect(page.getByRole("dialog")).not.toBeVisible();
	});

	test("user can view team detail page", async ({ page, orgContext }) => {
		await page.goto("/dashboard/teams");

		// Click on the seeded team row to navigate to detail
		// The row is clickable via the TableRow onClick handler
		await page.getByText(orgContext.teamName).first().click();

		// Wait for URL to change to team detail page
		await page.waitForURL(/\/dashboard\/teams\/[a-z0-9]+/);

		// Verify Team Information card heading (rendered as CardTitle, not heading element)
		await expect(page.getByText(/team information/i).first()).toBeVisible();

		// Verify description section exists (shows text or "No description provided")
		await expect(page.getByText(/description/i).first()).toBeVisible();

		// Verify Members heading is visible
		await expect(page.getByRole("heading", { name: /members/i })).toBeVisible();
	});

	test("user can archive a team", async ({ page, orgContext }) => {
		await page.goto("/dashboard/teams");

		// First create a new team to archive (don't archive fixture team)
		await page.getByRole("button", { name: /create team/i }).click();
		await page.getByLabel(/^name/i).fill("Temp Team");
		await page.getByRole("button", { name: /^create$/i }).click();

		// Wait for team to appear in list
		await expect(page.getByText("Temp Team").first()).toBeVisible();

		// Click the team to navigate to detail page
		await page.getByText("Temp Team").first().click();

		// Wait for detail page to load
		await page.waitForURL(/\/dashboard\/teams\/[a-z0-9]+/);

		// Click Archive Team button
		await page.getByRole("button", { name: /archive team/i }).click();

		// Confirm in the AlertDialog
		await expect(page.getByRole("alertdialog")).toBeVisible();
		await page
			.getByRole("alertdialog")
			.getByRole("button", { name: /archive/i })
			.click();

		// Verify redirect to teams list
		await page.waitForURL("/dashboard/teams");

		// Force data refresh to ensure archived team is excluded
		await invalidateByReload(page);

		// Verify team is no longer visible in the list
		await expect(page.getByText("Temp Team").first()).not.toBeVisible();
	});

	test("team name validation shows error for short names", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/teams");

		// Click Create Team
		await page.getByRole("button", { name: /create team/i }).click();

		// Fill name with 2 characters (below min of 3)
		const nameInput = page.getByLabel(/^name/i);
		await nameInput.fill("AB");

		// Blur the field to trigger validation
		await nameInput.blur();

		// Verify error message is displayed
		await expect(
			page.getByText(/name must be at least 3 characters/i),
		).toBeVisible();
	});

	test("team row dropdown has edit option", async ({ page, orgContext }) => {
		await page.goto("/dashboard/teams");

		// Find and click the actions dropdown for the seeded team
		const dropdownButton = page.getByRole("button", {
			name: new RegExp(`open menu for ${orgContext.teamName}`, "i"),
		});
		await dropdownButton.click();

		// Verify Edit menu item is visible
		await expect(page.getByRole("menuitem", { name: /edit/i })).toBeVisible();

		// Verify Archive menu item is also visible
		await expect(
			page.getByRole("menuitem", { name: /archive/i }),
		).toBeVisible();

		// NOTE: The Edit menu item is currently a placeholder with no onClick handler.
		// This test verifies the UI element exists. Full edit flow (inline or dialog-based
		// name/description editing) is not yet implemented in the UI.
	});
});
