# Phase 10: Route Structure Foundation - Research

**Researched:** 2026-01-31
**Domain:** Next.js 16 App Router route groups, authentication middleware, URL restructuring
**Confidence:** HIGH

## Summary

This phase restructures the Next.js App Router to separate marketing pages (at `/`) from authenticated dashboard pages (at `/dashboard`). The core technical approach uses **route groups** to organize routes without affecting URLs, enabling distinct layouts for public vs authenticated areas.

Next.js 16 (currently in use) introduces a breaking change: `middleware.ts` is deprecated and replaced with `proxy.ts`. The functionality remains identical, but the new naming clarifies its role at the network boundary. The proxy runs on Node.js runtime only (edge runtime not supported).

Route groups are created with parentheses syntax like `(public)` and `(dashboard)`, which do not appear in URLs. This allows `/app/(public)/page.tsx` to render at `/` and `/app/(dashboard)/teams/page.tsx` to render at `/dashboard/teams`. Each route group can have its own root layout, enabling the marketing layout with header/footer to coexist with the dashboard's sidebar layout.

**Primary recommendation:** Use route groups `(public)` and `(dashboard)` with proxy-based authentication guards. Preserve return URLs via query parameters during authentication redirects. Leverage Next.js 16's proxy.ts (not middleware.ts) for server-side auth checks before rendering.

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js App Router | 16.1.3 | File-based routing with route groups | Built-in, no alternatives for Next.js |
| Better Auth | 1.4.13 | Session management & auth checks | Already integrated in project |
| next/navigation | 16.1.3 | Server-side redirects (`redirect()`) | Native Next.js API |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| next/headers | 16.1.3 | Access request headers for session checks | Server Components and Server Actions |
| NextResponse | 16.1.3 | Proxy redirect/rewrite utilities | Authentication guards in proxy.ts |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Route groups | Nested folders | Route groups keep URLs clean; nested folders add path segments |
| proxy.ts auth | Layout-level checks only | Proxy catches unauthorized requests earlier (before page render) |
| Server-side redirects | Client-side router.push() | Server redirects are SEO-friendly and prevent flash of wrong content |

**Installation:**
No new packages required — all functionality is built into Next.js 16 and Better Auth.

## Architecture Patterns

### Recommended Project Structure
```
src/app/
├── (public)/               # Marketing & auth pages at root
│   ├── layout.tsx         # Marketing layout (header, footer)
│   ├── page.tsx           # Marketing home at /
│   ├── login/
│   │   └── page.tsx       # Login at /login
│   ├── signup/
│   │   └── page.tsx       # Signup at /signup
│   └── auth/              # Other auth flows (verify, reset)
│       ├── verify-email/
│       └── reset-password/
│
├── (dashboard)/           # Authenticated dashboard
│   ├── layout.tsx         # Dashboard layout (sidebar)
│   ├── dashboard/         # All dashboard pages under /dashboard
│   │   ├── page.tsx       # Dashboard home at /dashboard
│   │   ├── teams/
│   │   ├── alerts/
│   │   ├── policies/
│   │   └── schedules/
│   └── settings/          # Settings at /settings (no dashboard prefix)
│
├── layout.tsx             # Root layout (required, shared by all)
└── proxy.ts               # Authentication middleware (Next.js 16)
```

### Pattern 1: Route Groups for Multiple Layouts
**What:** Route groups organize code and enable multiple root layouts without affecting URLs.
**When to use:** When different sections need completely different UI shells (marketing vs dashboard).
**Example:**
```typescript
// Source: https://nextjs.org/docs/app/building-your-application/routing/route-groups

// app/(public)/layout.tsx - Marketing layout
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <MarketingHeader />
      {children}
      <MarketingFooter />
    </div>
  );
}

// app/(dashboard)/layout.tsx - Dashboard layout
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex">
      <Sidebar />
      <main>{children}</main>
    </div>
  );
}
```

