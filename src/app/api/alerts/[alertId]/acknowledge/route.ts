/**
 * Token-based Alert Acknowledgment
 *
 * GET /api/alerts/[alertId]/acknowledge?token=xxx
 *
 * Used for deep links in notification messages.
 * Token provides authorization - no session required.
 * Returns redirect to alert detail page after acknowledgment.
 *
 * NOTE: scheduleAutoResolution is handled internally by acknowledgeAlertByToken
 * (per architectural decision to keep business logic in business layer, not API layer)
 */

import { type NextRequest, NextResponse } from "next/server";
import { acknowledgeAlertByToken } from "@/server/alerts/acknowledge";

interface RouteContext {
	params: Promise<{ alertId: string }>;
}

export async function GET(
	request: NextRequest,
	context: RouteContext,
): Promise<NextResponse> {
	const { alertId } = await context.params;
	const token = request.nextUrl.searchParams.get("token");

	if (!token) {
		return NextResponse.json({ error: "Token is required" }, { status: 400 });
	}

	// Acknowledge via token
	// Note: acknowledgeAlertByToken internally handles scheduleAutoResolution
	const result = await acknowledgeAlertByToken(alertId, token);

	if (!result.success) {
		// Token invalid or expired - redirect to login with message
		const loginUrl = new URL("/login", request.url);
		loginUrl.searchParams.set(
			"error",
			result.error ?? "Invalid or expired token",
		);
		loginUrl.searchParams.set("redirect", `/alerts/${alertId}`);
		return NextResponse.redirect(loginUrl);
	}

	// Redirect to alert detail page with success message
	const alertUrl = new URL(`/alerts/${alertId}`, request.url);
	alertUrl.searchParams.set("acknowledged", "true");
	return NextResponse.redirect(alertUrl);
}
