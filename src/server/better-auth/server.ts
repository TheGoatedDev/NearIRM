import { headers } from "next/headers";
import { cache } from "react";
import { logger } from "@/lib/logger";
import { auth } from ".";

export const getSession = cache(async () => {
	const reqHeaders = await headers();
	const cookies = reqHeaders.get("cookie");

	logger.info("[getSession] Cookie header present:", !!cookies);
	logger.info(
		"[getSession] Has session token:",
		cookies?.includes("better-auth.session_token"),
	);

	const session = await auth.api.getSession({ headers: reqHeaders });

	logger.info("[getSession] Session result:", session ? "found" : "null");
	if (session) {
		logger.info("[getSession] User ID:", session.user?.id);
	}

	return session;
});