### Pattern 2: Proxy-Based Authentication Guards
**What:** Server-side authentication checks in proxy.ts that redirect unauthenticated users before page render.
**When to use:** Protect all dashboard routes with a single check, preserving return URLs.
**Example:**
```typescript
// Source: https://dev.to/dalenguyen/fixing-nextjs-authentication-redirects-preserving-deep-links-after-login-pkk
// src/proxy.ts (Next.js 16)
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('better-auth.session_token');

  // Allow public routes
  if (pathname === '/' || pathname.startsWith('/login') || pathname.startsWith('/signup') || pathname.startsWith('/auth')) {
    // Already authenticated users accessing login/signup → redirect to dashboard
    if (sessionCookie && (pathname === '/login' || pathname === '/signup')) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Protect dashboard routes
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/settings')) {
    if (!sessionCookie) {
      // Preserve return URL for post-login redirect
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('redirect', pathname + request.nextUrl.search);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  // Exclude static files, API routes, and Next.js internals
  matcher: '/((?!api|_next/static|_next/image|favicon.ico).*)',
};
```

### Pattern 3: Layout-Level Session Validation
**What:** Server-side session checks in dashboard layout to verify authentication and provide user context.
**When to use:** Every authenticated layout needs full session data for rendering user info.
**Example:**
```typescript
// Source: Better Auth + Next.js App Router patterns
// app/(dashboard)/layout.tsx
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/server/better-auth';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login');
  }

  return (
    <DashboardLayoutClient user={session.user}>
      {children}
    </DashboardLayoutClient>
  );
}
```

### Pattern 4: Post-Authentication Redirect with Return URL
**What:** Capture intended destination during redirect, return user there after successful login.
**When to use:** When users bookmark or share deep links to protected pages.
**Example:**
```typescript
// Source: https://dev.to/dalenguyen/fixing-nextjs-authentication-redirects-preserving-deep-links-after-login-pkk
// app/login/page.tsx
import { redirect } from 'next/navigation';
import { getSession } from '@/server/better-auth/server';

export default async function LoginPage({ searchParams }: { searchParams: { redirect?: string } }) {
  const session = await getSession();

  if (session) {
    // Already authenticated - honor return URL or go to dashboard
    const returnUrl = searchParams.redirect || '/dashboard';
    redirect(returnUrl);
  }

  return <LoginForm />;
}

// Client component handles post-login redirect
'use client';
import { useRouter, useSearchParams } from 'next/navigation';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleLogin = async () => {
    // ... perform login
    const redirectUrl = searchParams.get('redirect') || '/dashboard';
    router.push(redirectUrl);
  };
}
```

### Anti-Patterns to Avoid
- **Conflicting URLs:** Don't create `(public)/about/page.tsx` and `(dashboard)/about/page.tsx` — both resolve to `/about` and cause errors.
- **Client-side auth checks only:** Always validate sessions server-side in layouts or proxy. Client checks can be bypassed.
- **Infinite redirect loops:** Exclude login/signup pages from proxy auth checks, or you'll redirect `/login` to `/login`.
- **Not preserving return URLs:** Users expect to land on their intended destination after login, not a generic homepage.
- **Full page reload expectations:** Navigating between routes with different root layouts triggers a full page reload, not SPA-style navigation.

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Return URL preservation | Custom session storage for URLs | Query parameters (`?redirect=...`) | Built into URL, survives redirects, no state management needed |
| Auth middleware | Custom request interceptors | Next.js proxy.ts with Better Auth | Runs at network boundary, integrates with Better Auth session cookies |
| Route organization | Manual path prefixes in hrefs | Route groups with parentheses | Keeps URLs clean, enables multiple root layouts |
| Session validation | JWT parsing in every page | Better Auth `getSession()` | Handles database validation, cookie parsing, expiry checks |

**Key insight:** Next.js 16's proxy system and route groups solve routing/auth at the framework level. Custom solutions miss edge cases like URL normalization, static file exclusion, and layout nesting behavior.

## Common Pitfalls

### Pitfall 1: Using middleware.ts in Next.js 16
**What goes wrong:** Next.js 16 deprecates `middleware.ts` in favor of `proxy.ts`. Using the old name triggers deprecation warnings and will break in future versions.
**Why it happens:** Muscle memory from Next.js 13-15, outdated tutorials still reference middleware.
**How to avoid:** Always use `proxy.ts` and export a `proxy` function (not `middleware`). Run `npx @next/codemod@canary upgrade latest` to migrate automatically.
**Warning signs:** Build warnings about deprecated middleware.ts file.

