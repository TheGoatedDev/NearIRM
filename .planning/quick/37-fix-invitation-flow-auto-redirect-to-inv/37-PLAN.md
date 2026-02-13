---
phase: quick-37
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/(dashboard)/layout.tsx
  - src/app/(public)/login/_components/login-form.tsx
  - src/app/(public)/signup/page.tsx
  - src/app/(public)/signup/_components/signup-form.tsx
  - src/app/(public)/auth/verify-email/page.tsx
  - src/middleware.ts
autonomous: true

must_haves:
  truths:
    - "Unauthenticated user clicking invitation link is redirected to login with the invitation URL preserved"
    - "User who needs to register can navigate to signup with the redirect param carried through"
    - "After registration and email verification, user lands on the accept-invitation page automatically"
    - "Existing login redirect behavior (non-invitation flows) continues to work"
  artifacts:
    - path: "src/app/(dashboard)/layout.tsx"
      provides: "Redirect to login with current path as redirect param"
    - path: "src/app/(public)/signup/_components/signup-form.tsx"
      provides: "Signup form that preserves redirect param through to verify-email"
    - path: "src/app/(public)/auth/verify-email/page.tsx"
      provides: "Verify email page that uses redirect param as callbackURL"
  key_links:
    - from: "src/app/(dashboard)/layout.tsx"
      to: "/login?redirect=..."
      via: "redirect() with encoded current path"
      pattern: "redirect.*login.*redirect"
    - from: "src/app/(public)/signup/_components/signup-form.tsx"
      to: "/auth/verify-email?email=...&redirect=..."
      via: "router.push with redirect param forwarded"
      pattern: "verify-email.*redirect"
    - from: "src/app/(public)/auth/verify-email/page.tsx"
      to: "authClient.sendVerificationEmail callbackURL"
      via: "redirect search param used as callbackURL"
      pattern: "callbackURL.*redirect"
---

<objective>
Fix the invitation flow so that unauthenticated users who click an invitation link are automatically redirected back to the accept-invitation page after registration and email verification, instead of requiring them to re-click the invitation email link.

Purpose: Currently the redirect URL is lost at multiple points in the auth flow (dashboard layout -> login -> signup -> verify email), creating a sloppy UX where users must re-click the invitation link after registering.

Output: Seamless invitation acceptance flow: click invite link -> register -> verify email -> land on accept-invitation page.
</objective>

<execution_context>
@.planning/STATE.md
</execution_context>

<context>
@src/app/(dashboard)/layout.tsx
@src/app/(public)/login/page.tsx
@src/app/(public)/login/_components/login-form.tsx
@src/app/(public)/signup/page.tsx
@src/app/(public)/signup/_components/signup-form.tsx
@src/app/(public)/auth/verify-email/page.tsx
@src/middleware.ts
@src/server/better-auth/config.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Preserve redirect URL through dashboard layout and middleware</name>
  <files>
    src/app/(dashboard)/layout.tsx
    src/middleware.ts
  </files>
  <action>
    **Dashboard layout (`src/app/(dashboard)/layout.tsx`):**
    - When no session is found and redirecting to `/login`, include the current request path as a `redirect` query parameter.
    - Import `headers` (already imported) and use it to get the current URL path. Since this is a server component in the App Router, use `headers()` to read the `x-forwarded-url` or `x-url` header, OR better: accept the request URL from Next.js. Actually, in Next.js App Router layouts, the simplest approach is to NOT change the layout (since it doesn't know its child's path easily).
    - BETTER APPROACH: Handle this in middleware instead. The dashboard layout redirect to `/login` is a fallback, but the middleware runs first and has access to `request.nextUrl.pathname`.

    **Middleware (`src/middleware.ts`):**
    - Add logic: for any path under `/dashboard` (protected routes), if no session cookie exists, redirect to `/login?redirect={encodeURIComponent(pathname + search)}`.
    - This catches the invitation flow: `/dashboard/accept-invitation?id=xxx` -> `/login?redirect=%2Fdashboard%2Faccept-invitation%3Fid%3Dxxx`.
    - Keep the existing login/signup redirect-to-dashboard logic.
    - The middleware check is cookie-presence based (quick check), matching existing pattern. The layout still does proper session validation as a fallback.

    **Dashboard layout update:**
    - Also update the no-session redirect in layout.tsx to preserve the URL. Since the layout is a server component, it can read headers to get the current path. Use `headers()` to get `x-nextjs-data` or simply `next-url` header. Actually, the cleanest approach for the layout: since we cannot easily get the full URL in a layout server component, and the middleware will handle the redirect for unauthenticated users BEFORE the layout runs, the layout redirect is only a safety fallback. Leave it redirecting to `/login` without params (the middleware should catch it first), but for robustness, we can pass the pathname.

    ACTUALLY - simplest correct approach: In the middleware, add a check for `/dashboard` paths (not just `/login` and `/signup`). If no session cookie and path starts with `/dashboard`, redirect to `/login?redirect={path+search}`. This is the right layer since middleware has full URL access.
  </action>
  <verify>
    `pnpm typecheck` passes. Manually verify: visiting `/dashboard/accept-invitation?id=test` without a session redirects to `/login?redirect=%2Fdashboard%2Faccept-invitation%3Fid%3Dtest`.
  </verify>
  <done>
    Unauthenticated requests to any `/dashboard/*` path redirect to `/login` with the original path preserved as a `redirect` query parameter.
  </done>
