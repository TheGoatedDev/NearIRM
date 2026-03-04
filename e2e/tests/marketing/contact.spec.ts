import { expect, test } from "../../fixtures/base";

test.describe("Contact Page", () => {
	test("displays contact heading and description", async ({ page }) => {
		await page.goto("/contact");

		// Assert hero heading is visible
		await expect(
			page.getByRole("heading", { name: /get in touch/i }),
		).toBeVisible();

		// Assert description text is visible
		await expect(
			page.getByText(/questions about pricing.*drop us a message/i),
		).toBeVisible();
	});

	test("displays form with required fields", async ({ page }) => {
		await page.goto("/contact");

		// Assert form fields are visible
		await expect(page.getByLabel("Name")).toBeVisible();
		await expect(page.getByLabel("Email")).toBeVisible();
		await expect(page.getByLabel("Message")).toBeVisible();

		// Assert submit button is visible
		await expect(
			page.getByRole("button", { name: /send message/i }),
		).toBeVisible();
	});

	test("shows validation errors for empty submission", async ({ page }) => {
		await page.goto("/contact");

		// Try to submit without filling fields
		await page.getByRole("button", { name: /send message/i }).click();

		// Check that browser validation prevented submission
		// The form uses HTML required attributes, so native validation applies
		const form = page.locator("form");
		const isValid = await form.evaluate((f: HTMLFormElement) =>
			f.checkValidity(),
		);

		expect(isValid).toBe(false);
	});

	test("displays alternative email contact", async ({ page }) => {
		await page.goto("/contact");

		// Assert mailto link is visible
		await expect(
			page.getByRole("link", { name: /irm@nearlunar\.com/i }),
		).toBeVisible();
	});
});
