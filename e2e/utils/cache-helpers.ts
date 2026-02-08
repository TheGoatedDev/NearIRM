import type { Page } from "@playwright/test";
import { waitForHydration } from "./hydration";

export async function invalidateByReload(page: Page): Promise<void> {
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
