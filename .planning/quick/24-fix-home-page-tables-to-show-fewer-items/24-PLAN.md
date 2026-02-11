---
phase: quick-24
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/_components/alerts-section.tsx
  - src/app/_components/deliveries-section.tsx
  - src/app/_components/targets-section.tsx
  - src/components/ui/data-table-pagination.tsx
  - src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
  - src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx
  - src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
  - src/app/(dashboard)/dashboard/teams/_components/teams-table.tsx
autonomous: true
must_haves:
  truths:
    - "Dashboard home page shows at most 5 items per section table"
    - "Each home page section has a 'View all' link to the full list page"
    - "All full-page tables (alerts, targets, schedules, teams) have pagination controls"
    - "Pagination shows page count, prev/next buttons, and rows-per-page selector"
  artifacts:
    - path: "src/components/ui/data-table-pagination.tsx"
      provides: "Reusable TanStack Table pagination component"
    - path: "src/app/_components/alerts-section.tsx"
      provides: "Alerts section limited to 5 rows with View all link"
    - path: "src/app/_components/deliveries-section.tsx"
      provides: "Deliveries section limited to 5 rows with View all link"
    - path: "src/app/_components/targets-section.tsx"
      provides: "Targets section limited to 5 rows with View all link"
  key_links:
    - from: "src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx"
      to: "src/components/ui/data-table-pagination.tsx"
      via: "import and render below table"
      pattern: "DataTablePagination"
---

<objective>
Limit dashboard home page tables to 5 items each with "View all" links, and add client-side pagination to all full-page TanStack Table instances.

Purpose: Home page currently renders ALL items in each section, creating very long pages. Full-page tables also lack pagination, making them unwieldy with many records.
Output: Compact home page sections + paginated full-page tables.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/app/(dashboard)/dashboard/page.tsx
@src/app/_components/alerts-section.tsx
@src/app/_components/deliveries-section.tsx
@src/app/_components/targets-section.tsx
@src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
@src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx
@src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
@src/app/(dashboard)/dashboard/teams/_components/teams-table.tsx
@src/components/ui/table.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Limit home page sections to 5 items with "View all" links</name>
  <files>
    src/app/_components/alerts-section.tsx
    src/app/_components/deliveries-section.tsx
    src/app/_components/targets-section.tsx
  </files>
  <action>
In each of the three home page section components, limit the displayed table rows to 5 items and add a "View all" link when there are more items than displayed.

**alerts-section.tsx:**
- After line `const alertRows = alertsQuery.data ?? [];`, add: `const displayedAlerts = alertRows.slice(0, 5);`
- Replace `{alertRows.map((alert) => (` with `{displayedAlerts.map((alert) => (`
- After the closing `</Table>` tag (before the closing parenthesis of the ternary), add a footer section:
  ```
  {alertRows.length > 5 && (
    <div className="flex justify-center border-t pt-3">
      <Link href="/dashboard/alerts" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
        View all {alertRows.length} alerts
      </Link>
    </div>
  )}
  ```
- Add `import Link from "next/link";` to imports.

**deliveries-section.tsx:**
- After `const deliveryRows = deliveriesQuery.data ?? [];`, add: `const displayedDeliveries = deliveryRows.slice(0, 5);`
- Replace `{deliveryRows.map((delivery) => {` with `{displayedDeliveries.map((delivery) => {`
- After the closing `</Table>` tag, add a similar "View all" link. Since there is no dedicated deliveries page, link to `/dashboard/alerts` with text "View all {deliveryRows.length} deliveries". Use the same styling pattern.
- Add `import Link from "next/link";` to imports.

**targets-section.tsx:**
- After `const targetRows = targetsQuery.data ?? [];`, add: `const displayedTargets = targetRows.slice(0, 5);`
- Replace `{targetRows.map((target) => {` with `{displayedTargets.map((target) => {`
- After the closing `</Table>` tag (before the closing parenthesis of the ternary within `<CardContent>`), add:
  ```
  {targetRows.length > 5 && (
    <div className="flex justify-center border-t pt-3">
      <Link href="/dashboard/targets" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
        View all {targetRows.length} targets
      </Link>
    </div>
  )}
  ```
- Add `import Link from "next/link";` to imports.