</task>

<task type="auto">
  <name>Task 2: Thread redirect param through signup flow and email verification</name>
  <files>
    src/app/(public)/login/_components/login-form.tsx
    src/app/(public)/signup/page.tsx
    src/app/(public)/signup/_components/signup-form.tsx
    src/app/(public)/auth/verify-email/page.tsx
  </files>
  <action>
    **Login form (`src/app/(public)/login/_components/login-form.tsx`):**
    - The "Don't have an account? Sign up" link currently goes to `/signup`. Update it to pass through the `redirect` search param: if `searchParams.get("redirect")` exists, link to `/signup?redirect={redirect}` instead of just `/signup`.

    **Signup page (`src/app/(public)/signup/page.tsx`):**
    - Accept `searchParams` prop (like login page does) with `{ redirect?: string }`.
    - If already authenticated AND redirect param exists, redirect to the redirect URL (with internal URL validation) instead of always going to `/dashboard`.
    - Pass the redirect param down or make it available to the SignupForm.

    **Signup form (`src/app/(public)/signup/_components/signup-form.tsx`):**
    - Add `useSearchParams()` hook to read the `redirect` query parameter.
    - After successful signup, redirect to `/auth/verify-email?email={email}&redirect={redirect}` (append redirect param if present).
    - Update the "Already have an account? Sign in" link to preserve the redirect param: `/login?redirect={redirect}`.

    **Verify email page (`src/app/(public)/auth/verify-email/page.tsx`):**
    - Read `redirect` from `searchParams` in addition to `email`.
    - Use the `redirect` value as `callbackURL` in `authClient.sendVerificationEmail()` instead of hardcoded `/dashboard`. If no redirect param, default to `/dashboard`.
    - Validate the redirect URL is internal (starts with `/`, not `//`) before using as callbackURL.
    - Update the "Already verified? Sign in" link to include the redirect param if present.
  </action>
  <verify>
    `pnpm typecheck` passes. Full flow test:
    1. Navigate to `/login?redirect=/dashboard/accept-invitation?id=test`
    2. Click "Sign up" link -> should go to `/signup?redirect=...`
    3. Submit signup form -> should go to `/auth/verify-email?email=...&redirect=...`
    4. The verify email callbackURL should be set to the invitation path, not `/dashboard`
  </verify>
  <done>
    The `redirect` query parameter is preserved through login->signup->verify-email flow. After email verification, Better Auth redirects the user to the original invitation acceptance URL instead of `/dashboard`.
  </done>
</task>

</tasks>

<verification>
- `pnpm typecheck` passes with no errors
- `pnpm check` (Biome lint) passes
- Existing login flow without redirect param still works (defaults to `/dashboard`)
- Invitation flow: unauthenticated user clicking invite link -> middleware redirects to login with redirect -> user signs up -> verifies email -> lands on accept-invitation page
</verification>

<success_criteria>
- Unauthenticated invitation link clicks preserve the invitation URL through the entire registration flow
- After email verification, user automatically lands on `/dashboard/accept-invitation?id=xxx`
- No regression: regular login/signup without redirect param still goes to `/dashboard`
- All redirect URLs are validated as internal (no open redirect vulnerability)
</success_criteria>

<output>
After completion, create `.planning/quick/37-fix-invitation-flow-auto-redirect-to-inv/37-SUMMARY.md`
</output>
