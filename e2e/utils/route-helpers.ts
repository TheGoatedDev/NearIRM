/**
 * Reusable Playwright page.route() patterns for browser-side API interception.
 *
 * These helpers must be called BEFORE page.goto() since route interception is
 * set up synchronously when the route is registered.
 *
 * IMPORTANT: The tRPC client uses httpBatchStreamLink which batches multiple
 * procedure calls into a single HTTP request (e.g., /api/trpc/billing.getStatus,teams.listOrgMembers?batch=1).
 * The response format is JSONL (JSON Lines), NOT a JSON array.
 *
 * This module provides a batch-aware mock handler that correctly intercepts
 * individual procedures within batched requests and returns proper JSONL responses.
 */

import type { Page, Route } from "@playwright/test";

/**
 * Build a JSONL head line for httpBatchStreamLink.
 *
 * The streaming format sends a single "head" line containing all results keyed by index.
 * Each value is an EncodedValue: [[data]] for synchronous results.
 * The entire line is SuperJSON-serialized (wrapped in {json: ...}).
 *
 * Format: {"json": {"0": [[{result: {data: value0}}]], "1": [[{result: {data: value1}}]]}}\n
 */
function buildJsonlHead(results: Record<string, unknown>): string {
	// Line-level SuperJSON serialization (no meta needed for JSON-safe types)
	return JSON.stringify({ json: results }) + "\n";
}

/**
 * Set up batch-aware tRPC mocks for httpBatchStreamLink.
 *
 * Registers a single route handler on `** /api/trpc/**` that:
 * 1. Extracts procedure names from the batched URL
 * 2. For batches with NO mocked procedures: passes through via route.continue()
 * 3. For batches with ALL mocked procedures: returns a fully mocked JSONL response
 * 4. For mixed batches: fetches the real streaming response, parses the JSONL head,
 *    replaces mocked entries, and returns the modified JSONL response
 *
 * @param page - Playwright Page instance
 * @param mocks - Map of procedure name to mock response data (the raw data, not wrapped)
 */
