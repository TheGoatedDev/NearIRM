import { type NextRequest, NextResponse } from "next/server";

/**
 * Middleware for Next.js
 *
 * Auth is handled at the layout level using getSession() which properly validates
 * sessions through better-auth. We don't duplicate that logic here.
 *
 * This middleware only handles:
 * - Redirect unauthenticated users from protected routes to login with redirect param
 */
export function middleware(request: NextRequest) {
	const { pathname, search } = request.nextUrl;
	// In production, better-auth prefixes cookies with __Secure- (useSecureCookies: true)
	const sessionCookie =
		request.cookies.get("__Secure-better-auth.session_token") ||
		request.cookies.get("better-auth.session_token");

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

	// Login/signup session checks are handled by the pages themselves via getSession().
	// We intentionally do NOT redirect here based on cookie presence because the cookie
	// may be stale/expired, causing an infinite redirect loop:
	//   middleware: cookie exists → redirect /login → /dashboard
	//   layout: getSession() null → redirect /dashboard → /login
	//   (repeat)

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
