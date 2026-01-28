---
phase: 03-schedules-user-preferences
plan: 01
subsystem: database
tags: [drizzle, mysql, schedules, rotations, schema]

# Dependency graph
requires:
  - phase: 01-infrastructure-teams
    provides: Teams schema and organization scoping
  - phase: 02-alert-ingestion
    provides: Database patterns and schema organization
provides:
  - Schedules table with organization scoping and timezone support
  - Schedule layers with weekly rotation configuration
  - Schedule layer teams for rotation order
  - Schedule overrides for shift swaps
affects: [04-policy-routing, 05-notifications]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Timezone as IANA string (varchar) for schedule configuration"
    - "Handoff time as local time string (HH:MM:SS format)"
    - "Order index with unique constraint for rotation sequence"
    - "Override status enum for shift swap workflow"

key-files:
  created:
    - src/server/db/schema/schedules.ts
  modified:
    - src/server/db/index.ts

key-decisions:
  - "Store timezone as IANA string (varchar 100) instead of offset for DST handling"
  - "Store handoff time as local time string (HH:MM:SS) in schedule's timezone"
  - "No cascade delete on override team references to preserve audit trail"
  - "Unique constraint on (layerId, orderIndex) enforces rotation order integrity"

patterns-established:
  - "Schedule enums: rotationType (weekly), overrideStatus (pending/approved/rejected)"
  - "Rotation configuration: startDate (UTC) + lengthSeconds + handoffTime (local)"
  - "Override workflow: requested → approved/rejected lifecycle"

# Metrics
duration: 4min
completed: 2026-01-28
---

# Phase 03 Plan 01: Schedules Schema Summary

**Weekly rotation schedules with layers, team ordering, and shift override support using Drizzle ORM on MySQL**

## Performance

- **Duration:** 4 min
- **Started:** 2026-01-28T22:16:52Z
- **Completed:** 2026-01-28T22:20:24Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- Created four database tables for schedule management (schedules, layers, layer teams, overrides)
- Established timezone and handoff time storage patterns for rotation configuration
- Generated fresh migration baseline including all Phase 1-3 schemas
- Set up shift override workflow with approval status tracking

## Task Commits

Each task was committed atomically:

1. **Task 1: Create schedules schema file** - `3bef4ff` (feat)
2. **Task 2: Integrate schema and generate migration** - `8ae60ce` (feat)

**Plan metadata:** (separate commit below)

## Files Created/Modified
- `src/server/db/schema/schedules.ts` - Four tables: schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides with relations
- `src/server/db/index.ts` - Already integrated schedulesSchema in previous execution
- `drizzle/0000_silky_grey_gargoyle.sql` - Fresh migration baseline with all schemas

## Decisions Made

**Store timezone as IANA string:** Using `varchar(100)` to store timezone like "America/New_York" enables proper DST handling when calculating rotation handoffs.

**Store handoff time as local time string:** Using `varchar(8)` with format "HH:MM:SS" for handoff time in the schedule's timezone. This decouples rotation time from UTC offsets and handles DST transitions correctly.

**No cascade delete on override team references:** Override records preserve `originalTeamId` and `replacementTeamId` even if teams are deleted - maintains audit trail of who was supposed to be on call.

**Unique constraint on (layerId, orderIndex):** Prevents duplicate rotation positions in a layer, enforcing clean rotation sequences.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Regenerated migration baseline**
- **Found during:** Task 2 (Generate migration)
- **Issue:** Stale migration file from initial project setup was out of sync with current schema. Database was updated via `pnpm db:push` in Phase 2, creating a mismatch between migration history and actual schema state. Drizzle-kit couldn't reconcile differences.
- **Fix:** Deleted `drizzle/` directory and regenerated fresh migration baseline containing all current schemas (better-auth, alerts, integrations, notifications, preferences, schedules, teams)
- **Files modified:** drizzle/0000_silky_grey_gargoyle.sql, drizzle/meta/_journal.json, drizzle/meta/0000_snapshot.json
- **Verification:** Migration generated successfully, includes all 4 schedule tables with proper foreign keys and indexes
- **Committed in:** 8ae60ce (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking issue)
**Impact on plan:** Auto-fix necessary to unblock migration generation. Created clean migration baseline for future schema changes.

## Issues Encountered

**Schema integration already completed:** The `src/server/db/index.ts` file was already modified in a previous execution (commit 3c162e4) to include both `preferencesSchema` and `schedulesSchema`. This appears to be from plan 03-02 running before 03-01. Task 2 proceeded with just the migration generation.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for next phase:**
- Schedule schema complete with all required tables
- Migration file generated (user will apply with `pnpm db:push` or migration runner)
- Relations defined for linking schedules to organizations and teams
- Override workflow structure ready for policy routing implementation

**No blockers:**
- Schema follows established patterns from Phase 1 and 2
- All foreign keys and indexes properly defined
- Timezone and handoff time patterns clear for schedule calculation logic

---
*Phase: 03-schedules-user-preferences*
*Completed: 2026-01-28*
