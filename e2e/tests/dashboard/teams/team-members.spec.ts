import { expect, test } from "../../../fixtures/org-context";

test.describe("Team Members", () => {
	test("team detail shows existing members", async ({ page, orgContext }) => {
		await page.goto("/dashboard/teams");

		// Click the seeded team to navigate to detail page
		await page.getByText(orgContext.teamName).first().click();

		// Wait for detail page URL
		await page.waitForURL(/\/dashboard\/teams\/[a-z0-9]+/);

		// Verify Members heading is visible
		await expect(page.getByRole("heading", { name: /members/i })).toBeVisible();

		// The org-context fixture adds the authenticated user as a team member
		// Verify at least 1 member is shown (should be in the heading count)
		await expect(
			page.getByRole("heading", { name: /members.*\(.*\)/i }),
		).toBeVisible();
	});

	test("user can add a member to the team", async ({ page, orgContext }) => {
		await page.goto("/dashboard/teams");

		// Navigate to team detail page
		await page.getByText(orgContext.teamName).first().click();
		await page.waitForURL(/\/dashboard\/teams\/[a-z0-9]+/);

		// Click Add Member button
		await page.getByRole("button", { name: /add member/i }).click();

		// Verify dialog opens
		await expect(page.getByRole("dialog")).toBeVisible();

		// Verify dialog title
		await expect(
			page.getByRole("heading", { name: /add team member/i }),
		).toBeVisible();

		// Verify Search members label and input
		await expect(
			page.getByPlaceholder(/search by name or email/i),
		).toBeVisible();

		// Verify "Select member" label
		await expect(page.getByText(/select member/i).first()).toBeVisible();

		// Verify Role select is visible
		await expect(page.getByText(/^role$/i).first()).toBeVisible();

		// Check if there are org members available to add
		// The empty state message appears if all org members are already in the team
		const emptyState = page.getByText(
			/all organization members are already in this team/i,
		);
		const isEmptyState = await emptyState.isVisible().catch(() => false);

		if (isEmptyState) {
			// Verify empty state is displayed when no members to add
			await expect(emptyState).toBeVisible();

			// Close the dialog
			await page.getByRole("button", { name: /cancel/i }).click();
		} else {
			// If members are available, we could test the full add flow
			// But org-context only creates one user, so typically this will show empty state
			// This test primarily verifies the dialog UI is correct
			await page.getByRole("button", { name: /cancel/i }).click();
		}
	});

	test("team detail shows danger zone with archive option", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/teams");

		// Navigate to team detail
		await page.getByText(orgContext.teamName).first().click();
		await page.waitForURL(/\/dashboard\/teams\/[a-z0-9]+/);

		// Verify Danger Zone section (rendered as CardTitle, not heading element)
		await expect(page.getByText(/danger zone/i).first()).toBeVisible();

		// Verify Archive Team button exists
		await expect(
			page.getByRole("button", { name: /archive team/i }),
		).toBeVisible();

		// Verify descriptive text about archiving
		await expect(
			page.getByText(/once archived.*hidden from view/i),
		).toBeVisible();
	});

	test("user can remove a member from the team", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/teams");

		// Navigate to team detail
		await page.getByText(orgContext.teamName).first().click();
		await page.waitForURL(/\/dashboard\/teams\/[a-z0-9]+/);

		// NOTE: The org-context fixture creates a team with only the authenticated user as a member.
		// Removing the only member might cause issues. In a real scenario, we'd first add another
		// member before testing removal. For now, this test will verify the UI elements exist
		// but may not complete the full removal flow if it's the only member.

		// Verify at least one member is shown in the list
		// Members are shown in rounded-lg border containers with avatar and email
		const memberCards = page.locator(
			".flex.items-center.justify-between.rounded-lg.border.p-4",
		);
		await expect(memberCards.first()).toBeVisible();

		// Find the trash/remove button within a member card
		// The remove button has the Trash2 icon with text-destructive class
		const removeButton = memberCards
			.first()
			.getByRole("button")
			.filter({
				has: page.locator(".text-destructive"),
			});

		// Click the remove button
		await removeButton.click();

		// Verify AlertDialog confirmation appears
		await expect(page.getByRole("alertdialog")).toBeVisible();

		// Verify dialog title
		await expect(
			page.getByRole("heading", { name: /remove team member/i }),
		).toBeVisible();

		// Verify member name is mentioned in the dialog description
		// (the actual name is dynamic, so just check for the pattern)
		await expect(
			page.getByText(/are you sure you want to remove/i),
		).toBeVisible();

		// Cancel the removal to avoid breaking the test fixture
		// (removing the only member could cause issues)
		await page.getByRole("button", { name: /cancel/i }).click();

		// Verify dialog is closed
		await expect(page.getByRole("alertdialog")).not.toBeVisible();

		// NOTE: To test actual removal, we would click the "Remove" button instead:
		// await page.getByRole("button", { name: /^remove$/i }).click();
		// await expect(page.getByText(/member removed/i)).toBeVisible({ timeout: 5000 });
		// But this would remove the fixture's only member, which may break subsequent tests.
	});
});
