---
phase: 04-notification-policies
plan: 05
subsystem: integration
tags: [bullmq, alert-worker, escalation-worker, policy-routing]

# Dependency graph
requires:
  - phase: 04-04
    provides: Escalation engine with BullMQ delayed jobs and executeEscalationStep
  - phase: 04-02
    provides: Policy matching and suppression logic
  - phase: 02-03
    provides: Alert worker with deduplication and ingestion
provides:
  - Alert worker integrated with policy engine
  - Worker script starts both alert and escalation workers
  - Automatic policy routing for new firing alerts
  - Suppression window enforcement at ingestion time
affects: [05-delivery, frontend, testing]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Alert routing happens after creation but within same process (no additional queue)
    - Graceful error handling - routing failures don't break alert creation
    - Suppressed alerts get escalation record with status="suppressed"

key-files:
  created: []
  modified:
    - src/server/alerts/worker.ts
    - src/server/db/schema/policies.ts
    - scripts/start-worker.ts

key-decisions:
  - "Alert routing happens after transaction commits (ensures alert exists before routing)"
  - "Only NEW firing alerts trigger routing (deduplicated=false, state=firing)"
  - "Suppression check before policy matching (organization-wide suppression blocks all alerts)"
  - "Nullable policyId for suppressed alerts (no policy matched when suppressed)"

patterns-established:
  - "routeAlertToPolicy function encapsulates routing logic with error handling"
  - "logAlertAudit standalone helper for audit logging outside transactions"
  - "Worker shutdown handles multiple workers with Promise.all"

# Metrics
duration: 3min
completed: 2026-01-29
---

# Phase 4 Plan 5: Alert Worker Policy Integration Summary

**Alert worker automatically routes new firing alerts through policy matching, suppression checking, and escalation startup with graceful error handling**

## Performance

- **Duration:** 3 min 15 sec
- **Started:** 2026-01-29T12:28:23Z
- **Completed:** 2026-01-29T12:31:38Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- Alert worker triggers policy routing for all new firing alerts
- Suppressed alerts recorded with escalation status tracking
- Worker script starts both alert ingestion and escalation workers
- Complete Phase 4 verification passed (typecheck, build, schema, API)

## Task Commits

Each task was committed atomically:

1. **Task 1: Integrate policy routing into alert worker** - `e10be9d` (feat)
2. **Task 2: Update worker script to start both workers** - `79f42ab` (feat)
3. **Task 3: Phase verification** - (verification only, no commit)

**Plan metadata:** _pending_ (docs: complete plan)

## Files Created/Modified
- `src/server/alerts/worker.ts` - Added routeAlertToPolicy function, imports for policy engine, call to routing after new alert creation
- `src/server/db/schema/policies.ts` - Made alertEscalations.policyId nullable for suppressed alerts
- `scripts/start-worker.ts` - Added escalation worker startup alongside alert worker

## Decisions Made

**Alert routing happens after transaction commits**
- Ensures alert exists before routing begins
- Routing errors don't rollback alert creation
- Graceful degradation pattern

**Only NEW firing alerts trigger routing**
- Deduplicated alerts skip routing (already routed on first occurrence)
- Resolved alerts skip routing (no escalation needed)
- Filter: deduplicated=false AND state=firing

**Suppression check before policy matching**
- Organization-wide suppression blocks all alerts
- Suppressed alerts get escalation record with status="suppressed"
- No policy matching needed when suppressed

**Nullable policyId for suppressed alerts**
- Suppressed alerts have no matched policy (suppressed before matching)
- Schema fix: removed notNull() from alertEscalations.policyId
- Enables tracking suppression in escalation records

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed alertEscalations.policyId nullable constraint**
- **Found during:** Task 1 (Alert worker integration)
- **Issue:** TypeScript error - policyId was notNull() but needed to store null for suppressed alerts
- **Fix:** Removed notNull() constraint from alertEscalations.policyId in schema
- **Files modified:** src/server/db/schema/policies.ts
- **Verification:** Typecheck passed, suppressed alerts can store null policyId
- **Committed in:** e10be9d (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Schema bug fix required for correct suppression handling. No scope creep.

## Issues Encountered
None

## Next Phase Readiness

**Phase 4 Complete and Verified:**
- ✅ All 12 API procedures working (list, create, update, delete, reorder, setActive, createDefaultPolicy, updateSteps, listSuppressionWindows, createSuppressionWindow, deleteSuppressionWindow)
- ✅ All lib/policies exports verified (findMatchingPolicy, evaluateMatchingRules, isAlertSuppressed, getActiveSuppressionWindows, startEscalation, executeEscalationStep, resolveEscalationTarget)
- ✅ Database schema verified (4 tables: notification_policy, policy_escalation_step, alert_escalation, suppression_window)
- ✅ Build passes (3.5s)
- ✅ Typecheck passes
- ✅ Worker integration complete

**Ready for Phase 5: Delivery Pipeline**
- Alert ingestion → policy matching → escalation startup flow complete
- Next: Build notification delivery system that reads from alert escalations
- Escalation worker will trigger notifications via Phase 5 delivery pipeline

**No blockers.** Phase 4 objectives fully met:
1. ✓ User can create notification policy with matching rules
2. ✓ User can define policy steps with escalation
3. ✓ Policy step can target team/schedule/user
4. ✓ User can configure timeout duration
5. ✓ Policy classifies notification tier (standard/important/critical)
6. ✓ User can create suppression rule
7. ✓ Alerts automatically route through policies and start escalation

---
*Phase: 04-notification-policies*
*Completed: 2026-01-29*
