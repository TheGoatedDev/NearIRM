---
phase: 24-integration-advanced-tests
plan: 03
subsystem: e2e-testing
tags: [escalation, timing, acknowledgment, async-testing]
dependency_graph:
  requires: [phase-24-01, escalation-worker, alert-worker, policy-matching]
  provides: [escalation-helpers, escalation-timing-tests, escalation-halt-tests]
  affects: [escalation-verification, integration-test-coverage]
tech_stack:
  added: [escalation-test-utilities]
  patterns: [delayed-job-testing, real-time-polling, multi-step-escalation-verification]
key_files:
  created:
    - e2e/utils/escalation-helpers.ts
    - e2e/tests/dashboard/escalations/escalation-timing.spec.ts
    - e2e/tests/dashboard/escalations/escalation-halt.spec.ts
  modified:
    - src/lib/policies/suppression.ts (bug fix: isAlertSuppressed)
decisions:
  - id: real-timeout-testing
    decision: Use real 1-minute timeouts for BullMQ delayed job testing instead of clock manipulation
    rationale: Playwright Clock API only affects browser, not Node.js workers. Real timeouts required for true async verification
    alternatives: [Mock time in workers, Test synchronous execution only]
  - id: position-zero-policies
    decision: Create test policies with position 0 to ensure first-match-wins behavior
    rationale: Policy matching uses position ASC ordering. Position 0 guarantees test policy matches before any others
    alternatives: [Delete existing policies, Use very negative position values]
  - id: suppression-bug-fix
    decision: Fix isAlertSuppressed to use != null (loose equality) instead of !== null (strict)
    rationale: Drizzle findFirst returns undefined (not null) when no match found. undefined !== null evaluates to true, causing all alerts to be silently suppressed.
    alternatives: [Use !!activeWindow, Use activeWindow !== undefined]
metrics:
  duration_minutes: 12
  tasks_completed: 2
  tests_added: 4
  files_created: 3
  files_modified: 1
  lines_added: 394
  commits: 3
  completed: 2026-02-09
---

# Phase 24 Plan 03: Escalation Timing & Halt Tests Summary

Escalation test infrastructure created with helpers and E2E test specs for timing progression and acknowledgment halt verification. All 4 tests passing after fixing a suppression bug in production code.

## Objective Achieved

Created escalation helper utilities and comprehensive E2E test specs validating escalation step timing and acknowledgment halt behavior. Found and fixed a production bug in `isAlertSuppressed` that was silently suppressing all alerts. All 4 escalation tests now pass.

## Tasks Completed

### Task 1: Create escalation helper utilities (Commit: fa40586)

**What was built:**
- Created `e2e/utils/escalation-helpers.ts` with 4 helper functions:
  - `createEscalationPolicy(orgId, teamId, steps)` - Creates notification policy with escalation steps directly in database
  - `waitForEscalationStep(alertId, expectedStepNumber, options?)` - Polls until currentStepNumber matches expected value (30s timeout)
  - `waitForEscalationStatus(alertId, expectedStatus, options?)` - Polls until escalationStatus matches expected value (15s timeout)
  - `countNotificationDeliveries(alertId)` - Returns count of notification delivery records for an alert

**Implementation details:**
- Uses `createId()` (CUID2) for policy and step IDs to match varchar(24) schema fields
- Policy configured with `position: 0` to ensure first-match-wins behavior
- Matching rules set to `{ severity: ["critical"] }` for test case consistency
- Post-insert verification queries ensure policy and steps committed before returning
- Uses `pollDatabase` from job-helpers for consistent async verification patterns

### Task 2: Create escalation timing and halt E2E test specs (Commit: a731a7c)

**What was built:**
- Created `escalation-timing.spec.ts` with 2 tests:
  1. "escalation step 1 executes immediately when alert matches policy" - Verifies step 1 fires during alert ingestion (577ms)
  2. "escalation progresses to step 2 after timeout" - Verifies step 2 fires after 60-second BullMQ delay (1.0m)
- Created `escalation-halt.spec.ts` with 2 tests:
  1. "acknowledging alert stops escalation and sets status to acknowledged" - Verifies UI acknowledgment updates escalation status
  2. "no further escalation steps execute after acknowledgment" - Verifies no step 2 execution after acknowledgment (75s wait, 1.3m)

### Bug Fix: isAlertSuppressed (Commit: 373439b)

**Root cause:** `isAlertSuppressed` in `src/lib/policies/suppression.ts` used `return activeWindow !== null` (strict inequality). Drizzle's `findFirst` returns `undefined` when no match is found. Since `undefined !== null` is `true` in JavaScript, the function always returned `true`, silently suppressing all alerts and preventing escalation from ever starting.

**Fix:** Changed to `return activeWindow != null` (loose inequality) which correctly handles both `null` and `undefined`. Every other `findFirst` usage in the codebase uses falsy checks (`if (!result)`) which handle both — this was the only instance using strict null comparison.

## Verification Results

**Test execution:** 4/4 tests passing (1.7 minutes total)

```
✓ escalation step 1 executes immediately when alert matches policy (577ms)
✓ escalation progresses to step 2 after timeout (1.0m)
✓ acknowledging alert stops escalation and sets status to acknowledged
✓ no further escalation steps execute after acknowledgment (1.3m)
```

**Webhook and isolation tests:** 12/12 still passing (no regressions from suppression fix)

## Success Criteria Met

- [x] All 4 escalation E2E tests pass
- [x] Step 1 verification completes within 15 seconds (577ms actual)
- [x] Step 2 verification completes within 90 seconds (60s actual)
- [x] Acknowledgment halt verified by confirming no new notifications after 75-second wait

## Self-Check: PASSED
