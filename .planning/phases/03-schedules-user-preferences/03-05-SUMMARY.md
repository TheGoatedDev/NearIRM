---
phase: 03-schedules-user-preferences
plan: 05
subsystem: api
tags: [trpc, schedules, crud, drizzle, transactions, zod]

# Dependency graph
requires:
  - phase: 03-01
    provides: Schedules schema with layers, teams, and overrides tables
  - phase: 01-03
    provides: Teams router patterns and orgGuard middleware
  - phase: 02-05
    provides: orgGuardWithSubscription middleware pattern
provides:
  - Schedules tRPC router with CRUD operations
  - Schedule creation with atomic transaction (schedule + layer + teams)
  - Team rotation management via updateRotation mutation
  - Timezone validation using Intl.supportedValuesOf
  - Handoff time validation with HH:MM:SS format
affects: [03-06, 03-07, 03-08, 04-routing]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Timezone validation with Intl.supportedValuesOf('timeZone')
    - Handoff time regex validation (HH:MM:SS format)
    - Team IDs array validation (1-10 teams)
    - Atomic schedule creation via transaction
    - Team assignment replacement pattern (delete + insert)

key-files:
  created:
    - src/server/api/routers/schedules.ts
  modified:
    - src/server/api/root.ts

key-decisions:
  - "Use Intl.supportedValuesOf for timezone validation instead of hardcoded list"
  - "Weekly rotation length hardcoded to 604800 seconds (7 days) in create mutation"
  - "getCurrentOnCall query returns placeholder error until 03-04 completes"
  - "updateRotation replaces all team assignments atomically (delete old, insert new)"

patterns-established:
  - "Timezone validation: z.string().refine with Intl.supportedValuesOf"
  - "Time format validation: z.string().regex for HH:MM:SS"
  - "Array length validation: z.array().min(1).max(10) for team IDs"
  - "Atomic multi-table creation: transaction with schedule + layer + teams"

# Metrics
duration: 4min
completed: 2026-01-28
---

# Phase 03 Plan 05: Schedules API Summary

**tRPC router with 8 endpoints for schedule management: list, get, getCurrentOnCall (placeholder), create, update, updateRotation, setActive, delete**

## Performance

- **Duration:** 4 min
- **Started:** 2026-01-28T22:26:48Z
- **Completed:** 2026-01-28T22:31:09Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Schedule CRUD operations with full type safety via tRPC
- Atomic schedule creation with transaction (schedule + layer + teams)
- Team rotation management with delete/replace pattern
- Timezone and time format validation at API layer
- Organization scoping with subscription enforcement on mutations

## Task Commits

Each task was committed atomically:

1. **Task 1: Create schedules tRPC router** - `53875fd` (feat)
2. **Task 2: Integrate router into root** - `5952d7b` (feat)

## Files Created/Modified

- `src/server/api/routers/schedules.ts` - Schedules tRPC router with 3 queries and 5 mutations
- `src/server/api/root.ts` - Added schedules router registration

## Decisions Made

**1. Placeholder implementation for getCurrentOnCall**
- Plan depends on 03-04 for schedule resolution logic
- Implemented query endpoint that throws informative error until 03-04 completes
- Rationale: Unblocks API structure without blocking on dependency

**2. Weekly rotation length hardcoded**
- Create mutation sets rotationLengthSeconds to 604800 (7 days)
- Rationale: Phase 1 decision limits scope to weekly rotations only

**3. Timezone validation via Intl.supportedValuesOf**
- Uses browser-native timezone list instead of hardcoded IANA list
- Rationale: Always up-to-date with runtime's supported timezones

**4. updateRotation replaces all teams atomically**
- Deletes all existing team assignments, inserts new with orderIndex
- Uses transaction to ensure atomic replacement
- Rationale: Simpler than diff/patch logic, preserves rotation order integrity

## Deviations from Plan

None - plan executed exactly as written.

Note: getCurrentOnCall query implemented as placeholder due to 03-04 dependency. This is expected behavior per plan specification.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready:**
- API layer complete for schedule management
- All CRUD operations available via api.schedules.*
- Timezone and time validation in place
- Transaction patterns established for atomic operations

**Dependency:**
- getCurrentOnCall requires 03-04 completion for schedule resolution logic
- Once 03-04 completes, replace placeholder with actual implementation

**Next steps:**
- 03-04: Implement schedule resolution algorithm
- 03-06: Schedule overrides API
- 03-07: Preferences API
- 03-08: Integration with routing layer

---
*Phase: 03-schedules-user-preferences*
*Completed: 2026-01-28*