### Pitfall 2: Infinite Redirect Loops in Proxy
**What goes wrong:** Proxy redirects `/login` to `/login` infinitely because the matcher includes all routes.
**Why it happens:** Auth check runs on every route including public pages, redirecting unauthenticated users to `/login`, which then triggers the auth check again.
**How to avoid:** Explicitly allow public routes (`/login`, `/signup`, `/auth/*`) in the proxy function before checking authentication. Use a negative lookahead regex matcher to exclude static files: `/((?!api|_next/static|_next/image|favicon.ico).*)`.
**Warning signs:** Browser shows "too many redirects" error, proxy function logs repeatedly.

### Pitfall 3: Route Group URL Conflicts
**What goes wrong:** Creating `(public)/pricing/page.tsx` and `(dashboard)/pricing/page.tsx` causes a build error.
**Why it happens:** Route groups don't affect URLs — both resolve to `/pricing`, creating a conflict.
**How to avoid:** Ensure unique URLs across all route groups. If you need dashboard-specific pricing, use `/dashboard/pricing/page.tsx` (outside the route group) or a different route name.
**Warning signs:** Build fails with "Conflicting routes" error.

### Pitfall 4: Not Validating Session in Dashboard Layout
**What goes wrong:** Proxy checks for session cookie existence, but layout doesn't validate it, allowing users with expired/invalid cookies to see dashboard UI.
**Why it happens:** Cookie-based checks in proxy are fast but don't verify session validity in the database.
**How to avoid:** Always call `auth.api.getSession({ headers: await headers() })` in dashboard layout to validate session server-side. Redirect if invalid.
**Warning signs:** Users see dashboard briefly before being redirected, expired sessions persist until logout.

### Pitfall 5: Full Page Reloads Between Layouts
**What goes wrong:** Users expect SPA-style navigation, but navigating from marketing (`/`) to dashboard (`/dashboard`) triggers a full page reload.
**Why it happens:** Next.js cannot maintain state across different root layouts — each requires its own `<html>` and `<body>` tags.
**How to avoid:** Set user expectations (this is documented Next.js behavior). If smooth transitions are critical, use a single root layout with conditional rendering instead of route groups.
**Warning signs:** Users complain about slow transitions, state resets when navigating between sections.

### Pitfall 6: Forgetting to Update Internal Links
**What goes wrong:** After moving dashboard routes from `/teams` to `/dashboard/teams`, old `<Link href="/teams">` references break.
**Why it happens:** Href updates aren't automated when restructuring routes.
**How to avoid:** Grep for all href references to moved routes before deployment. Use TypeScript path validation if possible (e.g., typed route helpers).
**Warning signs:** 404 errors on previously working links, broken navigation in sidebar.

## Code Examples

Verified patterns from official sources:

### Migrating Routes to New Structure
```bash
# Source: Project structure best practices
# Before: app/(authenticated)/teams/page.tsx → URL: /teams
# After: app/(dashboard)/dashboard/teams/page.tsx → URL: /dashboard/teams

# Migration steps:
1. Create new route groups: (public) and (dashboard)
2. Move marketing pages to (public)/ with marketing layout
3. Create (dashboard)/dashboard/ folder for all dashboard pages
4. Move authenticated pages to (dashboard)/dashboard/[feature]/
5. Update layouts: (public)/layout.tsx and (dashboard)/layout.tsx
6. Update all <Link> hrefs to new /dashboard prefix
7. Update auth redirect destinations (login → /dashboard)
```

### Proxy Configuration (Next.js 16)
```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/proxy
// src/proxy.ts
import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionCookie = request.cookies.get('better-auth.session_token');

  // Public routes - allow all
  const publicPaths = ['/', '/login', '/signup'];
  const publicPathPatterns = ['/auth/'];

  const isPublicPath = publicPaths.includes(pathname) ||
                       publicPathPatterns.some(pattern => pathname.startsWith(pattern));

  if (isPublicPath) {
    // Redirect authenticated users away from login/signup
    if (sessionCookie && (pathname === '/login' || pathname === '/signup')) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // Protected routes - require authentication
  const protectedPathPatterns = ['/dashboard', '/settings'];
  const isProtectedPath = protectedPathPatterns.some(pattern => pathname.startsWith(pattern));

  if (isProtectedPath && !sessionCookie) {
    // Preserve return URL
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Match all routes except static files and Next.js internals
  matcher: '/((?!api|_next/static|_next/image|favicon.ico).*)',
};
```

