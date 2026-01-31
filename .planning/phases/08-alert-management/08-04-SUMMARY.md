---
phase: 08-alert-management
plan: 04
subsystem: ui
tags: [alert-detail, drizzle-relations, on-call, policy-matching]

# Dependency graph
requires:
  - phase: 08-02
    provides: Alert detail page with timeline and actions
  - phase: 04-03
    provides: Alert escalations and policy relations
provides:
  - Alert detail page displays matched policy with link
  - Alert detail page displays current on-call team from schedule
  - Graceful fallback for suppressed alerts (no policy card shown)
affects: [08-VERIFICATION, alert-management-completion]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Drizzle nested relations for alert.get with escalations/policy/escalationSteps
    - Conditional on-call query based on schedule target existence

key-files:
  created: []
  modified:
    - src/server/api/routers/alert.ts
    - src/server/db/schema/alerts.ts
    - src/app/(authenticated)/alerts/[id]/_components/alert-detail-content.tsx

key-decisions:
  - "Expand alert.get query to include full nested relations (escalations > policy > escalationSteps > targetSchedule)"
  - "Find first escalation step with targetScheduleId to determine schedule for on-call query"
  - "Inline CurrentOnCallCard component for simplicity since only used in one place"

patterns-established:
  - "Drizzle nested with clause for multi-level relation loading"
  - "Conditional rendering based on presence of escalation/policy data"

# Metrics
duration: 2min
completed: 2026-01-31
---

# Phase 8 Plan 4: Matched Policy and Current On-Call Display Summary

**Alert detail page now shows matched policy name with link and current on-call team from schedule rotation**

## Performance

- **Duration:** 2 min
- **Started:** 2026-01-31T16:59:21Z
- **Completed:** 2026-01-31T17:01:37Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Extended alert.get endpoint to include escalations with nested policy and escalation steps
- Added "Matched Policy" card showing policy name as clickable link with escalation status
- Added "Current On-Call" card showing team name from schedule rotation when policy has schedule target
- Graceful handling: cards only render when relevant data exists (suppressed alerts show nothing)

## Task Commits

Each task was committed atomically:

1. **Task 1: Extend alert.get endpoint with escalation and policy data** - `14ee147` (feat)
2. **Task 2: Add Matched Policy and Current On-Call cards to alert detail page** - `bdaa7cf` (feat)

## Files Created/Modified
- `src/server/db/schema/alerts.ts` - Added escalations relation to alertsRelations
- `src/server/api/routers/alert.ts` - Extended alert.get query with nested with clause for escalations/policy/escalationSteps/targetSchedule
- `src/app/(authenticated)/alerts/[id]/_components/alert-detail-content.tsx` - Added CurrentOnCallCard component and Matched Policy/Current On-Call cards to detail view

## Decisions Made
- **Expand alert.get with full nested relations:** Rather than making multiple queries, included all related data (escalations > policy > escalationSteps > targetSchedule) in single query for efficiency
- **Schedule target detection:** Find first escalation step with targetScheduleId to determine which schedule to query for on-call team
- **Inline component:** Created CurrentOnCallCard as inline function component since only used in alert detail

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed API router names**
- **Found during:** Task 2 (UI implementation)
- **Issue:** Plan used `api.schedule.getCurrentOnCall` and `api.team.list` but actual routers are `schedules` and `teams` (plural)
- **Fix:** Changed to `api.schedules.getCurrentOnCall` and `api.teams.list`
- **Files modified:** alert-detail-content.tsx
- **Verification:** TypeScript compiles without errors
- **Committed in:** `bdaa7cf` (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Minor API name correction required for compilation. No scope creep.

## Issues Encountered
None - implementation proceeded as planned after the minor API name fix.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Verification gap for Success Criterion 6 closed
- Alert detail page now shows full context: source, labels, payload, matched policy, current on-call
- Ready for phase 8 verification re-run to confirm all criteria met

---
*Phase: 08-alert-management*
*Completed: 2026-01-31*
