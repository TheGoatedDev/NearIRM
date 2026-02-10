import { expect, test } from "../../../fixtures/org-context";

test.describe("Integrations CRUD", () => {
	test("displays integrations page", async ({ page, orgContext }) => {
		await page.goto("/dashboard/settings/integrations");

		// Verify heading
		await expect(
			page.getByRole("heading", { name: /integrations/i }).first(),
		).toBeVisible();

		// Verify Add Integration button
		await expect(
			page.getByRole("button", { name: /add integration/i }).first(),
		).toBeVisible();
	});

	test("displays empty state when no integrations", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/settings/integrations");

		// Verify empty state message
		await expect(page.getByText(/no integrations/i)).toBeVisible();

		// Verify empty state description mentions creating an integration
		await expect(
			page.getByText(/create an integration to start receiving alerts/i),
		).toBeVisible();

		// Verify CTA button in empty state
		await expect(
			page.getByRole("button", { name: /create integration/i }),
		).toBeVisible();
	});

	test("user can open create integration dialog", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/settings/integrations");

		// Click Add Integration button
		await page
			.getByRole("button", { name: /add integration/i })
			.first()
			.click();

		// Verify dialog opens
		await expect(page.getByRole("dialog")).toBeVisible();

		// Verify dialog title
		await expect(
			page.getByRole("heading", { name: /create integration/i }).first(),
		).toBeVisible();

		// Verify form fields are present
		await expect(page.getByLabel(/^name$/i).first()).toBeVisible();
		await expect(page.getByLabel(/^type$/i).first()).toBeVisible();

		// Verify form buttons
		await expect(
			page.getByRole("button", { name: /cancel/i }).first(),
		).toBeVisible();
		await expect(
			page.getByRole("button", { name: /^create$/i }).first(),
		).toBeVisible();
	});

	test("user can create a webhook integration", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/settings/integrations");

		// Open create integration dialog
		await page
			.getByRole("button", { name: /add integration/i })
			.first()
			.click();

		// Fill in the form
		await page
			.getByLabel(/^name$/i)
			.first()
			.fill("Test Grafana Integration");

		// Select type (Grafana)
		await page
			.getByLabel(/^type$/i)
			.first()
			.click();
		await page.getByRole("option", { name: /grafana/i }).click();

		// Submit form
		await page
			.getByRole("button", { name: /^create$/i })
			.first()
			.click();

		// Verify success dialog appears
		await expect(
			page.getByRole("heading", { name: /integration created/i }).first(),
		).toBeVisible({
			timeout: 10000,
		});

		// Verify webhook URL is displayed
		await expect(page.getByText(/webhook url/i).first()).toBeVisible();

		// Verify API key is displayed
		await expect(page.getByText(/api key/i).first()).toBeVisible();

		// Close the dialog
		await page.getByRole("button", { name: /done/i }).first().click();

		// Verify integration appears in the card grid
		await expect(
			page.getByText("Test Grafana Integration").first(),
		).toBeVisible({
			timeout: 5000,
		});
	});

	test("user can delete an integration", async ({ page, orgContext }) => {
		// First, create an integration
		await page.goto("/dashboard/settings/integrations");
		await page
			.getByRole("button", { name: /add integration/i })
			.first()
			.click();
		await page
			.getByLabel(/^name$/i)
			.first()
			.fill("Integration to Delete");
		await page
			.getByLabel(/^type$/i)
			.first()
			.click();
		await page.getByRole("option", { name: /generic/i }).click();
		await page
			.getByRole("button", { name: /^create$/i })
			.first()
			.click();
		await page.getByRole("button", { name: /done/i }).first().click();

		// Wait for integration to appear
		await expect(page.getByText("Integration to Delete")).toBeVisible({
			timeout: 5000,
		});

		// Find the integration card and open the dropdown menu
		const integrationCard = page
			.locator("[data-slot='card']")
			.filter({ hasText: "Integration to Delete" })
			.first();
		const dropdownTrigger = integrationCard.locator(
			'button[aria-haspopup="menu"]',
		);
		await dropdownTrigger.click();

		// Verify dropdown menu appears with Delete and Regenerate options
		await expect(
			page.getByRole("menuitem", { name: /delete/i }).first(),
		).toBeVisible();
		await expect(
			page.getByRole("menuitem", { name: /regenerate/i }).first(),
		).toBeVisible();

		// Click Delete menu item
		await page
			.getByRole("menuitem", { name: /delete/i })
			.first()
			.click();

		// Verify the AlertDialog confirmation appears
		await expect(page.getByRole("alertdialog")).toBeVisible();

		// Verify dialog title
		await expect(
			page.getByRole("heading", { name: /delete integration/i }).first(),
		).toBeVisible();

		// Verify dialog description mentions the integration name
		await expect(page.getByText(/Integration to Delete/).first()).toBeVisible();

		// Click Delete confirmation button
		await page
			.getByRole("button", { name: /^delete$/i })
			.first()
			.click();

		// Verify toast "Integration deleted"
		await expect(page.getByText(/integration deleted/i).first()).toBeVisible({
			timeout: 5000,
		});

		// Verify the integration card is no longer visible
		await expect(
			page.getByText("Integration to Delete").first(),
		).not.toBeVisible();
	});
});
