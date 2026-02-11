---
phase: quick-27
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/api/routers/alert.ts
  - src/app/(dashboard)/dashboard/alerts/_components/alert-columns.tsx
  - src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
  - src/app/(dashboard)/dashboard/alerts/_components/alerts-page-content.tsx
  - src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx
autonomous: true
must_haves:
  truths:
    - "User can select multiple alerts using checkboxes in the alerts table"
    - "User can bulk acknowledge all selected firing alerts with one click"
    - "User can bulk resolve all selected non-resolved alerts with one click"
    - "Selection state is visible and actionable via a floating bar"
    - "Bulk actions show success/error feedback via toasts"
  artifacts:
    - path: "src/server/api/routers/alert.ts"
      provides: "bulkAcknowledge and bulkResolve mutations"
      contains: "bulkAcknowledge"
    - path: "src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx"
      provides: "Floating bar with bulk action buttons"
      exports: ["BulkActionsBar"]
    - path: "src/app/(dashboard)/dashboard/alerts/_components/alert-columns.tsx"
      provides: "Checkbox select column"
      contains: "select"
    - path: "src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx"
      provides: "Row selection state management"
      contains: "rowSelection"
  key_links:
    - from: "src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx"
      to: "src/server/api/routers/alert.ts"
      via: "tRPC mutations (bulkAcknowledge, bulkResolve)"
      pattern: "api\\.alert\\.bulk"
    - from: "src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx"
      to: "src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx"
      via: "selected row IDs passed as prop"
      pattern: "selectedAlertIds"
---

<objective>
Add bulk acknowledge and resolve actions for multiple selected alerts on the dashboard alerts page.

Purpose: Allow users to quickly triage multiple alerts at once instead of clicking into each one individually. This is essential for incident responders handling alert storms.
Output: Checkbox selection on alerts table, floating bulk action bar, backend bulk mutations.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/api/routers/alert.ts
@src/server/alerts/acknowledge.ts
@src/server/alerts/resolve.ts
@src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
@src/app/(dashboard)/dashboard/alerts/_components/alert-columns.tsx
@src/app/(dashboard)/dashboard/alerts/_components/alerts-page-content.tsx
@src/app/(dashboard)/dashboard/alerts/_components/alert-filters.tsx
@src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx
@src/components/ui/checkbox.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add bulk acknowledge and resolve tRPC mutations</name>
  <files>src/server/api/routers/alert.ts</files>
  <action>
Add two new mutations to the alert router:

1. `bulkAcknowledge` — protectedProcedure accepting `{ alertIds: z.array(z.string()).min(1) }`. For each alert ID: verify the alert exists, verify the user has org membership (query alert to get organizationId, then check member table), then call the existing `acknowledgeAlert(alertId, userId)` from `@/server/alerts/acknowledge`. Collect results and return `{ succeeded: number, failed: number, errors: string[] }`. Use `Promise.allSettled` to process all alerts so one failure doesn't block the rest.

2. `bulkResolve` — protectedProcedure accepting `{ alertIds: z.array(z.string()).min(1), comment: z.string().optional().default("") }`. Same pattern: verify each alert exists and user has org membership, then call existing `resolveAlert(alertId, "manual", { userId, comment })`. Return same shape `{ succeeded: number, failed: number, errors: string[] }`. Use `Promise.allSettled`.

Both mutations reuse existing `acknowledgeAlert` and `resolveAlert` functions — do NOT duplicate the business logic. The org membership check should be extracted into a small helper within the router to avoid repeating the alert lookup + member check pattern (similar to how the existing `acknowledge` and `resolve` mutations do it).

Cap `alertIds` array at 100 max: `z.array(z.string()).min(1).max(100)`.
  </action>
  <verify>Run `pnpm typecheck` — no type errors in alert.ts</verify>
  <done>bulkAcknowledge and bulkResolve mutations exist on alertRouter, accept array of alert IDs, reuse existing acknowledge/resolve logic, return success/failure counts</done>
</task>

<task type="auto">
  <name>Task 2: Add row selection to alerts table with floating bulk actions bar</name>
  <files>
    src/app/(dashboard)/dashboard/alerts/_components/alert-columns.tsx
    src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
    src/app/(dashboard)/dashboard/alerts/_components/alerts-page-content.tsx
    src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx
  </files>
  <action>
