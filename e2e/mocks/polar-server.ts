import { logger } from "../../src/lib/logger";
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
			if (
				(url === "/v1/customers" || url === "/v1/customers/") &&
				method === "GET"
			) {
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
			if (
				(url === "/v1/customers" || url === "/v1/customers/") &&
				method === "POST"
			) {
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
			if (
				(url === "/v1/checkout/custom" || url === "/v1/checkout/custom/") &&
				method === "POST"
			) {
				const now = new Date().toISOString();
				const checkoutId = `cs_mock_${Date.now()}`;
				const productId = parsedBody?.product_id || "prod_mock_123";

				res.writeHead(200);
				res.end(
					JSON.stringify({
						id: checkoutId,
						created_at: now,
						modified_at: now,
						payment_processor: "stripe",
						status: "open",
						client_secret: "mock_client_secret",
						url: `http://localhost:${port}/checkout/mock-session`,
						expires_at: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
						success_url: `http://localhost:3000/dashboard/settings?checkout=success`,
						embed_origin: null,
						amount: 2900,
						subtotal_amount: 2900,
						discount_amount: 0,
						net_amount: 2900,
						tax_amount: 0,
						total_amount: 2900,
						currency: "usd",
						is_payment_required: true,
						is_payment_setup_required: false,
						is_payment_form_required: true,
						is_discount_applicable: true,
						is_free_product_price: false,
						customer_id: "cus_mock_123",
						customer_name: "Test User",
						customer_email: "test@example.com",
						customer_ip_address: null,
						customer_billing_address: null,
						customer_tax_id: null,
						product_id: productId,
						product_price_id: "price_mock_123",
						discount_id: null,
						allow_discount_codes: true,
						is_discount_code_applicable: true,
						subscription_id: null,
						attached_custom_fields: [],
						custom_field_data: {},
						metadata: {},
						product: {
							id: productId,
							created_at: now,
							modified_at: now,
							name: "NearIRM Pro",
							description: null,
							recurring_interval: "month",
							recurring_interval_count: 1,
							is_recurring: true,
							is_archived: false,
							organization_id: "org_mock_000",
							metadata: {},
							trial_interval: null,
							trial_interval_count: null,
							prices: [
								{
									id: "price_mock_123",
									created_at: now,
									modified_at: now,
									is_archived: false,
									product_id: productId,
									type: "recurring",
									recurring_interval: "month",
									price_currency: "usd",
									price_amount: 2900,
									amount_type: "fixed",
									source: "catalog",
								},
							],
							benefits: [],
							medias: [],
							attached_custom_fields: [],
						},
						product_price: {
							id: "price_mock_123",
							created_at: now,
							modified_at: now,
							is_archived: false,
							product_id: productId,
							type: "recurring",
							recurring_interval: "month",
							price_currency: "usd",
							price_amount: 2900,
							amount_type: "fixed",
							source: "catalog",
						},
						discount: null,
					}),
				);
				return;
			}

			// POST /v1/customers/portal/sessions - Create portal session
			if (
				(url === "/v1/customers/portal/sessions" ||
					url === "/v1/customers/portal/sessions/") &&
				method === "POST"
			) {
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
			if (
				(url === "/v1/subscriptions" || url === "/v1/subscriptions/") &&
				method === "GET"
			) {
				const now = new Date().toISOString();
				const periodStart = new Date(
					Date.now() - 7 * 24 * 60 * 60 * 1000,
				).toISOString();
				const periodEnd = new Date(
					Date.now() + 23 * 24 * 60 * 60 * 1000,
				).toISOString();

				const mockPrice = {
					id: "price_mock_123",
					created_at: periodStart,
					modified_at: periodStart,
					is_archived: false,
					product_id: "prod_mock_monthly",
					type: "recurring",
					recurring_interval: "month",
					price_currency: "usd",
					price_amount: 2900,
					amount_type: "fixed",
					source: "catalog",
				};

				res.writeHead(200);
				res.end(
					JSON.stringify({
						items: [
							{
								id: "sub_mock_123",
								created_at: periodStart,
								modified_at: now,
								amount: 2900,
								currency: "usd",
								recurring_interval: "month",
								recurring_interval_count: 1,
								status: "active",
								current_period_start: periodStart,
								current_period_end: periodEnd,
								cancel_at_period_end: false,
								canceled_at: null,
								started_at: periodStart,
								ends_at: null,
								ended_at: null,
								trial_start: null,
								trial_end: null,
								customer_id: "cus_mock_123",
								product_id: "prod_mock_monthly",
								price_id: "price_mock_123",
								discount_id: null,
								checkout_id: null,
								customer_cancellation_reason: null,
								customer_cancellation_comment: null,
								metadata: {},
								custom_field_data: {},
								customer: {
									id: "cus_mock_123",
									created_at: periodStart,
									modified_at: periodStart,
									metadata: {},
									external_id: null,
									email: "test@example.com",
									email_verified: false,
									name: "Test User",
									billing_address: null,
									tax_id: null,
									organization_id: "org_mock_000",
									deleted_at: null,
									avatar_url: "https://avatar.vercel.sh/cus_mock_123",
								},
								product: {
									id: "prod_mock_monthly",
									created_at: periodStart,
									modified_at: periodStart,
									name: "NearIRM Pro Monthly",
									description: null,
									recurring_interval: "month",
									recurring_interval_count: 1,
									is_recurring: true,
									is_archived: false,
									organization_id: "org_mock_000",
									metadata: {},
									trial_interval: null,
									trial_interval_count: null,
									prices: [mockPrice],
									benefits: [],
									medias: [],
									attached_custom_fields: [],
								},
								discount: null,
								prices: [mockPrice],
								meters: [],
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
			logger.warn(`⚠️  Polar mock: unhandled ${method} ${rawUrl}`);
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
			logger.info(`✅ Polar mock server listening on ${mock.url}`);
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
				logger.info("✅ Polar mock server stopped");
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
