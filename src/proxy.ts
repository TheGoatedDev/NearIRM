import { NextResponse, type NextRequest } from "next/server";

export function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;
	const sessionCookie = request.cookies.get("better-auth.session_token");

	// Public routes - allow all
	const publicPaths = ["/", "/login", "/signup"];
	const publicPathPatterns = ["/auth/"];

	const isPublicPath =
		publicPaths.includes(pathname) ||
		publicPathPatterns.some((pattern) => pathname.startsWith(pattern));

	if (isPublicPath) {
		// Redirect authenticated users away from login/signup
		if (sessionCookie && (pathname === "/login" || pathname === "/signup")) {
			return NextResponse.redirect(new URL("/dashboard", request.url));
		}
		return NextResponse.next();
	}

	// Protected routes - require authentication
	const protectedPathPatterns = ["/dashboard", "/settings"];
	const isProtectedPath = protectedPathPatterns.some((pattern) =>
		pathname.startsWith(pattern),
	);

	if (isProtectedPath && !sessionCookie) {
		// Preserve return URL
		const loginUrl = new URL("/login", request.url);
		loginUrl.searchParams.set("redirect", pathname + request.nextUrl.search);
		return NextResponse.redirect(loginUrl);
	}

	return NextResponse.next();
}

export const config = {
	// Match all routes except static files, Next.js internals, and service worker
	matcher: "/((?!api|_next/static|_next/image|favicon.ico|serwist).*)",
};
