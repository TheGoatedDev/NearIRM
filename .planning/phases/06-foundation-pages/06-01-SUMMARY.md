---
phase: 06-foundation-pages
plan: 01
subsystem: frontend-navigation
tags: [nextjs, routing, layout, sidebar, navigation, ui]
dependencies:
  requires: []
  provides:
    - authenticated-layout
    - breadcrumb-component
    - real-route-navigation
  affects:
    - 06-02
    - 06-03
    - 06-04
tech-stack:
  added:
    - "@tanstack/react-table": "Table library for Teams page (Plan 02)"
  patterns:
    - "Route groups for layout organization"
    - "Server/client component split for auth handling"
    - "Path-based active state detection"
key-files:
  created:
    - src/components/ui/breadcrumb.tsx
    - src/app/(authenticated)/layout.tsx
    - src/app/(authenticated)/page.tsx
    - src/app/(authenticated)/_components/authenticated-layout-client.tsx
  modified:
    - src/components/app-sidebar.tsx
decisions:
  - decision: "Use Next.js route groups for authenticated layout"
    rationale: "Enables shared layout without affecting URL structure, cleaner organization"
    alternatives: ["Middleware-based layout injection", "Layout per page"]
    impact: "All authenticated pages automatically wrapped in sidebar layout"
  - decision: "Server layout for auth, client layout for UI interactivity"
    rationale: "Separates concerns - server handles auth redirects, client handles sidebar state"
    alternatives: ["Single client component with useEffect auth check"]
    impact: "Better security (auth on server) and performance (streaming layout)"
  - decision: "Exact match for '/', startsWith for other routes"
    rationale: "Dashboard should only be active on exact '/', other pages active for subroutes"
    alternatives: ["Regex pattern matching", "Full pathname equality"]
    impact: "Correct active state for nested routes like /teams/[id]"
metrics:
  duration: 43min
  completed: 2026-01-31
---

# Phase 6 Plan 01: Foundation Pages - Navigation Infrastructure

**One-liner:** Route group layout with breadcrumbs, authenticated shell, and real sidebar navigation (Teams, Alerts, Schedules, Policies, Settings)

## What Was Built

Created the foundational navigation infrastructure for Phase 6-9:

1. **Breadcrumb Component** - Installed shadcn breadcrumb UI component for hierarchical navigation
2. **Authenticated Route Group** - Created `(authenticated)` route group with server auth and client layout
3. **Updated Sidebar Navigation** - Replaced anchor links with real Next.js routes

### Architecture

**Route Structure:**
```
app/
├── layout.tsx                          # Root layout (global providers)
├── (authenticated)/
│   ├── layout.tsx                      # Server component: auth check + redirect
│   ├── _components/
│   │   └── authenticated-layout-client.tsx  # Client component: sidebar + header
│   └── page.tsx                        # Dashboard page (moved from root)
└── auth/                               # Public auth pages (outside route group)
```

**Data Flow:**
1. User requests `/` → Next.js loads `(authenticated)/layout.tsx`
2. Server checks auth via `getSession()` → redirects to `/auth` if not authenticated
3. Passes user data and signOut action to client layout
4. Client layout renders `<SidebarProvider>` → `<AppSidebar>` → children
5. Dashboard page fetches org data and renders sections

### Navigation Items

Updated sidebar from 4 anchor links to 6 real routes:

| Item | Route | Status | Implements |
|------|-------|--------|-----------|
| Dashboard | `/` | ✅ Live | Current dashboard |
| Teams | `/teams` | 🔜 Plan 02 | Team management UI |
| Alerts | `/alerts` | 🔜 Plan 03 | Alert list/detail |
| Schedules | `/schedules` | 🔜 Phase 7 | On-call schedules |
| Policies | `/policies` | 🔜 Phase 8 | Notification policies |
| Settings | `/settings` | 🔜 Phase 9 | Org/user settings |

### Key Components

**`(authenticated)/layout.tsx`** - Server Component
- Checks authentication via `await getSession()`
- Redirects unauthenticated users to `/auth`
- Creates server action for sign out
- Passes user data to client layout

**`authenticated-layout-client.tsx`** - Client Component
- Wraps children in `<SidebarProvider>` for sidebar state
- Renders header with hamburger menu, org name
- Provides slot for breadcrumbs (used in future plans)
- Renders main content area

**`app-sidebar.tsx`** - Updated
- Added navigation items: Teams, Schedules, Policies
- Changed hrefs from `/#alerts` to `/alerts` (real routes)
- Added icons: `Users`, `Calendar`, `Shield`
- Improved `isActive` logic: exact match for `/`, `startsWith` for others

**`breadcrumb.tsx`** - New Component
- Exports: `Breadcrumb`, `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbPage`, `BreadcrumbSeparator`, `BreadcrumbEllipsis`
- Ready for use in page headers (Plan 02+)

## Implementation Details

### Route Group Pattern

Next.js route groups `(name)` don't affect URLs:
- `app/(authenticated)/page.tsx` serves `/` (not `/(authenticated)/`)
- Layout applies to all routes in group
- Allows separation of authenticated vs public routes

### Active State Logic

```typescript
isActive={
  item.href === "/"
    ? pathname === "/"           // Exact match for dashboard
    : pathname.startsWith(item.href)  // Prefix match for others
}
```

**Why this pattern:**
- Dashboard (`/`) should only be active when pathname is exactly `/`
- Other pages (e.g., `/teams`) should be active on `/teams/[id]` subroutes
- Prevents Dashboard from being active on all pages (since all paths start with `/`)

### TanStack Table Addition

Installed `@tanstack/react-table` in this plan because:
- Plan 02 (Teams page) requires table for team list
- Better to batch dependency installs
- Avoids separate package.json commits

## Testing

**Build:** ✅ Passes
**Typecheck:** ✅ Passes
**Manual Verification:**
- Dashboard loads at `/`
- Sidebar shows all 6 navigation items
- Clicking Teams navigates to `/teams` (404 expected until Plan 02)
- Active state highlights current page
- Mobile hamburger menu works

## Deviations from Plan

None - plan executed exactly as written.

## Next Phase Readiness

**Blockers:** None

**Risks:**
- None identified

**Enables:**
- Plan 02: Teams page can use breadcrumbs and authenticated layout
- Plan 03: Alerts page navigation ready
- Phases 7-9: Schedules, Policies, Settings routes established

**Recommendations:**
- Implement Teams page (Plan 02) next - validates table patterns
- Consider adding loading states in layout for slow auth checks
- May want to add error boundaries in future for route errors

## Performance

**Build time:** 4.3s (optimized production build)
**Execution time:** 43 minutes
**Commits:** 3 (one per task)

## Decisions Made

1. **Route groups over middleware-based layout** - Cleaner, more maintainable, follows Next.js conventions
2. **Server/client split** - Auth on server (security), UI state on client (interactivity)
3. **Real routes vs anchor links** - Proper navigation, browser history, shareable URLs
4. **Removed root page.tsx** - Route group page takes precedence, avoiding conflicts

## Links

**Related:**
- Plan 02: Teams page implementation
- Plan 03: Alerts page implementation
- Phase 6 Research: Navigation patterns documented

**Commits:**
- 57b16fc: Add breadcrumb component and TanStack Table
- b801b18: Create authenticated route group layout
- d4bf365: Update sidebar with real routes
