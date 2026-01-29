---
phase: 05-alert-lifecycle-escalation
plan: 06
subsystem: alert-lifecycle
tags: [bullmq, re-escalation, acknowledgment-timeout, alert-re-fire, queue-jobs]

# Dependency graph
requires:
  - phase: 05-02
    provides: Acknowledgment flow with stopEscalation and scheduleAutoResolution
  - phase: 05-03
    provides: Resolution logic with cancelAutoResolution
  - phase: 04-04
    provides: Escalation engine with executeEscalationStep and delayed jobs
  - phase: 05-01
    provides: Policy schema with autoResolveTimeoutMinutes and reAckBehavior
provides:
  - Re-escalation scheduling after acknowledgment timeout
  - Re-notification of original acknowledger when timeout exceeded
  - Maximum re-escalation cycle enforcement (default 3 cycles)
  - Alert re-fire handling based on policy reAckBehavior setting
  - Escalation worker support for both escalation-timeout and re-escalation-check jobs
affects: [05-07, frontend-alerts, alert-monitoring]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Re-escalation via delayed BullMQ jobs with cycle tracking"
    - "Policy-based re-fire behavior (clear_on_fire vs keep_acknowledged)"
    - "Multi-job-type worker pattern (job name routing)"

key-files:
  created: []
  modified:
    - src/server/alerts/acknowledge.ts
    - src/lib/policies/escalation.ts
    - src/server/queue/workers/escalation.ts
    - src/server/alerts/worker.ts

key-decisions:
  - "Use autoResolveTimeoutMinutes for re-escalation timeout (same concept as auto-resolve)"
  - "Default re-escalation timeout: 30 minutes if policy doesn't specify"
  - "Default max re-escalation cycles: 3 before marking exhausted"
  - "Re-escalation notifies at important tier (higher than normal escalation)"
  - "Re-fire with clear_on_fire resets escalation to step 0 and restarts"
  - "Re-fire with keep_acknowledged just logs event, no state change"

patterns-established:
  - "Pattern: Queue job with cycle tracking in jobId (re_escalation_{alertId}_cycle_{N})"
  - "Pattern: Worker job.name routing for multiple job types in single queue"
  - "Pattern: Re-fire detection in deduplicateAndInsert when state=firing and existing=acknowledged"

# Metrics
duration: 4.7min
completed: 2026-01-29
---

# Phase 05 Plan 06: Re-Escalation & Re-Fire Summary

**Acknowledgment timeout re-notification with cycle limits and policy-based re-fire handling (clear vs keep acknowledged)**

## Performance

- **Duration:** 4.7 min
- **Started:** 2026-01-29T15:00:26Z
- **Completed:** 2026-01-29T15:05:06Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- Re-escalation scheduling queues delayed check after acknowledgment
- Re-escalation execution notifies original acknowledger and schedules next cycle
- Maximum cycle enforcement marks escalation exhausted after 3 cycles
- Alert re-fire handling respects policy reAckBehavior (clear_on_fire vs keep_acknowledged)
- Escalation worker handles both escalation-timeout and re-escalation-check job types

## Task Commits

Each task was committed atomically:

1. **Task 1: Implement re-escalation scheduling and execution** - `f8f1e3c` (feat)
2. **Task 2: Implement re-escalation job handler in escalation worker** - `403d5fd` (feat)
3. **Task 3: Implement alert re-fire handling** - `9e370f8` (feat)

## Files Created/Modified
- `src/server/alerts/acknowledge.ts` - Added scheduleReEscalation function, called after acknowledgment
- `src/lib/policies/escalation.ts` - Added executeReEscalation function with cycle tracking and max enforcement
- `src/server/queue/workers/escalation.ts` - Updated worker to handle both escalation-timeout and re-escalation-check jobs
- `src/server/alerts/worker.ts` - Added handleAlertRefire function, called when new firing event arrives for acknowledged alert

## Decisions Made

**1. Use autoResolveTimeoutMinutes for re-escalation timeout**
- Same timeout value applies to both auto-resolve and re-escalation
- Simplifies configuration (one timeout setting per policy)
- Default: 30 minutes if policy doesn't specify

**2. Default max re-escalation cycles: 3**
- Prevents infinite re-escalation loops
- After 3 cycles (4 total notifications), mark escalation exhausted
- Balances persistence with avoiding alert fatigue

**3. Re-escalation notifies at important tier**
- Higher urgency than normal escalation steps
- Signals that alert has been acknowledged but not resolved for extended period
- Uses user's important tier channel preference

**4. Re-fire behavior follows policy setting**
- clear_on_fire: Reset to firing, restart escalation from step 0, cancel auto-resolve
- keep_acknowledged: Keep acknowledged state, just log the event
- Default: keep_acknowledged (safer, avoids re-notification spam)

**5. Worker job.name routing pattern**
- Single escalations queue handles multiple job types
- Worker checks job.name to route to correct handler
- Cleaner than separate queues for related functionality

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - implementation followed established patterns from prior phases.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for 05-07 (Integration Testing & Documentation):**
- All alert lifecycle flows complete (acknowledgment, resolution, re-escalation, re-fire)
- Queue-based async operations fully implemented
- Multi-worker system operational (alert, escalation, notification, resolution)
- Audit logging comprehensive across all flows

**Remaining Phase 5 Work:**
- 05-07: Integration testing and documentation
- Phase 5 will be complete after 05-07

**Key capabilities now available:**
- Alerts acknowledged but not resolved trigger re-notification
- Re-escalation cycles prevent alerts from being forgotten
- Re-fire handling respects policy intent (clear vs keep)
- Full lifecycle: ingestion → routing → escalation → acknowledgment → re-escalation → resolution

---
*Phase: 05-alert-lifecycle-escalation*
*Completed: 2026-01-29*