Note: The badge counts in card headers should still show the TOTAL count (alertRows.length, targetRows.length), not the sliced count, so users see the full picture at a glance.
  </action>
  <verify>Run `pnpm typecheck` to verify no type errors. Visually inspect that home page sections display at most 5 rows each.</verify>
  <done>Each home page section table displays max 5 items. "View all N items" link appears when total exceeds 5 and navigates to the appropriate full list page. Badge counts still show totals.</done>
</task>

<task type="auto">
  <name>Task 2: Create reusable pagination component and add to all full-page tables</name>
  <files>
    src/components/ui/data-table-pagination.tsx
    src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
    src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx
    src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
    src/app/(dashboard)/dashboard/teams/_components/teams-table.tsx
  </files>
  <action>
**Create `src/components/ui/data-table-pagination.tsx`:**

Create a reusable pagination component for TanStack Table v8. The component should:
- Accept a `table` prop typed as `Table<TData>` from `@tanstack/react-table`
- Display "Page X of Y" text
- Include Previous and Next buttons (using `chevron-left` and `chevron-right` from lucide-react)
- Include First and Last page buttons (using `chevrons-left` and `chevrons-right` from lucide-react)
- Include a "Rows per page" select with options [10, 20, 50] (default 10)
- Use existing Shadcn UI components: Button (variant="outline", size="icon-sm"), Select/SelectTrigger/SelectContent/SelectItem
- Buttons should be disabled when at first/last page respectively
- Layout: flex row, justify-between, items-center. Left side: "Rows per page" select. Right side: page info + navigation buttons.
- Use the TanStack Table pagination API: `table.getCanPreviousPage()`, `table.getCanNextPage()`, `table.previousPage()`, `table.nextPage()`, `table.setPageIndex()`, `table.getPageCount()`, `table.getState().pagination.pageIndex`, `table.setPageSize()`, `table.getState().pagination.pageSize`

Interface:
```typescript
interface DataTablePaginationProps<TData> {
  table: Table<TData>;
}
```

**Update alerts-table.tsx:**
- Add import: `getPaginationRowModel` from `@tanstack/react-table`
- Add import: `DataTablePagination` from `@/components/ui/data-table-pagination`
- Add `getPaginationRowModel: getPaginationRowModel()` to the `useReactTable` config
- Add `initialState: { pagination: { pageSize: 10 } }` to the `useReactTable` config
- After the closing `</div>` (the `rounded-md border` wrapper), render `<DataTablePagination table={table} />`
- Wrap both the table div and pagination in a fragment or parent div with `space-y-4`

**Update targets-table.tsx:**
- Same changes as alerts-table: add `getPaginationRowModel`, `DataTablePagination`, `initialState: { pagination: { pageSize: 10 } }`
- Render `<DataTablePagination table={table} />` after the table wrapper

**Update schedules-table.tsx:**
- Same changes as above

**Update teams-table.tsx:**
- Same changes as above

For all four tables, ensure the return wraps the existing `rounded-md border` div and the new pagination in a parent `<div className="space-y-4">`.
  </action>
  <verify>Run `pnpm typecheck` to verify no type errors. Run `pnpm check` to verify Biome lint passes (run `pnpm check:write` if needed for import sorting). Verify each table page renders pagination controls below the table.</verify>
  <done>All four full-page tables (alerts, targets, schedules, teams) show pagination controls with prev/next, first/last, rows-per-page selector, and page count. Tables default to 10 rows per page.</done>
</task>

</tasks>

<verification>
- `pnpm typecheck` passes with no errors
- `pnpm check` passes (Biome lint)
- Dashboard home page (`/dashboard`) shows max 5 rows in each section
- "View all" links appear when items exceed 5 and navigate correctly
- Badge counts still reflect total item counts
- Alerts page (`/dashboard/alerts`) has pagination controls
- Targets page (`/dashboard/targets`) has pagination controls
- Schedules page (`/dashboard/schedules`) has pagination controls
- Teams page (`/dashboard/teams`) has pagination controls
</verification>

<success_criteria>
Home page tables limited to 5 items with working "View all" links. All 4 full-page TanStack Table instances have client-side pagination with page navigation and rows-per-page selection.
</success_criteria>

<output>
After completion, create `.planning/quick/24-fix-home-page-tables-to-show-fewer-items/24-SUMMARY.md`
</output>