**alert-columns.tsx:**
- Add a `select` column at the beginning of the `alertColumns` array using TanStack Table row selection pattern
- The header cell renders a Checkbox that toggles all rows (`table.getIsAllPageRowsSelected()` / `table.toggleAllPageRowsSelected()`) with an indeterminate state for partial selection
- The cell renders a Checkbox bound to `row.getIsSelected()` / `row.toggleSelected()`
- Add `onClick: (e) => e.stopPropagation()` on both checkboxes to prevent row click navigation from triggering when clicking the checkbox
- Import Checkbox from `@/components/ui/checkbox`

**alerts-table.tsx:**
- Add `rowSelection` state via `useState<RowSelectionState>({})` (import RowSelectionState from @tanstack/react-table)
- Pass `onRowSelectionChange: setRowSelection` and `rowSelection` to `useReactTable` state
- Enable row selection: `enableRowSelection: true`
- Compute `selectedAlertIds` from rowSelection state: map selected row indices to their `row.original.id` values using `table.getSelectedRowModel().rows.map(r => r.original.id)`
- Compute `selectedAlerts` as the full AlertListItem objects for selected rows (needed by BulkActionsBar to check states)
- Accept new prop `organizationId: string` from parent
- Render `<BulkActionsBar>` below the table (before DataTablePagination) when there are selected rows, passing: `selectedAlertIds`, `selectedAlerts`, `organizationId`, and `onComplete` callback that clears selection (`setRowSelection({})`) and triggers data refresh
- Accept new prop `onRefresh: () => void` from parent for cache invalidation after bulk actions

**alerts-page-content.tsx:**
- Pass `organizationId={activeOrganization.id}` and `onRefresh={handleRefresh}` down to AlertsTable

**bulk-actions-bar.tsx (NEW FILE):**
- Create a floating bar component that appears when alerts are selected
- Props: `selectedAlertIds: string[]`, `selectedAlerts: AlertListItem[]`, `organizationId: string`, `onComplete: () => void`
- Styled as a fixed bottom bar (similar to common bulk action patterns): `fixed bottom-4 left-1/2 -translate-x-1/2 z-50` with a rounded card-like appearance, bg-background border shadow-lg, padded
- Show selection count: "{N} alert(s) selected"
- "Acknowledge" button (UserCheck icon) — disabled if no selected alerts are in "firing" state. Calls `api.alert.bulkAcknowledge.useMutation` with selected alert IDs. On success: toast with `"Acknowledged {succeeded} alert(s)"` (include failed count if any), call onComplete. On error: toast.error.
- "Resolve" button (CheckCircle icon) — disabled if all selected alerts are already "resolved". Calls `api.alert.bulkResolve.useMutation` with selected alert IDs and empty comment (bulk resolve skips individual comments for speed). On success: toast with `"Resolved {succeeded} alert(s)"`, call onComplete. On error: toast.error.
- "Clear selection" button (X icon) that calls onComplete to deselect all
- Both action buttons show loading state (isPending) and disable each other while one is running
- Import AlertListItem type from ./alert-columns
- Use `useQueryClient` and invalidate `[["alert"]]` queries in onSettled for both mutations (same pattern as alert-actions.tsx)
  </action>
  <verify>Run `pnpm typecheck` — no errors. Run `pnpm check` — no lint issues.</verify>
  <done>Alerts table has checkbox column for row selection, floating bulk actions bar appears when rows selected with Acknowledge and Resolve buttons, buttons call bulk mutations and show toast feedback, selection clears after action completes</done>
</task>

</tasks>

<verification>
- `pnpm typecheck` passes with no errors
- `pnpm check` passes with no lint issues
- Manual verification: Navigate to /dashboard/alerts, checkboxes appear in first column, selecting rows shows floating bar, Acknowledge and Resolve buttons call the correct mutations
</verification>

<success_criteria>
- Checkbox column appears as first column in alerts table
- Header checkbox toggles all visible rows, individual checkboxes toggle single rows
- Clicking checkbox does NOT navigate to alert detail page
- Floating bulk actions bar appears at bottom of viewport when 1+ alerts selected
- Acknowledge button calls bulkAcknowledge mutation for selected alert IDs
- Resolve button calls bulkResolve mutation for selected alert IDs
- Toast notifications show success/failure counts
- Selection clears and table data refreshes after bulk action completes
- Acknowledge button disabled when no selected alerts are in "firing" state
- Resolve button disabled when all selected alerts are "resolved"
</success_criteria>

<output>
After completion, create `.planning/quick/27-add-bulk-acknowledge-and-resolve-actions/27-SUMMARY.md`
</output>
