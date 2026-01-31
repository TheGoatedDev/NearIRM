---
phase: 07-complex-configuration
plan: 01
subsystem: ui
tags: [dnd-kit, cmdk, drag-and-drop, policies, react]

# Dependency graph
requires:
  - phase: 06-foundation-pages
    provides: Authenticated layout, breadcrumbs, page-header-context
provides:
  - Policies list page at /policies with breadcrumb navigation
  - Drag-and-drop reorderable policy list with dnd-kit
  - PolicyRow component with sortable pattern
  - Touch sensor support with 250ms activation delay
affects: [07-02, 07-03, 07-04, 07-05, escalation-step-reordering]

# Tech tracking
tech-stack:
  added: [@dnd-kit/core, @dnd-kit/sortable, @dnd-kit/modifiers, @dnd-kit/utilities, cmdk]
  patterns: [DndContext wrapper, useSortable hook, optimistic reorder mutation]

key-files:
  created:
    - src/app/(authenticated)/policies/page.tsx
    - src/app/(authenticated)/policies/_components/policies-page-content.tsx
    - src/app/(authenticated)/policies/_components/policies-list.tsx
    - src/app/(authenticated)/policies/_components/policy-row.tsx
  modified:
    - package.json
    - pnpm-lock.yaml

key-decisions:
  - "dnd-kit over react-dnd: better TypeScript support, smaller bundle, modern hooks API"
  - "TouchSensor with 250ms delay: prevents accidental drags on mobile while maintaining responsiveness"
  - "Optimistic updates for reorder: instant UI feedback with server reconciliation"
  - "Default policy disabled for drag: isDefault flag prevents reordering catch-all policy"

patterns-established:
  - "DndContext + SortableContext pattern: wrap list in contexts, use useSortable per item"
  - "Optimistic reorder mutation: onMutate snapshot + splice, onError rollback, onSettled invalidate"
  - "Drag handle pattern: GripVertical icon with cursor-grab/grabbing states"

# Metrics
duration: 4min
completed: 2026-01-31
---

# Phase 7 Plan 01: Policies List with Drag-and-Drop Summary

**Policies list page with dnd-kit drag-and-drop reordering, optimistic updates, and touch sensor support**

## Performance

- **Duration:** 4 min
- **Started:** 2026-01-31T14:25:07Z
- **Completed:** 2026-01-31T14:28:40Z
- **Tasks:** 3
- **Files modified:** 6 (+ 2 blocking fix files)

## Accomplishments

- Installed dnd-kit and cmdk dependencies for drag-and-drop and command menu
- Created /policies page with breadcrumbs and "Create Policy" CTA
- Built sortable policies list with drag-to-reorder functionality
- Implemented optimistic updates with rollback on error
- Added touch support with 250ms activation delay
- Protected default policy from reordering

## Task Commits

Each task was committed atomically:

1. **Task 1: Install dnd-kit and cmdk dependencies** - `47c1a25` (chore)
2. **Task 2: Create policies list page structure** - `9e3347c` (feat)
3. **Task 3: Create sortable policies list with dnd-kit** - `3dd5d7d` (feat)

## Files Created/Modified

- `package.json` - Added 5 new dependencies (dnd-kit + cmdk)
- `src/app/(authenticated)/policies/page.tsx` - Server component with metadata
- `src/app/(authenticated)/policies/_components/policies-page-content.tsx` - Client component with org context, breadcrumbs, query
- `src/app/(authenticated)/policies/_components/policies-list.tsx` - DndContext wrapper with SortableContext and optimistic mutation
- `src/app/(authenticated)/policies/_components/policy-row.tsx` - Sortable row with drag handle, badges, step count

## Decisions Made

- **dnd-kit library choice:** Better TypeScript support, smaller bundle size, modern React hooks API (over react-dnd)
- **TouchSensor activation delay:** 250ms with 5px tolerance prevents accidental drags on mobile
- **Optimistic updates:** onMutate snapshots, splices array, onError rollbacks to snapshot, onSettled invalidates
- **Default policy protection:** useSortable disabled prop prevents dragging catch-all policy

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Added placeholder schedules components**
- **Found during:** Task 2 (Build verification)
- **Issue:** schedules page imported missing CreateScheduleDialog and SchedulesTable components, blocking build
- **Fix:** Created placeholder components to unblock (will be completed in future plan)
- **Files modified:**
  - src/app/(authenticated)/schedules/_components/create-schedule-dialog.tsx
  - src/app/(authenticated)/schedules/_components/schedules-table.tsx
- **Verification:** `pnpm build` passes
- **Committed in:** 9e3347c (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (blocking)
**Impact on plan:** Necessary to unblock build. Placeholder components will be replaced in future schedules plan.

## Issues Encountered

None - execution proceeded as planned.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Policies list page complete and accessible at /policies
- DndContext patterns established for reuse in escalation step reordering (Plan 04)
- cmdk installed and ready for tag input autocomplete (Plan 03)
- Ready for Policy detail page (Plan 02) and Policy create/edit form (Plan 03)

---
*Phase: 07-complex-configuration*
*Completed: 2026-01-31*
