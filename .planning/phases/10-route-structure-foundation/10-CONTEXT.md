# Phase 10: Route Structure Foundation - Context

**Gathered:** 2026-01-31
**Status:** Ready for planning

<domain>
## Phase Boundary

Restructure Next.js routes so marketing pages live at root (`/`) and authenticated dashboard moves to `/dashboard`. Parallel route groups enable distinct layouts for public vs authenticated areas.

</domain>

<decisions>
## Implementation Decisions

### Route organization
- Route groups named `(public)` and `(dashboard)`
- Dashboard routes get `/dashboard` prefix: `/teams` → `/dashboard/teams`, `/alerts` → `/dashboard/alerts`
- Auth pages (login, signup) live in `(public)` group, use marketing layout
- Docs and blog get their own route groups `(docs)` and `(blog)` for distinct layouts in later phases

### Redirect behavior
- Logged-in users visiting root (`/`) see marketing page (no auto-redirect to dashboard)
- Marketing header shows dynamic nav: "Dashboard" button for logged-in users, "Login/Sign up" for logged-out
- Unauthenticated users accessing `/dashboard/*` redirect to `/login` with return URL preserved
- Auth check happens server-side only (no client-side loading skeleton)

### Auth flow destinations
- After login: honor return URL if present, otherwise `/dashboard`
- After logout: redirect to `/login`
- Already-authenticated users visiting `/login` or `/signup` redirect to `/dashboard`

### URL migration
- No redirect infrastructure needed — just update internal hrefs to use `/dashboard` prefix
- No legacy URL support required (internal users only, no external dependencies)

### Claude's Discretion
- Post-signup destination (check existing signup flow patterns)
- Exact file organization within route groups
- Middleware implementation details for auth guards

</decisions>

<specifics>
## Specific Ideas

No specific requirements — straightforward route restructuring following Next.js conventions.

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope.

</deferred>

---

*Phase: 10-route-structure-foundation*
*Context gathered: 2026-01-31*
