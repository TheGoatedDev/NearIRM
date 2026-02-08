import type { Page } from "@playwright/test";

/**
 * Wait for React hydration to complete on the current page.
 *
 * The app's root layout renders a `<HydrationMarker />` client component
 * that sets `window.__HYDRATED__ = true` inside a useEffect. This function
 * waits for that flag to appear.
 */
export async function waitForHydration(
	page: Page,
	timeout = 10_000,
): Promise<void> {
	await page.waitForFunction(() => window.__HYDRATED__ === true, { timeout });
}

/**
 * Navigate to a URL and wait for hydration to complete.
 * Convenience wrapper combining page.goto + waitForHydration.
 */
export async function gotoAndWaitForHydration(
	page: Page,
	url: string,
	options?: {
		timeout?: number;
		waitUntil?: "load" | "domcontentloaded" | "networkidle" | "commit";
	},
): Promise<void> {
	await page.goto(url, options);
	await waitForHydration(page);
}
