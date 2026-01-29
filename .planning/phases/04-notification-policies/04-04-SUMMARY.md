---
phase: 04-notification-policies
plan: 04
subsystem: notification-routing
tags: [bullmq, escalation, notification-routing, delayed-jobs, redis]

# Dependency graph
requires:
  - phase: 04-02
    provides: Policy matching and suppression logic
  - phase: 04-03
    provides: Policies tRPC router for policy and step management
  - phase: 03-04
    provides: Schedule resolution algorithm (getCurrentOnCallTeam)
  - phase: 03-06
    provides: User notification preferences resolver
  - phase: 01-01
    provides: BullMQ queue infrastructure
provides:
  - Escalation execution engine with step-by-step routing
  - BullMQ worker for processing escalation timeout jobs
  - Target resolution for teams, schedules, and users
  - Delayed job scheduling for escalation timeouts
affects: [04-05, notification-delivery, alert-workflow]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - BullMQ delayed jobs for escalation step timeouts
    - Race condition defense via escalation status check
    - Dynamic schedule resolution at escalation time
    - Preference resolution per user per notification tier

key-files:
  created:
    - src/lib/policies/escalation.ts
    - src/server/queue/workers/escalation.ts
  modified:
    - src/lib/policies/index.ts

key-decisions:
  - "Race condition defense: check escalation status before step execution"
  - "Schedule targets resolved dynamically via getCurrentOnCallTeam"
  - "BullMQ jobId pattern: `{escalationId}_step_{stepNumber}` for deduplication"
  - "Escalation marked 'exhausted' when no more steps exist"
  - "Worker concurrency: 10 (higher than alert worker, lighter operations)"

patterns-established:
  - "Escalation flow: start → execute step → queue notifications → schedule next step"
  - "Target resolution returns NotificationTarget array with channel/destination"
  - "Three target types: user (direct), team (all members), schedule (current on-call)"

# Metrics
duration: 2min
completed: 2026-01-29
---

# Phase 4 Plan 4: Escalation Engine Summary

**BullMQ-powered escalation engine with delayed jobs, dynamic schedule resolution, and race condition defense**

## Performance

- **Duration:** 2 min
- **Started:** 2026-01-29T12:23:34Z
- **Completed:** 2026-01-29T12:25:34Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- Escalation execution engine routes alerts through policy steps with BullMQ delayed jobs
- Target resolution handles teams, schedules (dynamic on-call), and users
- Race condition defense prevents duplicate notifications after acknowledgment
- Worker processes escalation timeout jobs independently from Next.js

## Task Commits

Each task was committed atomically:

1. **Task 1: Create escalation execution logic** - `bfdb389` (feat)
2. **Task 2: Create escalation worker** - `6a58ebd` (feat)
3. **Task 3: Update barrel exports** - `cc7a65e` (feat)

## Files Created/Modified

- `src/lib/policies/escalation.ts` - Escalation engine with startEscalation, executeEscalationStep, and resolveEscalationTarget
- `src/server/queue/workers/escalation.ts` - BullMQ worker for processing escalation timeout jobs
- `src/lib/policies/index.ts` - Updated barrel exports to include escalation functions and types

## Decisions Made

**Race condition defense pattern:**
- Check escalation status at start of executeEscalationStep
- Return early if status is not "active" (acknowledged/suppressed)
- Prevents notifications after user acknowledgment

**Dynamic schedule resolution:**
- Schedule targets call getCurrentOnCallTeam at escalation time
- Respects real-time on-call rotation and overrides
- Ensures notifications reach current on-call team, not stale data

**BullMQ job scheduling:**
- Delay calculated from step.timeoutMinutes (minutes → milliseconds)
- JobId pattern: `{escalationId}_step_{stepNumber}` for deduplication
- Prevents duplicate delayed jobs for same step

**Exhaustion handling:**
- Escalation marked as "exhausted" when no next step exists
- Final state for completed escalation chains
- No more notifications after exhaustion

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - all imports, types, and dependencies worked as expected.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for Phase 4 Plan 5 (Notification routing engine):**
- Escalation engine complete and ready to be called from alert ingestion
- Integrates with existing queue infrastructure (escalationQueue, notificationQueue)
- Target resolution uses Phase 3 schedule and preference logic
- Worker ready for deployment as separate process

**Architecture notes:**
- Escalation starts when alert fires and policy matches
- Each step schedules delayed job for next step timeout
- Notifications queued via notificationQueue (Phase 5 will implement delivery)
- Schedule resolution happens at escalation time (dynamic on-call)

---
*Phase: 04-notification-policies*
*Completed: 2026-01-29*
