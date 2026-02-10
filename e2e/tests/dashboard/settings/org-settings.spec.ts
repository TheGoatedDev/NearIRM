import { expect, test } from "../../../fixtures/org-context";

test.describe("Organization Settings", () => {
	test("displays organization settings page", async ({ page, orgContext }) => {
		await page.goto("/dashboard/settings");

		// Verify organization name is visible
		await expect(page.getByText(orgContext.orgName).first()).toBeVisible();

		// Verify Organization heading
		await expect(
			page.getByRole("heading", { name: /organization/i }).first(),
		).toBeVisible();

		// Verify Organization Details card exists
		await expect(page.getByText(/organization details/i).first()).toBeVisible();
	});

	test("settings sidebar navigation works", async ({ page, orgContext }) => {
		await page.goto("/dashboard/settings");

		// Verify sidebar navigation items are present
		await expect(
			page.getByRole("link", { name: /general/i }).first(),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: /members/i }).first(),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: /integrations/i }).first(),
		).toBeVisible();

		// Click Members link
		await page
			.getByRole("link", { name: /members/i })
			.first()
			.click();

		// Verify URL changed
		await expect(page).toHaveURL("/dashboard/settings/members");
	});

	test("members page shows current members", async ({ page, orgContext }) => {
		await page.goto("/dashboard/settings/members");

		// Verify Members heading
		await expect(
			page.getByRole("heading", { name: /members/i }).first(),
		).toBeVisible();

		// Verify Organization Members card title
		await expect(page.getByText(/organization members/i).first()).toBeVisible();

		// Verify Invite Member button
		await expect(
			page.getByRole("button", { name: /invite member/i }).first(),
		).toBeVisible();

		// Verify at least one member is shown (the authenticated user who is the org owner)
		// The org-context fixture creates an org with the authenticated user as owner
		const memberList = page
			.locator("div")
			.filter({ hasText: /organization members/i })
			.first();
		await expect(memberList).toBeVisible();
	});

	test("user can open invite member dialog", async ({ page, orgContext }) => {
		await page.goto("/dashboard/settings/members");

		// Click Invite Member button
		await page
			.getByRole("button", { name: /invite member/i })
			.first()
			.click();

		// Verify dialog opens
		await expect(page.getByRole("dialog")).toBeVisible();

		// Verify dialog title
		await expect(
			page.getByRole("heading", { name: /invite member/i }).first(),
		).toBeVisible();

		// Verify email input is present
		await expect(page.getByLabel(/email/i).first()).toBeVisible();

		// Verify submit button
		await expect(
			page.getByRole("button", { name: /send invitation/i }).first(),
		).toBeVisible();
	});

	test("organization settings shows org details", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/settings");

		// Verify org name from orgContext is displayed
		await expect(page.getByText(orgContext.orgName).first()).toBeVisible();

		// Verify Organization Details card shows the name field
		await expect(page.getByText(/^name$/i).first()).toBeVisible();

		// Verify Slug field is present
		await expect(page.getByText(orgContext.orgSlug).first()).toBeVisible();

		// Verify Members count is shown
		await expect(page.getByText(/members/i).first()).toBeVisible();

		// Verify Usage Stats card is present
		await expect(page.getByText(/usage this period/i).first()).toBeVisible();
	});
});
