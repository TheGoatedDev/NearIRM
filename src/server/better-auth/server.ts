import { headers } from "next/headers";
import { cache } from "react";
import { auth } from ".";

export const getSession = cache(async () => {
	const reqHeaders = await headers();
	const cookies = reqHeaders.get("cookie");

	console.log("[getSession] Cookie header present:", !!cookies);
	console.log(
		"[getSession] Has session token:",
		cookies?.includes("better-auth.session_token"),
	);

	const session = await auth.api.getSession({ headers: reqHeaders });

	console.log("[getSession] Session result:", session ? "found" : "null");
	if (session) {
		console.log("[getSession] User ID:", session.user?.id);
	}

	return session;
});
