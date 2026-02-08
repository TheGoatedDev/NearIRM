/**
 * Polar API mock server for E2E tests.
 *
 * Provides HTTP endpoints for Polar billing operations:
 * - POST /v1/customers (customer creation)
 * - POST /v1/checkout/custom (checkout session creation)
 * - POST /v1/customers/portal/sessions (portal URL generation)
 * - GET /v1/subscriptions* (subscription list)
 * - GET /health (health check)
 *
 * All requests are logged for test verification.
 */

import type { Server } from "node:http";
import { createServer } from "node:http";

export interface PolarMockServer {
	server: Server;
	port: number;
	url: string;
	requests: Array<{
		url: string;
		method: string;
		body: any;
		headers: Record<string, string>;
	}>;
}

/**
 * Create a Polar API mock server instance.
 */
export function createPolarMockServer(port = 3001): PolarMockServer {
	const requests: PolarMockServer["requests"] = [];

	const server = createServer((req, res) => {
		// Collect request body
		const chunks: Buffer[] = [];
		req.on("data", (chunk) => chunks.push(chunk));
		req.on("end", () => {
			const rawBody = Buffer.concat(chunks).toString("utf-8");
			let parsedBody: any = null;

			// Try to parse as JSON
			if (rawBody) {
				try {
					parsedBody = JSON.parse(rawBody);
				} catch {
					// Non-JSON body, leave as null
				}
			}

			// Log request
			const headers: Record<string, string> = {};
			for (const [key, value] of Object.entries(req.headers)) {
				if (typeof value === "string") {
					headers[key] = value;
				} else if (Array.isArray(value)) {
					headers[key] = value.join(", ");
				}
			}

			requests.push({
				url: req.url || "",
				method: req.method || "GET",
				body: parsedBody,
				headers,
			});

			// Set response headers
			res.setHeader("Content-Type", "application/json");

			// Route handling — strip query string for path matching
			const rawUrl = req.url || "";
			const method = req.method || "GET";
			const url = rawUrl.split("?")[0];

			// Health check
			if (url === "/health" && method === "GET") {
				res.writeHead(200);
				res.end(JSON.stringify({ status: "ok" }));
				return;
			}

			// GET /v1/customers - List/search customers
			if ((url === "/v1/customers" || url === "/v1/customers/") && method === "GET") {
				// Return empty list (no existing customers)
				res.writeHead(200);
				res.end(
					JSON.stringify({
						items: [],
						pagination: {
							total_count: 0,
							max_page: 1,
						},
					}),
				);
				return;
			}

			// POST /v1/customers/ - Create customer
			if ((url === "/v1/customers" || url === "/v1/customers/") && method === "POST") {
				const customerId = `cus_mock_${Date.now()}`;
				res.writeHead(201);
				res.end(
					JSON.stringify({
						id: customerId,
						created_at: new Date().toISOString(),
						modified_at: new Date().toISOString(),
						metadata: {},
						external_id: null,
						email: parsedBody?.email || "test@example.com",
						email_verified: false,
						name: parsedBody?.name || "Test User",
						billing_address: null,
						tax_id: null,
						organization_id: "org_mock_000",
						deleted_at: null,
						avatar_url: `https://avatar.vercel.sh/${customerId}`,
					}),
				);
				return;
			}

			// PATCH /v1/customers/:id - Update customer
			if (url.match(/^\/v1\/customers\/[^/]+\/?$/) && method === "PATCH") {
				const customerId = url.split("/")[3];
				res.writeHead(200);
				res.end(
					JSON.stringify({
						id: customerId,
						created_at: new Date().toISOString(),
						modified_at: new Date().toISOString(),
						metadata: {},
						external_id: parsedBody?.external_id ?? null,
						email: parsedBody?.email || "test@example.com",
						email_verified: false,
						name: parsedBody?.name || "Test User",
						billing_address: null,
						tax_id: null,
						organization_id: "org_mock_000",
						deleted_at: null,
						avatar_url: `https://avatar.vercel.sh/${customerId}`,
					}),
				);
				return;
			}

			// POST /v1/checkout/custom - Create checkout session
			if ((url === "/v1/checkout/custom" || url === "/v1/checkout/custom/") && method === "POST") {
				res.writeHead(200);
				res.end(
					JSON.stringify({
						id: `cs_mock_${Date.now()}`,
						url: `http://localhost:${port}/checkout/mock-session`,
						status: "open",
						customer_id: "cus_mock_123",
						product_id: parsedBody?.product_id || "prod_mock_123",
						created_at: new Date().toISOString(),
					}),
				);
				return;
			}

			// POST /v1/customers/portal/sessions - Create portal session
			if ((url === "/v1/customers/portal/sessions" || url === "/v1/customers/portal/sessions/") && method === "POST") {
				res.writeHead(200);
				res.end(
					JSON.stringify({
						url: `http://localhost:${port}/portal/mock-session`,
						customer_id: parsedBody?.customer_id || "cus_mock_123",
					}),
				);
				return;
			}

			// GET /v1/subscriptions - List subscriptions
			if ((url === "/v1/subscriptions" || url === "/v1/subscriptions/") && method === "GET") {
				res.writeHead(200);
				res.end(
					JSON.stringify({
						items: [
							{
								id: "sub_mock_123",
								status: "active",
								customer_id: "cus_mock_123",
								product_id: "prod_mock_monthly",
								price_id: "price_mock_123",
								current_period_start: new Date(
									Date.now() - 7 * 24 * 60 * 60 * 1000,
								).toISOString(),
								current_period_end: new Date(
									Date.now() + 23 * 24 * 60 * 60 * 1000,
								).toISOString(),
								created_at: new Date(
									Date.now() - 7 * 24 * 60 * 60 * 1000,
								).toISOString(),
							},
						],
						pagination: {
							total_count: 1,
							max_page: 1,
						},
					}),
				);
				return;
			}

			// Default: 404
			console.warn(`⚠️  Polar mock: unhandled ${method} ${rawUrl}`);
			res.writeHead(404);
			res.end(
				JSON.stringify({
					error: "Not found",
					path: rawUrl,
					method,
				}),
			);
		});
	});

	return {
		server,
		port,
		url: `http://localhost:${port}`,
		requests,
	};
}

/**
 * Start the Polar mock server.
 */
export function startPolarMock(mock: PolarMockServer): Promise<void> {
	return new Promise((resolve, reject) => {
		mock.server.once("error", reject);
		mock.server.listen(mock.port, () => {
			console.log(`✅ Polar mock server listening on ${mock.url}`);
			resolve();
		});
	});
}

/**
 * Stop the Polar mock server.
 */
export function stopPolarMock(mock: PolarMockServer): Promise<void> {
	return new Promise((resolve, reject) => {
		mock.server.close((err) => {
			if (err) {
				reject(err);
			} else {
				console.log("✅ Polar mock server stopped");
				resolve();
			}
		});
	});
}

/**
 * Clear recorded requests.
 */
export function clearPolarRequests(mock: PolarMockServer): void {
	mock.requests.length = 0;
}
