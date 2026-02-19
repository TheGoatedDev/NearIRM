import { logger } from "../../src/lib/logger";
/**
 * WAHA API mock server for E2E tests.
 *
 * Provides HTTP endpoints for WhatsApp operations:
 * - POST /api/sendText (send WhatsApp message)
 * - GET /api/sessions/default (session status)
 * - GET /health (health check)
 *
 * All requests are logged for test verification.
 */

import type { Server } from "node:http";
import { createServer } from "node:http";

export interface WahaMockServer {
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
 * Create a WAHA API mock server instance.
 */
export function createWahaMockServer(port = 3002): WahaMockServer {
	const requests: WahaMockServer["requests"] = [];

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

			// Route handling
			const url = req.url || "";
			const method = req.method || "GET";

			// Health check
			if (url === "/health" && method === "GET") {
				res.writeHead(200);
				res.end(JSON.stringify({ status: "ok" }));
				return;
			}

			// POST /api/sendText - Send WhatsApp message
			if (url === "/api/sendText" && method === "POST") {
				const timestamp = Date.now();
				res.writeHead(200);
				res.end(
					JSON.stringify({
						id: `msg_${timestamp}`,
						timestamp,
						body: parsedBody?.text || "",
					}),
				);
				return;
			}

			// GET /api/sessions/default - Get session status
			if (url === "/api/sessions/default" && method === "GET") {
				res.writeHead(200);
				res.end(
					JSON.stringify({
						name: "default",
						status: "WORKING",
					}),
				);
				return;
			}

			// Default: 404
			res.writeHead(404);
			res.end(
				JSON.stringify({
					error: "Not found",
					path: url,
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
 * Start the WAHA mock server.
 */
export function startWahaMock(mock: WahaMockServer): Promise<void> {
	return new Promise((resolve, reject) => {
		mock.server.once("error", reject);
		mock.server.listen(mock.port, () => {
			logger.info(`✅ WAHA mock server listening on ${mock.url}`);
			resolve();
		});
	});
}

/**
 * Stop the WAHA mock server.
 */
export function stopWahaMock(mock: WahaMockServer): Promise<void> {
	return new Promise((resolve, reject) => {
		mock.server.close((err) => {
			if (err) {
				reject(err);
			} else {
				logger.info("✅ WAHA mock server stopped");
				resolve();
			}
		});
	});
}

/**
 * Clear recorded requests.
 */
export function clearWahaRequests(mock: WahaMockServer): void {
	mock.requests.length = 0;
}
