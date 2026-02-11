---
phase: quick-24
plan: 01
subsystem: dashboard-ui
tags:
  - ui
  - tables
  - pagination
  - ux
dependency_graph:
  requires:
    - TanStack Table v8
    - Shadcn UI components
  provides:
    - DataTablePagination component
    - Compact home page sections
    - Paginated full-page tables
  affects:
    - Home page UX (alerts, deliveries, targets sections)
    - Full-page table UX (alerts, targets, schedules, teams)
tech_stack:
  added:
    - components: [DataTablePagination]
    - features: [client-side pagination, rows-per-page selection]
  patterns:
    - Reusable pagination component for TanStack Table
    - Slice pattern for home page preview tables
key_files:
  created:
    - src/components/ui/data-table-pagination.tsx
  modified:
    - src/app/_components/alerts-section.tsx
    - src/app/_components/deliveries-section.tsx
    - src/app/_components/targets-section.tsx
    - src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
    - src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx
    - src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
    - src/app/(dashboard)/dashboard/teams/_components/teams-table.tsx
decisions:
  - context: "Default page size for pagination"
    choice: "10 rows per page"
    rationale: "Balances information density with scroll reduction; allows override via selector"
  - context: "View all link destination for deliveries section"
    choice: "Link to /dashboard/alerts"
    rationale: "No dedicated deliveries page exists; alerts page provides context"
  - context: "Navigation controls for pagination"
    choice: "First, Previous, Next, Last buttons"
    rationale: "Comprehensive navigation options for large datasets"
metrics:
  duration_minutes: 3
  tasks_completed: 2
  files_created: 1
  files_modified: 7
  commits: 2
  completed_at: "2026-02-11"
---

# Phase quick-24 Plan 01: Fix Home Page Tables to Show Fewer Items

**One-liner:** Limit dashboard home page tables to 5 items with "View all" links and add client-side pagination to all full-page TanStack Table instances.

## Overview

Addressed two UX issues: (1) home page rendering all items in each section, creating excessively long pages, and (2) full-page tables lacking pagination, making them unwieldy with many records.

## Implementation

### Task 1: Home Page Section Limits (Commit: 63131a9)

Modified three home page sections to display maximum 5 items with "View all" links:

**alerts-section.tsx:**
- Slice `alertRows` to `displayedAlerts` (first 5)
- Add "View all N alerts" link when total exceeds 5
- Link to `/dashboard/alerts`
- Badge still shows total count for at-a-glance visibility

**deliveries-section.tsx:**
- Slice `deliveryRows` to `displayedDeliveries` (first 5)
- Add "View all N deliveries" link when total exceeds 5
- Link to `/dashboard/alerts` (no dedicated deliveries page)
- Badge shows sent/failed counts

**targets-section.tsx:**
- Slice `targetRows` to `displayedTargets` (first 5)
- Add "View all N targets" link when total exceeds 5
- Link to `/dashboard/targets`
- Badge shows total count

Styling: `flex justify-center border-t pt-3` footer with `text-muted-foreground text-sm` link, hover transition to `text-foreground`.

### Task 2: Full-Page Table Pagination (Commit: dbcd96e)

**Created DataTablePagination component:**
- Generic `Table<TData>` prop from TanStack Table
- Left side: "Rows per page" Select with options [10, 20, 50]
- Right side: "Page X of Y" text + navigation buttons
- Navigation: First (ChevronsLeft), Previous (ChevronLeft), Next (ChevronRight), Last (ChevronsRight)
- Button states: disabled when at first/last page
- Uses TanStack Table pagination API: `getCanPreviousPage()`, `getCanNextPage()`, `previousPage()`, `nextPage()`, `setPageIndex()`, `getPageCount()`, `setPageSize()`

**Updated four full-page tables:**

1. **alerts-table.tsx:**
   - Add `getPaginationRowModel` import and integration
   - Add `initialState: { pagination: { pageSize: 10 } }`
   - Wrap table and pagination in `<div className="space-y-4">`
   - Import and render `<DataTablePagination table={table} />`

2. **targets-table.tsx:**
   - Same changes as alerts-table

3. **schedules-table.tsx:**
   - Same changes as alerts-table

4. **teams-table.tsx:**
   - Same changes as alerts-table

All tables now default to 10 rows per page with full navigation controls.

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- TypeScript compilation: PASSED (`pnpm typecheck`)
- Biome linting: PASSED (auto-formatted with `pnpm check:write`)
- Home page sections: Limited to 5 items with "View all" links
- Full-page tables: Pagination controls present with 10-row default

## Self-Check: PASSED

**Created files:**
- FOUND: src/components/ui/data-table-pagination.tsx

**Modified files:**
- FOUND: src/app/_components/alerts-section.tsx
- FOUND: src/app/_components/deliveries-section.tsx
- FOUND: src/app/_components/targets-section.tsx
- FOUND: src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
- FOUND: src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx
- FOUND: src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
- FOUND: src/app/(dashboard)/dashboard/teams/_components/teams-table.tsx

**Commits:**
- FOUND: 63131a9 (feat(quick-24): limit home page sections to 5 items with View all links)
- FOUND: dbcd96e (feat(quick-24): add pagination to all full-page tables)

## Impact

**User Experience:**
- Home page now compact and scannable (max 5 items per section)
- Quick navigation to full lists via "View all" links
- Full-page tables manageable with pagination
- Users can adjust rows-per-page to preference (10/20/50)

**Developer Experience:**
- Reusable DataTablePagination component for future tables
- Consistent pagination UX across all list pages
- Generic TypeScript implementation works with any TanStack Table

## Next Steps

No follow-up required. Feature complete and production-ready.