export async function setupTrpcMocks(
	page: Page,
	mocks: Record<string, unknown>,
): Promise<void> {
	const mockedProcs = new Set(Object.keys(mocks));

	await page.route("**/api/trpc/**", async (route: Route) => {
		const url = route.request().url();

		// Extract procedure names from URL: /api/trpc/proc1,proc2,proc3?batch=1&input=...
		const pathMatch = url.match(/\/api\/trpc\/([^?]+)/);
		if (!pathMatch) {
			await route.continue();
			return;
		}

		const procedures = pathMatch[1].split(",");
		const hasMockedProc = procedures.some((p) => mockedProcs.has(p));

		if (!hasMockedProc) {
			// No mocked procedures in this batch - pass through
			await route.continue();
			return;
		}

		// Check if ALL procedures are mocked
		const allMocked = procedures.every((p) => mockedProcs.has(p));

		if (allMocked) {
			// All procedures mocked - build full JSONL response
			const head: Record<string, unknown> = {};
			for (let i = 0; i < procedures.length; i++) {
				// EncodedValue for synchronous data: [[value]]
				head[String(i)] = [[{ result: { data: mocks[procedures[i]] } }]];
			}

			await route.fulfill({
				status: 200,
				headers: {
					"content-type": "application/json",
					"transfer-encoding": "chunked",
				},
				body: buildJsonlHead(head),
			});
			return;
		}

		// Mixed batch: some mocked, some real
		// Fetch the real response (streaming JSONL format) and modify in-place
		let realResponse: Awaited<ReturnType<Route["fetch"]>>;
		try {
			realResponse = await route.fetch();
		} catch {
			// If fetch fails, return what we can
			const head: Record<string, unknown> = {};
			for (let i = 0; i < procedures.length; i++) {
				if (mockedProcs.has(procedures[i])) {
					head[String(i)] = [[{ result: { data: mocks[procedures[i]] } }]];
				} else {
					head[String(i)] = [[{ result: { data: null } }]];
				}
			}
			await route.fulfill({
				status: 200,
				headers: {
					"content-type": "application/json",
					"transfer-encoding": "chunked",
				},
				body: buildJsonlHead(head),
			});
			return;
		}

		const realBody = await realResponse.text();
		const lines = realBody.split("\n").filter((l) => l.trim());

		if (lines.length === 0) {
			// Empty response - return mocked data only
			const head: Record<string, unknown> = {};
			for (let i = 0; i < procedures.length; i++) {
				if (mockedProcs.has(procedures[i])) {
					head[String(i)] = [[{ result: { data: mocks[procedures[i]] } }]];
				} else {
					head[String(i)] = [[{ result: { data: null } }]];
				}
			}
			await route.fulfill({
				status: 200,
				headers: {
					"content-type": "application/json",
					"transfer-encoding": "chunked",
				},
				body: buildJsonlHead(head),
			});
			return;
		}

		try {
			// First line is the JSONL head, SuperJSON-serialized:
			// {"json": {"0": [[result0]], "1": [[result1]], ...}, "meta": {...}}
			const parsed = JSON.parse(lines[0]) as {
				json: Record<string, unknown>;
				meta?: { values?: Record<string, unknown> };
			};

			// Replace mocked procedure entries in the head
			for (let i = 0; i < procedures.length; i++) {
				if (mockedProcs.has(procedures[i])) {
					const idx = String(i);
					// Replace the EncodedValue with our mock data
					parsed.json[idx] = [[{ result: { data: mocks[procedures[i]] } }]];

					// Remove any SuperJSON meta entries for the replaced index
					// Meta paths are like "0.0.0.result.data.someField"
					if (parsed.meta?.values) {
						for (const path of Object.keys(parsed.meta.values)) {
							if (path === idx || path.startsWith(`${idx}.`)) {
								delete parsed.meta.values[path];
							}
						}
					}
				}
			}

			// Filter chunk lines to prevent real server data from overwriting mocked procedures
			const filteredChunks: string[] = [];
			for (const chunkLine of lines.slice(1)) {
				try {
					const chunk = JSON.parse(chunkLine) as {
						json: Record<string, unknown>;
						meta?: { values?: Record<string, unknown> };
					};
					// Get the indices in this chunk
					const chunkIndices = Object.keys(chunk.json);
					// Check which indices correspond to mocked procedures
					const mockedIndices = chunkIndices.filter((idx) => {
						const procIndex = Number(idx);
						return (
							!isNaN(procIndex) &&
							procIndex < procedures.length &&
							mockedProcs.has(procedures[procIndex])
						);
					});

					if (mockedIndices.length === chunkIndices.length) {
						// All indices in this chunk are mocked - skip entire line
						continue;
					}

					if (mockedIndices.length > 0) {
						// Mixed chunk - remove mocked indices
						for (const idx of mockedIndices) {
							delete chunk.json[idx];
							// Also clean meta
							if (chunk.meta?.values) {
								for (const path of Object.keys(chunk.meta.values)) {
									if (path === idx || path.startsWith(`${idx}.`)) {
										delete chunk.meta.values[path];
									}
								}
							}
						}
					}

					// Keep chunk with remaining indices
					filteredChunks.push(JSON.stringify(chunk));
				} catch {
					// Can't parse chunk line - keep it as-is (safe fallback)
					filteredChunks.push(chunkLine);
				}
			}

			// Reconstruct the response: modified head + filtered chunk lines
			const modifiedLines = [JSON.stringify(parsed), ...filteredChunks];

			await route.fulfill({
				status: realResponse.status(),
				headers: {
					"content-type": "application/json",
					"transfer-encoding": "chunked",
				},
				body: modifiedLines.join("\n") + "\n",
			});
		} catch {
			// Parse failed - pass through the original response
			await route.fulfill({
				status: realResponse.status(),
				headers: Object.fromEntries(Object.entries(realResponse.headers())),
				body: realBody,
			});
		}
	});
}

/**
 * Remove all tRPC mock routes set up by setupTrpcMocks.
 */
export async function clearTrpcMocks(page: Page): Promise<void> {
	await page.unroute("**/api/trpc/**");
}

/**
 * Mock subscription checkout response.
 * This is NOT a tRPC endpoint, so it doesn't need JSONL format.
 */
export async function mockSubscriptionCheckout(
	page: Page,
	checkoutUrl: string,
): Promise<void> {
	await page.route("**/api/auth/checkout*", async (route: Route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({ url: checkoutUrl }),
		});
	});
}

/**
 * Mock customer portal response.
 * This is NOT a tRPC endpoint, so it doesn't need JSONL format.
 */
export async function mockCustomerPortal(
	page: Page,
	portalUrl: string,
): Promise<void> {
	await page.route("**/api/auth/customer/portal*", async (route: Route) => {
		await route.fulfill({
			status: 200,
			contentType: "application/json",
			body: JSON.stringify({ url: portalUrl }),
		});
	});
}
