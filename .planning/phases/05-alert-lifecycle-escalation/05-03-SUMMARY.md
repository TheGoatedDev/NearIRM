---
phase: 05-alert-lifecycle-escalation
plan: 03
subsystem: alerts
tags: [bullmq, resolution, auto-resolve, worker, lifecycle, idempotent]

# Dependency graph
requires:
  - phase: 05-01
    provides: resolutionQueue, policy autoResolveTimeoutMinutes configuration
provides:
  - resolveAlert function with idempotent state transitions and source tracking
  - scheduleAutoResolution for delayed auto-resolve job scheduling
  - cancelAutoResolution for removing pending delayed jobs
  - Resolution worker processing auto-resolve jobs with race condition defense
affects: [05-02, 05-04, acknowledgment-flow, external-webhooks, manual-resolution]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Idempotent alert state transitions using ne(alerts.state, 'resolved')"
    - "Resolution source tracking in audit log (auto/manual/external)"
    - "BullMQ job removal for cancelling delayed jobs"
    - "Race condition defense via state check before worker execution"

key-files:
  created:
    - src/server/alerts/resolve.ts
    - src/server/queue/workers/resolution.ts
  modified:
    - scripts/start-worker.ts

key-decisions:
  - "Manual resolution requires comment for audit trail"
  - "Idempotent updates prevent duplicate audit entries (Pitfall 5)"
  - "Auto-resolve uses policy timeout or 60min default"
  - "Resolution worker only processes acknowledged alerts"

patterns-established:
  - "Resolution source tracking: auto (system timeout), manual (user action with comment), external (webhook signal)"
  - "Idempotent state updates: Update WHERE state != 'resolved', check rowsAffected = 0 for already-resolved"
  - "Automatic job cleanup: cancelAutoResolution after resolution from any source"
  - "Worker state validation: Check alert state before executing job (race condition defense)"

# Metrics
duration: 3min
completed: 2026-01-29
---

# Phase 5 Plan 3: Alert Resolution Logic Summary

**Idempotent alert resolution with auto/manual/external sources, BullMQ delayed job scheduling, and resolution worker with race condition defense**

## Performance

- **Duration:** 3 min
- **Started:** 2026-01-29T19:00:51Z
- **Completed:** 2026-01-29T19:03:40Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- Implemented resolveAlert function with idempotent state change (prevents duplicate audit entries)
- Added scheduleAutoResolution for delayed job scheduling with policy-based timeout configuration
- Created resolution worker processing auto-resolve jobs with state verification
- Updated worker startup script to launch all three workers (alert, escalation, resolution)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create resolution logic with idempotent state change** - `09d2a42` (feat)
2. **Task 2: Create resolution worker** - `ce33366` (feat)
3. **Task 3: Update worker script to start resolution worker** - `1f34bf2` (feat)

## Files Created/Modified
- `src/server/alerts/resolve.ts` - Resolution logic handling auto/manual/external sources with idempotent updates and audit logging
- `src/server/queue/workers/resolution.ts` - Resolution worker processing auto-resolve delayed jobs with race condition defense
- `scripts/start-worker.ts` - Updated to start resolution worker alongside alert and escalation workers

## Decisions Made

**1. Manual resolution requires comment enforcement**
- Manual resolution (user action) requires comment parameter
- Returns error if comment missing: `{ success: false, error: "Manual resolution requires a comment" }`
- Enforces audit trail for user actions per CONTEXT.md requirement

**2. Idempotent state updates prevent duplicate audit entries**
- Update query uses `ne(alerts.state, "resolved")` condition
- Check `rowsAffected` to detect if already resolved
- Return `{ success: true, alreadyResolved: true }` for no-ops
- Follows RESEARCH.md Pitfall 5 (Race Condition Defense)

**3. Policy-based auto-resolve timeout with 60min default**
- Read `autoResolveTimeoutMinutes` from policy if available
- Default to 60 minutes if policy or field is null
- Convert to milliseconds for BullMQ delay: `timeoutMinutes * 60 * 1000`

**4. Resolution worker only processes acknowledged alerts**
- State check before resolution: skip if not acknowledged
- Log and skip if already resolved (idempotent)
- Prevents auto-resolving firing alerts or re-resolving resolved alerts

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - all typecheck and build verification passed on first attempt.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Resolution logic complete. Ready for:
- Phase 5 Plan 2: Acknowledgment flow (will import scheduleAutoResolution)
- Phase 5 Plan 4: External resolution webhooks (will import resolveAlert)
- Phase 5 Plan 5: Manual resolution UI endpoints (will import resolveAlert)

**Key functions available:**
- `resolveAlert(alertId, source, options?)` - Idempotent resolution with audit logging
- `scheduleAutoResolution(alertId, policyId, organizationId)` - Schedule delayed job
- `cancelAutoResolution(alertId)` - Remove pending delayed job

**Worker infrastructure:**
- Resolution worker started alongside alert and escalation workers
- Concurrency 5 for parallel job processing
- Graceful shutdown handling all three workers

**Resolution sources:**
- `auto` - System auto-resolve after acknowledgment timeout
- `manual` - User action from UI (requires comment)
- `external` - Resolved webhook from alerting source

---
*Phase: 05-alert-lifecycle-escalation*
*Completed: 2026-01-29*