### Dashboard Layout with Session Validation
```typescript
// Source: Better Auth Next.js integration docs
// app/(dashboard)/layout.tsx
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { auth } from '@/server/better-auth';
import { DashboardLayoutClient } from './_components/dashboard-layout-client';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Full session validation (checks database, not just cookie)
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    redirect('/login');
  }

  // Server Action for logout
  const signOutAction = async () => {
    'use server';
    await auth.api.signOut({ headers: await headers() });
    redirect('/login');
  };

  return (
    <DashboardLayoutClient
      signOutAction={signOutAction}
      user={{
        name: session.user?.name,
        email: session.user?.email,
        image: session.user?.image,
      }}
    >
      {children}
    </DashboardLayoutClient>
  );
}
```

### Login Page with Return URL Handling
```typescript
// Source: https://dev.to/dalenguyen/fixing-nextjs-authentication-redirects-preserving-deep-links-after-login-pkk
// app/login/page.tsx
import { redirect } from 'next/navigation';
import { getSession } from '@/server/better-auth/server';
import { LoginForm } from './_components/login-form';

export default async function LoginPage({ searchParams }: { searchParams: { redirect?: string } }) {
  const session = await getSession();

  if (session) {
    // Already authenticated - honor return URL or default to dashboard
    const returnUrl = searchParams.redirect || '/dashboard';

    // Security: validate return URL is internal
    const isInternalUrl = returnUrl.startsWith('/') && !returnUrl.startsWith('//');
    redirect(isInternalUrl ? returnUrl : '/dashboard');
  }

  return <LoginForm />;
}

// app/login/_components/login-form.tsx
'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { authClient } from '@/server/better-auth/client';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleLogin = async (email: string, password: string) => {
    const result = await authClient.signIn.email({ email, password });

    if (result.error) {
      // Handle error
      return;
    }

    // Honor return URL or default to dashboard
    const redirectUrl = searchParams.get('redirect') || '/dashboard';

    // Security: validate return URL is internal
    const isInternalUrl = redirectUrl.startsWith('/') && !redirectUrl.startsWith('//');
    router.push(isInternalUrl ? redirectUrl : '/dashboard');
  };

  // ... rest of component
}
```

