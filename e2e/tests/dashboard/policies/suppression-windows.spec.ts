import { expect, test } from "../../../fixtures/org-context";

test.describe("Suppression Windows", () => {
	test("suppression windows section is visible on policies page", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/policies");

		// Verify suppression windows section heading with icon
		await expect(
			page.getByRole("heading", { name: /suppression windows/i }),
		).toBeVisible();

		// Verify there's a button to create a new suppression window
		await expect(
			page.getByRole("button", { name: /create window/i }),
		).toBeVisible();
	});

	test("user can open suppression window creation dialog", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/policies");

		// Click the button to create a suppression window
		await page.getByRole("button", { name: /create window/i }).click();

		// Verify dialog opens with heading
		await expect(
			page.getByRole("heading", { name: /create suppression window/i }),
		).toBeVisible();

		// Verify form fields are present:
		// - Name field
		await expect(page.getByLabel(/^name/i)).toBeVisible();

		// - Start time field
		await expect(page.getByLabel(/start time/i)).toBeVisible();

		// - End time field
		await expect(page.getByLabel(/end time/i)).toBeVisible();

		// - Reason field (optional)
		await expect(page.getByLabel(/reason/i)).toBeVisible();

		// Verify cancel and create buttons
		await expect(page.getByRole("button", { name: /^cancel$/i })).toBeVisible();
		await expect(page.getByRole("button", { name: /^create$/i })).toBeVisible();
	});

	test("user can create a suppression window", async ({ page, orgContext }) => {
		await page.goto("/dashboard/policies");

		// Open the creation dialog
		await page.getByRole("button", { name: /create window/i }).click();

		// Wait for dialog to open
		await expect(
			page.getByRole("heading", { name: /create suppression window/i }),
		).toBeVisible();

		// Fill in required fields
		await page.getByLabel(/^name/i).fill("Planned Maintenance - Test");

		// Set start time (now)
		const now = new Date();
		const startTime = new Date(now.getTime() + 60 * 1000); // 1 minute from now
		const startTimeString = startTime.toISOString().slice(0, 16);
		await page.getByLabel(/start time/i).fill(startTimeString);

		// Set end time (2 hours from now)
		const endTime = new Date(now.getTime() + 2 * 60 * 60 * 1000);
		const endTimeString = endTime.toISOString().slice(0, 16);
		await page.getByLabel(/end time/i).fill(endTimeString);

		// Fill in reason (optional)
		await page
			.getByLabel(/reason/i)
			.fill("Testing suppression window creation");

		// Submit the form
		await page.getByRole("button", { name: /^create$/i }).click();

		// Verify toast notification of success (toast uses role="status")
		await expect(page.getByText(/suppression window created/i)).toBeVisible();

		// Verify the dialog closes
		await expect(
			page.getByRole("heading", { name: /create suppression window/i }),
		).not.toBeVisible();

		// Verify the suppression window appears in the table
		await expect(page.getByText("Planned Maintenance - Test")).toBeVisible();

		// Verify the status badge shows "Scheduled" (since start time is in the future)
		await expect(page.getByText(/scheduled/i)).toBeVisible();

		// Verify the reason appears in the table
		await expect(
			page.getByText("Testing suppression window creation"),
		).toBeVisible();
	});
});
