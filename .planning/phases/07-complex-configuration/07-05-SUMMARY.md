---
phase: 07-complex-configuration
plan: 05
subsystem: ui
tags: [react, date-fns, suppression-windows, on-call, dashboard-widget]

# Dependency graph
requires:
  - phase: 07-03
    provides: Policy detail page with escalation steps
  - phase: 07-04
    provides: Schedule detail page with calendar
provides:
  - Suppression windows CRUD UI on policies page
  - On-call dashboard widget with countdown
  - Dashboard 3-column layout with sidebar
affects: [08-integrations, 09-final]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Status badge based on time range (active/scheduled/expired)
    - Rotation countdown using setInterval and formatDistanceToNow
    - Multi-query widget pattern (schedules -> schedule detail -> on-call -> team)

key-files:
  created:
    - src/app/(authenticated)/policies/_components/suppression-windows-section.tsx
    - src/app/(authenticated)/policies/_components/suppression-window-dialog.tsx
    - src/app/(authenticated)/_components/on-call-widget.tsx
  modified:
    - src/app/(authenticated)/policies/_components/policies-page-content.tsx
    - src/app/(authenticated)/page.tsx

key-decisions:
  - "Suppression windows shown as table with status badges based on current time"
  - "On-call widget fetches primary schedule (first active) for dashboard display"
  - "Dashboard uses 3-column grid with 2:1 split (main content vs sidebar)"
  - "Countdown updates every 60 seconds using setInterval"
  - "Delete only available for non-expired suppression windows"

patterns-established:
  - "Status badge pattern: compute status from time range comparison"
  - "Widget multi-query pattern: chain dependent queries with enabled flag"

# Metrics
duration: 5min
completed: 2026-01-31
---

# Phase 7 Plan 05: Suppression Windows and On-Call Widget Summary

**Suppression windows management UI with time-based status badges and on-call dashboard widget with rotation countdown**

## Performance

- **Duration:** 5 min
- **Started:** 2026-01-31T14:48:26Z
- **Completed:** 2026-01-31T14:53:00Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments
- Suppression windows section on policies page with create/delete/list
- Status badges (Active/Scheduled/Expired) computed from current time
- On-call widget showing primary schedule's current team
- Team member avatars with overlapping layout
- Countdown to next rotation using formatDistanceToNow

## Task Commits

Each task was committed atomically:

1. **Task 1: Create suppression windows management section** - `d5e0cb6` (feat)
2. **Task 2: Create on-call dashboard widget** - `fad3bbb` (feat)
3. **Task 3: Add on-call widget to dashboard page** - `72865d0` (feat)

## Files Created/Modified
- `src/app/(authenticated)/policies/_components/suppression-windows-section.tsx` - Suppression windows list with status badges and delete
- `src/app/(authenticated)/policies/_components/suppression-window-dialog.tsx` - Create suppression window form dialog
- `src/app/(authenticated)/policies/_components/policies-page-content.tsx` - Added suppression windows section
- `src/app/(authenticated)/_components/on-call-widget.tsx` - On-call widget with team display and countdown
- `src/app/(authenticated)/page.tsx` - Dashboard with 3-column layout including widget

## Decisions Made
- Suppression windows displayed as table with computed status (active/scheduled/expired based on now vs start/end times)
- On-call widget fetches primary schedule (first in list) for simplicity - link to schedules page to see others
- Dashboard restructured to 3-column grid with main content (2 cols) and sidebar (1 col)
- Countdown uses setInterval with 60 second refresh for relative time updates
- Delete button hidden for expired windows (no benefit to deleting historical records)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Phase 7 complete with all 5 plans executed
- Complex configuration UI fully implemented:
  - Policies list with drag-and-drop reordering
  - Schedules list with create dialog
  - Policy detail with escalation timeline
  - Schedule detail with monthly calendar
  - Suppression windows management
  - On-call dashboard widget
- Ready for Phase 8 (integrations) or Phase 9 (final polish)

---
*Phase: 07-complex-configuration*
*Completed: 2026-01-31*
