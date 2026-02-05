---
phase: quick
plan: 015
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/(dashboard)/dashboard/settings/ (new directory - moved from settings/)
  - src/components/app-sidebar.tsx
  - src/components/billing/subscription-manager.tsx
  - src/app/(dashboard)/dashboard/settings/_components/settings-sidebar.tsx
  - src/app/(dashboard)/dashboard/settings/page.tsx
  - src/app/(dashboard)/dashboard/settings/organization/page.tsx
autonomous: true

must_haves:
  truths:
    - "Settings pages accessible at /dashboard/settings/*"
    - "All navigation links point to /dashboard/settings/*"
    - "No broken links to old /settings/* paths"
  artifacts:
    - path: "src/app/(dashboard)/dashboard/settings/page.tsx"
      provides: "Settings index page at new location"
    - path: "src/app/(dashboard)/dashboard/settings/layout.tsx"
      provides: "Settings layout at new location"
  key_links:
    - from: "src/components/app-sidebar.tsx"
      to: "/dashboard/settings"
      via: "navItems href"
---

<objective>
Move settings pages from `/settings/*` to `/dashboard/settings/*` for URL consistency with other dashboard routes, and update all links to redirect correctly.

Purpose: All dashboard routes should be under `/dashboard/*` for consistent URL structure
Output: Settings pages at new URL path, all links updated
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@src/app/(dashboard)/settings/ (current settings location)
@src/components/app-sidebar.tsx (main navigation)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Move settings directory to dashboard/settings</name>
  <files>
    src/app/(dashboard)/settings/ -> src/app/(dashboard)/dashboard/settings/
    src/app/(dashboard)/dashboard/settings/layout.tsx (update import path)
  </files>
  <action>
    Move the entire settings directory from `src/app/(dashboard)/settings/` to `src/app/(dashboard)/dashboard/settings/`.

    Use: `mv src/app/(dashboard)/settings src/app/(dashboard)/dashboard/settings`

    After moving, update the import in `src/app/(dashboard)/dashboard/settings/layout.tsx`:
    - Change: `import { usePageHeader } from "../_components/page-header-context";`
    - To: `import { usePageHeader } from "../../_components/page-header-context";`
    (The path goes up one more level since settings is now inside dashboard/)
  </action>
  <verify>
    - `ls src/app/(dashboard)/dashboard/settings/` shows page.tsx, layout.tsx, _components/, etc.
    - `ls src/app/(dashboard)/settings/` returns "No such file or directory"
    - TypeScript compiles: `pnpm tsc --noEmit` passes
  </verify>
  <done>Settings directory moved to dashboard/settings/ with correct import paths</done>
</task>

<task type="auto">
  <name>Task 2: Update all links to use /dashboard/settings/* paths</name>
  <files>
    src/components/app-sidebar.tsx
    src/components/billing/subscription-manager.tsx
    src/app/(dashboard)/dashboard/settings/page.tsx
    src/app/(dashboard)/dashboard/settings/organization/page.tsx
    src/app/(dashboard)/dashboard/settings/_components/settings-sidebar.tsx
  </files>
  <action>
    Update all hardcoded settings links from `/settings/*` to `/dashboard/settings/*`:

    1. `src/components/app-sidebar.tsx` line 70:
       - Change: `href: "/settings"`
       - To: `href: "/dashboard/settings"`

    2. `src/components/billing/subscription-manager.tsx` line 75:
       - Change: `returnUrl: \`${window.location.origin}/settings/billing\``
       - To: `returnUrl: \`${window.location.origin}/dashboard/settings/billing\``

    3. `src/app/(dashboard)/dashboard/settings/page.tsx` line 4:
       - Change: `redirect("/settings/preferences")`
       - To: `redirect("/dashboard/settings/preferences")`

    4. `src/app/(dashboard)/dashboard/settings/organization/page.tsx` line 100:
       - Change: `returnUrl: \`${window.location.origin}/settings/organization\``
       - To: `returnUrl: \`${window.location.origin}/dashboard/settings/organization\``

    5. `src/app/(dashboard)/dashboard/settings/_components/settings-sidebar.tsx`:
       - Line 19: `/settings/preferences` -> `/dashboard/settings/preferences`
       - Line 24: `/settings/integrations` -> `/dashboard/settings/integrations`
       - Line 29: `/settings/organization` -> `/dashboard/settings/organization`
       - Line 34: `/settings/organization/members` -> `/dashboard/settings/organization/members`
  </action>
  <verify>
    - `grep -r '"/settings' src/` returns no matches (all links updated)
    - `grep -r '/dashboard/settings' src/` shows the updated links
    - `pnpm build` completes successfully
  </verify>
  <done>All links updated to /dashboard/settings/* paths</done>
</task>

</tasks>

<verification>
1. Run `pnpm build` - builds without errors
2. Run `pnpm dev` and navigate to dashboard
3. Click "Settings" in sidebar - should go to /dashboard/settings (redirects to /dashboard/settings/preferences)
4. Verify all settings sub-pages work: preferences, integrations, organization, organization/members
5. Verify sidebar active state highlights correctly on settings pages
</verification>

<success_criteria>
- Settings pages accessible at /dashboard/settings/*
- Old /settings/* URLs no longer exist (404)
- All navigation correctly links to new paths
- Build passes with no errors
</success_criteria>

<output>
After completion, create `.planning/quick/015-move-settings-page-to-dashboard-route-gr/015-SUMMARY.md`
</output>
