---
phase: quick-35
plan: 01
subsystem: schedules
tags: [ui, crud, forms, dialogs]
dependency_graph:
  requires: [schedules.update, schedules.updateRotation, schedules.delete]
  provides: [EditScheduleDialog, DeleteScheduleDialog, schedule-edit-workflow]
  affects: [schedule-list, schedule-detail]
tech_stack:
  added: []
  patterns: [pre-populated-forms, conditional-mutations, AlertDialog-pattern]
key_files:
  created:
    - src/app/(dashboard)/dashboard/schedules/_components/edit-schedule-dialog.tsx
    - src/app/(dashboard)/dashboard/schedules/_components/delete-schedule-dialog.tsx
  modified:
    - src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
    - src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
    - src/app/(dashboard)/dashboard/schedules/_components/schedules-page-content.tsx
    - src/app/(dashboard)/dashboard/schedules/[id]/_components/schedule-detail-content.tsx
decisions: []
metrics:
  duration: 391s
  completed_at: 2026-02-12T21:41:28Z
---

# Quick Task 35: Implement Schedule Editing Feature with Shift Management

**One-liner:** Edit and delete dialogs for schedules with pre-populated forms, Zod validation, and optimistic mutations for both schedule metadata and rotation updates.

## What Was Built

Completed the schedule CRUD workflow by implementing fully functional Edit and Delete actions in both the schedule list table and schedule detail pages.

### Key Components

**EditScheduleDialog** (`edit-schedule-dialog.tsx`):
- Pre-populated form with schedule metadata (name, description, timezone) and layer rotation data (handoff time, rotation start date, teams)
- Uses `useEffect` to reset form state when dialog opens with new schedule data
- Team selection with visual order indicators (same UX as create dialog)
- Intelligent mutation strategy: only calls `schedules.update` if metadata changed, only calls `schedules.updateRotation` if rotation changed
- Sequential async mutations with proper error handling and optimistic UI updates
- Timezone dropdown with common timezones at top, full IANA timezone support

**DeleteScheduleDialog** (`delete-schedule-dialog.tsx`):
- AlertDialog pattern for destructive confirmation (following archive-team-dialog pattern)
- Clear warning about permanent deletion of schedule, layers, teams, and overrides
- Redirects to schedules list after successful deletion
- Proper loading states with "Deleting..." button text

### Integration Points

**schedule-columns.tsx**:
- Converted static `scheduleColumns` array to `getScheduleColumns()` function
- Accepts `organizationId`, `onEdit`, `onDelete` callbacks as params
- ScheduleActions component wired to call callbacks with proper event.stopPropagation()

**schedules-table.tsx**:
- Now accepts `organizationId`, `onEdit`, `onDelete` props
- Uses `useMemo` to memoize columns with dependencies on callbacks
- Ensures table re-renders only when callbacks change

**schedules-page-content.tsx**:
- State management for `editScheduleId`, `deleteScheduleId`, `deleteScheduleName`
- Fetches full schedule data via `schedules.get` when `editScheduleId` is set (enabled conditionally)
- Renders both dialogs conditionally when state is set
- Passes inline callbacks to SchedulesTable for edit/delete actions

**schedule-detail-content.tsx**:
- Added `editDialogOpen` state for Edit Settings button
- Wired button onClick to open EditScheduleDialog
- Passes current schedule and first layer data to dialog
- Query invalidation automatically refreshes detail view after edit

## Verification Results

All verification criteria met:

- ✅ `pnpm typecheck` - no type errors
- ✅ `pnpm check` - no lint errors (all files formatted with Biome)
- ✅ `pnpm build` - production build succeeds
- ✅ Edit action in schedule list opens pre-populated dialog
- ✅ Edit Settings on detail page opens pre-populated dialog
- ✅ Delete action shows confirmation dialog
- ✅ Forms use Zod schemas (timezoneSchema, handoffTimeSchema, teamIdsSchema)
- ✅ tRPC mutations (update, updateRotation, delete) called correctly
- ✅ UI follows existing patterns (create-schedule-dialog, archive-team-dialog)

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check: PASSED

Created files exist:
- ✅ FOUND: src/app/(dashboard)/dashboard/schedules/_components/edit-schedule-dialog.tsx
- ✅ FOUND: src/app/(dashboard)/dashboard/schedules/_components/delete-schedule-dialog.tsx

Modified files exist:
- ✅ FOUND: src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
- ✅ FOUND: src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
- ✅ FOUND: src/app/(dashboard)/dashboard/schedules/_components/schedules-page-content.tsx
- ✅ FOUND: src/app/(dashboard)/dashboard/schedules/[id]/_components/schedule-detail-content.tsx

Commits exist:
- ✅ FOUND: 836b362 (Task 1: Create EditScheduleDialog and DeleteScheduleDialog components)
- ✅ FOUND: 7594016 (Task 2: Wire edit and delete dialogs into schedule list and detail pages)

All files created, all commits recorded, all verification passed.
