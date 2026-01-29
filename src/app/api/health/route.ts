import { NextResponse } from "next/server";
import { checkRedisHealth } from "@/server/queue/connection";

/**
 * Health check endpoint for external monitoring.
 * Returns 200 if Redis is healthy, 503 if unhealthy.
 *
 * This is a public endpoint (no auth required) for monitoring systems.
 */
export async function GET() {
	const isHealthy = await checkRedisHealth();

	if (isHealthy) {
		return NextResponse.json({ status: "healthy" });
	}

	return NextResponse.json({ status: "unhealthy" }, { status: 503 });
}
