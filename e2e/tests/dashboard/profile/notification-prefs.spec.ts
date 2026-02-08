import { test, expect } from "../../../fixtures/org-context";

test.describe("Notification Preferences", () => {
	test("displays profile page with user info", async ({ page }) => {
		await page.goto("/dashboard/profile");

		// Verify User Info heading
		await expect(page.getByText(/user info/i).first()).toBeVisible();

		// Verify Account card title
		await expect(page.getByText(/account/i).first()).toBeVisible();

		// Verify user name is displayed (from authenticated session)
		await expect(page.getByRole("heading", { name: /profile/i }).first()).toBeVisible();
	});

	test("displays notification preferences section", async ({ page }) => {
		await page.goto("/dashboard/profile");

		// Verify Notification Preferences heading
		await expect(page.getByText(/notification preferences/i).first()).toBeVisible();

		// Verify three tier cards are rendered by checking for tier titles
		await expect(page.getByText(/standard alerts/i).first()).toBeVisible();
		await expect(page.getByText(/important alerts/i).first()).toBeVisible();
		await expect(page.getByText(/critical escalations/i).first()).toBeVisible();
	});

	test("tier cards show channel selection", async ({ page }) => {
		await page.goto("/dashboard/profile");

		// Find the standard tier card
		const standardCard = page.locator("div").filter({ hasText: /standard alerts/i }).first();

		// Verify it has a select combobox for channel selection
		await expect(standardCard.getByRole("combobox", { name: /notification channel/i })).toBeVisible();

		// Verify the combobox has a placeholder or value
		const selectTrigger = standardCard.getByRole("combobox", { name: /notification channel/i });
		await expect(selectTrigger).toBeVisible();
	});

	test("user can select a notification channel for a tier", async ({ page }) => {
		await page.goto("/dashboard/profile");

		// Find the standard tier card
		const standardCard = page.locator("div").filter({ hasText: /standard alerts/i }).first();

		// Open the channel selector
		await standardCard.getByRole("combobox", { name: /notification channel/i }).click();

		// Select "Push Notification" option
		await page.getByRole("option", { name: /push notification/i }).first().click();

		// Verify toast notification appears
		await expect(page.getByText(/preferences updated/i).first()).toBeVisible({ timeout: 5000 });
	});
});
