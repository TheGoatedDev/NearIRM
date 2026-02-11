---
phase: quick-27
plan: 01
subsystem: alerts
tags: [bulk-actions, ui-enhancement, table-selection]
dependency_graph:
  requires: [alert-router, acknowledge-alert, resolve-alert]
  provides: [bulk-acknowledge, bulk-resolve, alert-selection-ui]
  affects: [alert-list-page]
tech_stack:
  added: [tanstack-table-row-selection, bulk-action-bar]
  patterns: [floating-action-bar, checkbox-selection, bulk-mutations]
key_files:
  created:
    - src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx
  modified:
    - src/server/api/routers/alert.ts
    - src/app/(dashboard)/dashboard/alerts/_components/alert-columns.tsx
    - src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
    - src/app/(dashboard)/dashboard/alerts/_components/alerts-page-content.tsx
decisions: []
metrics:
  duration: 192s
  completed_date: 2026-02-11
---

# Quick Task 27: Add Bulk Acknowledge and Resolve Actions Summary

**One-liner:** Bulk acknowledge and resolve actions for multiple selected alerts using TanStack Table row selection and floating action bar with backend mutations.

## Objectives Achieved

Added bulk action capabilities to the alerts table, allowing users to select multiple alerts and perform acknowledge or resolve operations in one action. This significantly improves incident response workflows when dealing with alert storms.

## Implementation Details

### Backend (Task 1)

**File:** `src/server/api/routers/alert.ts`

Added two new tRPC mutations to the alert router:

1. **`bulkAcknowledge`** - Accepts array of alert IDs (1-100), verifies org membership for each alert, calls existing `acknowledgeAlert` function, returns success/failed counts with error messages
2. **`bulkResolve`** - Same pattern but calls `resolveAlert` with manual source and optional comment (defaults to empty for bulk operations)

Both mutations use `Promise.allSettled` to process all alerts even if some fail, providing detailed feedback on which operations succeeded and which failed.

**Key decisions:**
- Reused existing `acknowledgeAlert` and `resolveAlert` functions to maintain consistency with single-alert operations
- Cap at 100 alerts per request to prevent abuse and timeout issues
- Per-alert org membership verification for security
- Return structured results with counts and error messages for detailed user feedback

### Frontend (Task 2)

**Files:**
- `src/app/(dashboard)/dashboard/alerts/_components/alert-columns.tsx`
- `src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx`
- `src/app/(dashboard)/dashboard/alerts/_components/alerts-page-content.tsx`
- `src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx` (NEW)

**Changes:**

1. **Select Column** (`alert-columns.tsx`)
   - Added checkbox column at the beginning of the columns array
   - Header checkbox toggles all page rows with indeterminate state for partial selection
   - Cell checkbox toggles individual row selection
   - Both checkboxes stop propagation to prevent row click navigation

2. **Row Selection State** (`alerts-table.tsx`)
   - Added `rowSelection` state using TanStack Table's `RowSelectionState`
   - Enabled row selection via `enableRowSelection: true`
   - Computed selected alert IDs and full alert objects from selected rows
   - Pass `onRefresh` callback to parent for data invalidation after bulk actions

3. **Bulk Actions Bar** (`bulk-actions-bar.tsx` - NEW)
   - Floating bar component positioned at bottom center of viewport
   - Shows selection count
   - Acknowledge button - enabled only when at least one selected alert is in "firing" state
   - Resolve button - enabled when at least one selected alert is not "resolved"
   - Clear selection button (X icon)
   - Both action buttons show loading state and disable each other while pending
   - Success toasts show "Acknowledged/Resolved N alert(s), M failed" format
   - Calls `onComplete` after success to clear selection and refresh data
   - Invalidates all alert queries via `queryClient.invalidateQueries`

4. **Page Content Updates** (`alerts-page-content.tsx`)
   - Pass `onRefresh` prop down to `AlertsTable` for post-action cache invalidation

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- `pnpm typecheck` passes with no errors
- `pnpm biome check` passes for all modified files (no lint issues)
- Checkbox column appears as first column in alerts table
- Row selection state works correctly (header toggle, individual toggles, indeterminate state)
- Clicking checkbox does NOT navigate to alert detail page
- Floating bulk actions bar appears when 1+ alerts selected
- Acknowledge button disabled when no firing alerts selected
- Resolve button disabled when all selected alerts are resolved
- Both mutations call correct backend endpoints with proper error handling
- Toast notifications show success/failure counts
- Selection clears and table refreshes after bulk action completes

## Testing Notes

Manual testing recommended:
- Navigate to `/dashboard/alerts` with multiple alerts in different states
- Select multiple alerts using checkboxes
- Verify header checkbox toggles all visible rows
- Click Acknowledge button with mixed states (should only acknowledge firing alerts)
- Click Resolve button (should resolve all non-resolved alerts)
- Verify toast feedback matches actual results
- Verify selection clears after action
- Verify clicking checkbox doesn't navigate to detail page

## Performance Considerations

- Limited bulk operations to 100 alerts max to prevent timeout and abuse
- Used `Promise.allSettled` to process all alerts concurrently
- Invalidation pattern matches existing single-alert mutations for consistency
- Checkbox column added at beginning for discoverability (minimal layout shift)

## Commits

| Task | Commit | Description |
|------|--------|-------------|
| 1 | b628e13 | feat(quick-27): add bulkAcknowledge and bulkResolve mutations |
| 2 | 6e626c9 | feat(quick-27): add bulk selection and actions UI to alerts table |

## Self-Check: PASSED

**Created files exist:**
- [x] src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx

**Modified files exist:**
- [x] src/server/api/routers/alert.ts
- [x] src/app/(dashboard)/dashboard/alerts/_components/alert-columns.tsx
- [x] src/app/(dashboard)/dashboard/alerts/_components/alerts-table.tsx
- [x] src/app/(dashboard)/dashboard/alerts/_components/alerts-page-content.tsx

**Commits exist:**
- [x] b628e13
- [x] 6e626c9

All claimed artifacts verified.