### Route Group Organization Pattern
```typescript
// Source: https://nextjs.org/docs/app/api-reference/file-conventions/route-groups
// File structure demonstrating route groups:

// app/(public)/layout.tsx - Applies to all public routes
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MarketingHeader />
      <main>{children}</main>
      <MarketingFooter />
    </>
  );
}

// app/(public)/page.tsx → URL: /
export default function HomePage() {
  return <MarketingHomePage />;
}

// app/(public)/login/page.tsx → URL: /login
export default function LoginPage() {
  return <LoginForm />;
}

// app/(dashboard)/layout.tsx - Applies to all dashboard routes
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect('/login');

  return (
    <div className="flex">
      <Sidebar />
      <main>{children}</main>
    </div>
  );
}

// app/(dashboard)/dashboard/page.tsx → URL: /dashboard
export default function DashboardPage() {
  return <DashboardHome />;
}

// app/(dashboard)/dashboard/teams/page.tsx → URL: /dashboard/teams
export default function TeamsPage() {
  return <TeamsContent />;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| middleware.ts | proxy.ts | Next.js 16 (Dec 2025) | Breaking change: must rename file and function, edge runtime not supported in proxy |
| Edge runtime middleware | Node.js runtime proxy | Next.js 16 | Proxy runs on Node.js only, enables full session validation without edge limitations |
| Client-side auth redirects | Server-side proxy + layout checks | Next.js 13+ App Router | Prevents flash of unauthenticated content, SEO-friendly redirects |
| Single app-wide layout | Multiple root layouts via route groups | Next.js 13 App Router | Distinct UI shells per section, but causes full page reloads between layouts |

**Deprecated/outdated:**
- **middleware.ts**: Use proxy.ts instead (Next.js 16+)
- **Edge runtime in proxy**: Not supported, use Node.js runtime (automatic in proxy.ts)
- **skipMiddlewareUrlNormalize config**: Renamed to `skipProxyUrlNormalize` in Next.js 16
- **Layout-only auth (no proxy)**: Slower, allows unauthenticated requests to reach page rendering before redirect

## Open Questions

Things that couldn't be fully resolved:

1. **Post-signup destination**
   - What we know: Current code redirects to `/auth/verify-email` after signup, requiring email verification before dashboard access
   - What's unclear: Whether to maintain this flow or redirect directly to `/dashboard` after signup (with email verification optional)
   - Recommendation: Maintain current flow (verify email first) for security. User decision from CONTEXT.md marked this as "Claude's discretion" — keep existing pattern.

2. **Auth pages route group placement**
   - What we know: User wants auth pages (login, signup) in `(public)` group using marketing layout
   - What's unclear: Current structure has `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password` — should these also go in `(public)` or stay under `/auth`?
   - Recommendation: Keep `/auth/*` flows in `(public)/auth/*` for consistency. All pre-authentication flows share marketing layout.

3. **Settings route prefix**
   - What we know: User specified `/teams` → `/dashboard/teams`, `/alerts` → `/dashboard/alerts`, etc.
   - What's unclear: Should `/settings` become `/dashboard/settings` or stay at `/settings`? User didn't specify in CONTEXT.md.
   - Recommendation: Keep `/settings` at root level (no `/dashboard` prefix) since it's a top-level authenticated section, but place it in `(dashboard)` route group for sidebar layout.

## Sources

### Primary (HIGH confidence)
- [Next.js Route Groups Documentation](https://nextjs.org/docs/app/building-your-application/routing/route-groups) - Official Next.js docs on route groups, layouts, and URL behavior
- [Next.js Proxy Documentation](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) - Official Next.js 16 proxy.ts file conventions
- [Next.js Middleware Documentation](https://nextjs.org/docs/app/building-your-application/routing/middleware) - Official docs on authentication patterns (note: applies to proxy in v16)
- [Next.js 16 Upgrade Guide](https://nextjs.org/docs/app/guides/upgrading/version-16) - Official migration path from middleware.ts to proxy.ts
- [Better Auth Next.js Integration](https://www.better-auth.com/docs/integrations/next) - Official Better Auth docs for Next.js proxy and session handling

### Secondary (MEDIUM confidence)
- [Fixing Next.js Authentication Redirects - DEV Community](https://dev.to/dalenguyen/fixing-nextjs-authentication-redirects-preserving-deep-links-after-login-pkk) - Return URL preservation pattern (August 2025)
- [Next.js 16: middleware → proxy Change](https://medium.com/@amitupadhyay878/next-js-16-update-middleware-js-5a020bdf9ca7) - Explanation of breaking change and reasoning
- [Mastering Next.js Routing: Route Groups and Parallel Routes - DEV Community](https://dev.to/devjordan/mastering-nextjs-routing-dynamic-routes-route-groups-and-parallel-routes-1m5h) - Practical route group patterns
- [15 Mistakes Developers Make With Next.js Routing](https://medium.com/@baheer224/15-mistakes-developers-make-with-next-js-routing-0bb173ef5e82) - Common pitfalls compilation

### Tertiary (LOW confidence)
- [Next.js Architecture in 2026](https://www.yogijs.tech/blog/nextjs-project-architecture-app-router) - Community patterns for marketing + dashboard apps
- [Next.js Route Groups - This Dot Labs](https://www.thisdot.co/blog/next-js-route-groups) - Tutorial on route group organization

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All recommendations are Next.js 16 built-in features and Better Auth official APIs
- Architecture: HIGH - Patterns verified against official Next.js documentation and Better Auth integration guide
- Pitfalls: HIGH - Documented in Next.js official docs (URL conflicts, full page reloads) and Better Auth docs (session validation)
- Next.js 16 breaking change: HIGH - Verified against official upgrade guide and release notes

**Research date:** 2026-01-31
**Valid until:** 2026-03-31 (60 days) - Next.js routing patterns are stable, but monitor for Next.js 16.x point releases
