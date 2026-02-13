import { type NextRequest, NextResponse } from "next/server";

/**
 * Middleware for Next.js
 *
 * Auth is handled at the layout level using getSession() which properly validates
 * sessions through better-auth. We don't duplicate that logic here.
 *
 * This middleware only handles:
 * - Redirect authenticated users away from login/signup (quick check via cookie presence)
 * - Redirect unauthenticated users from protected routes to login with redirect param
 */
export function middleware(request: NextRequest) {
	const { pathname, search } = request.nextUrl;
	const sessionCookie = request.cookies.get("better-auth.session_token");

	// Skip API routes, static files, and auth endpoints
	if (
		pathname.startsWith("/api") ||
		pathname.startsWith("/_next") ||
		pathname.startsWith("/auth") ||
		pathname.includes(".")
	) {
		return NextResponse.next();
	}

	// For dashboard routes, redirect to login with redirect param if no session
	if (pathname.startsWith("/dashboard")) {
		if (!sessionCookie?.value) {
			const redirectUrl = pathname + search;
			const loginUrl = new URL("/login", request.url);
			loginUrl.searchParams.set("redirect", redirectUrl);
			return NextResponse.redirect(loginUrl);
		}
	}

	// For login/signup pages, redirect to dashboard if session cookie exists
	// This is a quick optimization - the actual session validation happens in the page
	if (pathname === "/login" || pathname === "/signup") {
		if (sessionCookie?.value) {
			// User appears to be logged in - redirect to dashboard
			// The dashboard layout will validate the session properly
			return NextResponse.redirect(new URL("/dashboard", request.url));
		}
	}

	// For all other routes, let the request through
	// Protected routes are guarded by layout-level session checks
	return NextResponse.next();
}

export const config = {
	matcher: [
		/*
		 * Match all request paths except:
		 * - _next/static (static files)
		 * - _next/image (image optimization files)
		 * - favicon.ico (favicon file)
		 * - serwist (service worker)
		 * - public files with extensions
		 */
		"/((?!_next/static|_next/image|favicon.ico|serwist|.*\\..*).*)",
	],
};
