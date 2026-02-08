import { expect, test } from "../../../fixtures/org-context";

test.describe("Policy CRUD", () => {
	test("displays policies list page", async ({ page, orgContext }) => {
		await page.goto("/dashboard/policies");

		// Verify page title is set via useSetPageHeader
		await expect(page).toHaveTitle(/Notification Policies/);

		// Verify Create Policy link is visible (it's a Button asChild wrapping Link)
		await expect(
			page.getByRole("link", { name: /create policy/i }),
		).toBeVisible();
	});

	test("create policy page shows form", async ({ page, orgContext }) => {
		await page.goto("/dashboard/policies/new");

		// Verify page title
		await expect(page).toHaveTitle(/Create Policy/);

		// Verify Policy Details card heading
		await expect(
			page.getByRole("heading", { name: /policy details/i }),
		).toBeVisible();

		// Verify name input field
		await expect(page.getByLabel(/^name/i)).toBeVisible();

		// Verify description field
		await expect(page.getByLabel(/description/i)).toBeVisible();

		// Verify Matching Rules section heading
		await expect(
			page.getByRole("heading", { name: /matching rules/i }),
		).toBeVisible();

		// Verify Escalation Steps section heading
		await expect(
			page.getByRole("heading", { name: /escalation steps/i }),
		).toBeVisible();

		// Verify Create Policy button
		await expect(
			page.getByRole("button", { name: /create policy/i }),
		).toBeVisible();
	});

	test("user can create a basic policy", async ({ page, orgContext }) => {
		await page.goto("/dashboard/policies/new");

		// Fill in policy name
		await page.getByLabel(/^name/i).fill("Test Production Policy");

		// Fill in description
		await page
			.getByLabel(/description/i)
			.fill("Test policy for production alerts");

		// Add an escalation step (required)
		await page.getByRole("button", { name: /add escalation step/i }).click();

		// Verify Step 1 appears
		await expect(page.getByText("Step 1")).toBeVisible();

		// The step card has default values: targetType="team", timeout=15, tier="standard"
		// Select a team from the dropdown (Radix UI Select component)
		// Click the "Team" combobox to open it (the target selection combobox)
		await page
			.getByRole("combobox")
			.filter({ hasText: /select team/i })
			.click();

		// Select the org team from the dropdown
		await page
			.getByRole("option")
			.filter({ hasText: orgContext.teamName })
			.click();

		// Wait for form to be valid and submit
		const submitButton = page.getByRole("button", { name: /create policy/i });
		await expect(submitButton).toBeEnabled();
		await submitButton.click();

		// Verify redirect to policies list
		await expect(page).toHaveURL(/\/dashboard\/policies$/);

		// Verify the policy appears in the list
		await expect(page.getByText("Test Production Policy")).toBeVisible();
	});

	test("policy form shows escalation steps section and add step works", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/policies/new");

		// Verify Escalation Steps card heading
		await expect(
			page.getByRole("heading", { name: /escalation steps/i }),
		).toBeVisible();

		// Verify empty state message
		await expect(page.getByText(/no escalation steps defined/i)).toBeVisible();

		// Verify "Add Escalation Step" button
		const addStepButton = page.getByRole("button", {
			name: /add escalation step/i,
		});
		await expect(addStepButton).toBeVisible();

		// Click to add first step
		await addStepButton.click();

		// Verify Step 1 badge appears
		await expect(page.getByText("Step 1")).toBeVisible();

		// Verify the step card has form fields:
		// - "Notify" label is visible
		await expect(page.getByText("Notify").first()).toBeVisible();

		// - The Notify combobox shows "Team" (default value)
		const notifyCombobox = page.getByRole("combobox").first();
		await expect(notifyCombobox).toContainText("Team");

		// - Target selection label "Team" is visible (changes based on targetType)
		await expect(
			page
				.locator("label")
				.filter({ hasText: /^Team$/ })
				.first(),
		).toBeVisible();

		// - "Timeout (minutes)" input with default value 15
		const timeoutInput = page.getByLabel(/timeout/i);
		await expect(timeoutInput).toHaveValue("15");

		// - "Notification Tier" combobox shows "Standard" (default value)
		const tierCombobox = page.getByRole("combobox").last();
		await expect(tierCombobox).toContainText("Standard");

		// Click "Add Escalation Step" again
		await addStepButton.click();

		// Verify "Step 2" badge appears
		await expect(page.getByText("Step 2")).toBeVisible();

		// Verify there are now 2 step cards (by counting "Step N" badges)
		const stepBadges = page.getByText(/^Step \d+$/);
		await expect(stepBadges).toHaveCount(2);

		// Verify the remove button exists on each step card (X button with sr-only "Remove step")
		const removeButtons = page.getByRole("button", { name: /remove step/i });
		await expect(removeButtons).toHaveCount(2);

		// Click the second remove button to remove Step 2
		await removeButtons.nth(1).click();

		// Verify Step 2 disappears and only Step 1 remains
		await expect(page.getByText("Step 2")).not.toBeVisible();
		await expect(page.getByText("Step 1")).toBeVisible();
		await expect(stepBadges).toHaveCount(1);
	});

	test("policies list shows create policy CTA when empty (or lists policies)", async ({
		page,
		orgContext,
	}) => {
		await page.goto("/dashboard/policies");

		// The page either shows the empty state or a list of policies
		// Check if empty state is visible
		const emptyState = page.getByText(/no policies yet/i);
		const createButton = page.getByRole("link", { name: /create policy/i });

		// At minimum, the create button should be visible
		await expect(createButton).toBeVisible();

		// If we just created a policy in the previous test, it should be visible
		// Otherwise, the empty state should be visible
		const hasPolicies = await page
			.getByText("Test Production Policy")
			.isVisible()
			.catch(() => false);

		if (!hasPolicies) {
			// Empty state should be visible
			await expect(emptyState).toBeVisible();
		}
		// If policies exist, they're already verified in the create test
	});
});
