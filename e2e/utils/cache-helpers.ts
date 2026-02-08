import type { Page } from "@playwright/test";
import { waitForHydration } from "./hydration";

export async function invalidateByReload(page: Page): Promise<void> {
	// Skip reload if the page hasn't navigated yet (about:blank has no cache)
	if (page.url() === "about:blank") {
		return;
	}
	await page.reload();
	await waitForHydration(page);
}

export async function clearCacheAndNavigate(
	page: Page,
	url: string,
): Promise<void> {
	await page.goto(url);
	await waitForHydration(page);
}
