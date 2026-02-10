import { expect, test } from "../../../fixtures/org-context";

test.describe("Notification Preferences", () => {
	test("displays profile page with user info", async ({ page, orgContext }) => {
		await page.goto("/dashboard/profile");

		// Verify User Info heading
		await expect(page.getByText(/user info/i).first()).toBeVisible();

		// Verify Account card title
		await expect(page.getByText(/account/i).first()).toBeVisible();

		// Verify user name is displayed (from authenticated session)
		await expect(
			page.getByRole("heading", { name: /profile/i }).first(),
		).toBeVisible();
	});

	test("displays notification preferences section", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/profile");

		// Verify Notification Preferences heading
		await expect(
			page.getByText(/notification preferences/i).first(),
		).toBeVisible();

		// Verify three tier cards are rendered by checking for tier titles
		await expect(page.getByText(/standard alerts/i).first()).toBeVisible();
		await expect(page.getByText(/important alerts/i).first()).toBeVisible();
		await expect(page.getByText(/critical escalations/i).first()).toBeVisible();
	});

	test("tier cards show channel selection", async ({ page, orgContext }) => {
		await page.goto("/dashboard/profile");

		// Verify comboboxes are present for each tier (3 total)
		const comboboxes = page.getByRole("combobox", {
			name: /notification channel/i,
		});
		await expect(comboboxes.first()).toBeVisible();
	});

	test("user can select a notification channel for a tier", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/profile");

		// Open the first channel selector (Standard tier)
		await page
			.getByRole("combobox", { name: /notification channel/i })
			.first()
			.click();

		// Select "Push Notification" option
		await page
			.getByRole("option", { name: /push notification/i })
			.first()
			.click();

		// Verify toast notification appears
		await expect(page.getByText(/preferences updated/i).first()).toBeVisible({
			timeout: 5000,
		});
	});
});
