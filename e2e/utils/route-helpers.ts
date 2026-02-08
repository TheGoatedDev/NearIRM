/**
 * Reusable Playwright page.route() patterns for browser-side API interception.
 *
 * These helpers must be called BEFORE page.goto() since route interception is
 * set up synchronously when the route is registered.
 */

import type { Page, Route } from "@playwright/test";

/**
 * Mock billing status responses for tRPC billing.getStatus and billing.getOwnerStatus.
 */
export async function mockBillingStatus(
	page: Page,
	status: Record<string, unknown>,
): Promise<void> {
	await page.route("**/api/trpc/billing.getStatus*", async (route: Route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([{ result: { data: status } }]),
		});
	});

	await page.route(
		"**/api/trpc/billing.getOwnerStatus*",
		async (route: Route) => {
			await route.fulfill({
				status: 200,
				contentType: "application/json",
				body: JSON.stringify([{ result: { data: status } }]),
			});
		},
	);
}

/**
 * Mock subscription checkout response.
 */
export async function mockSubscriptionCheckout(
	page: Page,
	checkoutUrl: string,
): Promise<void> {
	await page.route("**/api/auth/polar/checkout*", async (route: Route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({ url: checkoutUrl }),
		});
	});
}

/**
 * Mock a tRPC query procedure with custom response data.
 */
export async function mockTrpcQuery(
	page: Page,
	procedureName: string,
	data: unknown,
): Promise<void> {
	await page.route(`**/api/trpc/${procedureName}*`, async (route: Route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([{ result: { data } }]),
		});
	});
}

/**
 * Mock a tRPC mutation procedure with custom response data.
 */
export async function mockTrpcMutation(
	page: Page,
	procedureName: string,
	data: unknown,
): Promise<void> {
	await page.route(`**/api/trpc/${procedureName}*`, async (route: Route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([{ result: { data } }]),
		});
	});
}

/**
 * Mock a tRPC error response.
 */
export async function mockTrpcError(
	page: Page,
	procedureName: string,
	code: string,
	message: string,
): Promise<void> {
	await page.route(`**/api/trpc/${procedureName}*`, async (route: Route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify([{ error: { json: { code, message } } }]),
		});
	});
}
