---
phase: quick-28
plan: 01
subsystem: integrations
tags: [tRPC, BullMQ, webhooks, integrations, testing]

# Dependency graph
requires:
  - phase: alert-processing
    provides: alertIngestionQueue for direct test alert enqueuing
  - phase: integrations-router
    provides: existing integration CRUD operations
provides:
  - Test webhook functionality for integration cards
  - sendTest tRPC mutation with severity selection
  - Direct BullMQ enqueue pattern (bypasses HTTP auth)
affects: [integration-management, alert-testing, e2e-testing]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Direct BullMQ enqueue from tRPC mutation for testing
    - Type-appropriate test payload generation per integration type
    - Popover UI pattern for contextual actions

key-files:
  created: []
  modified:
    - src/server/api/routers/integrations.ts
    - src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx

key-decisions:
  - "Direct BullMQ enqueue instead of HTTP webhook call (avoids needing raw API key)"
  - "Test payloads match production schemas for generic/grafana/signoz types"
  - "Default to critical severity with dropdown for user selection"

patterns-established:
  - "Test button with Popover + severity selector UI pattern"
  - "Direct queue enqueue for internal testing (bypasses webhook auth)"

# Metrics
duration: 2min
completed: 2026-02-11
---

# Quick Task 28: Test Webhook Button with Severity Selection

**Direct BullMQ test alert enqueuing via tRPC mutation with severity selector popover on integration cards**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-11T19:09:02Z
- **Completed:** 2026-02-11T19:11:03Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments

- Test button on integration cards with FlaskConical icon and popover UI
- sendTest tRPC mutation enqueues type-appropriate test alerts directly to BullMQ
- Severity selector dropdown (critical/high/medium/low/info) with critical default
- Success/error feedback via toast notifications

## Task Commits

Each task was committed atomically:

1. **Task 1: Add sendTest mutation to integrations router** - `b941158` (feat)
2. **Task 2: Replace placeholder test button with severity-selector popover** - `6397739` (feat)

## Files Created/Modified

- `src/server/api/routers/integrations.ts` - Added sendTest mutation with orgGuardWithSubscription, verifies integration ownership and isEnabled status, builds type-appropriate test payloads (generic/grafana/signoz), enqueues to alertIngestionQueue
- `src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx` - Replaced placeholder Test button with Popover containing severity Select and Send button, added sendTest mutation hook with success/error toasts

## Decisions Made

**1. Direct BullMQ enqueue instead of HTTP webhook call**
- **Rationale:** API keys are hashed and not retrievable, so internal testing uses direct queue access (same as webhook routes do after auth). This bypasses the need for the raw key while still testing the full alert processing pipeline.

**2. Type-appropriate test payload generation**
- **Rationale:** Each integration type (generic/grafana/signoz) has different webhook schemas. The sendTest mutation builds payloads matching production format to ensure realistic pipeline testing.

**3. Default to critical severity**
- **Rationale:** Most urgent severity as default ensures users test the highest-priority alert path. Dropdown allows testing other severity levels for policy routing verification.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Test webhook functionality ready for user verification
- Integration cards now support end-to-end pipeline testing
- Future: Could add E2E tests for test webhook flow

## Self-Check: PASSED

All files and commits verified:
- ✓ src/server/api/routers/integrations.ts
- ✓ src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
- ✓ Commit b941158 (Task 1)
- ✓ Commit 6397739 (Task 2)

---
*Phase: quick-28*
*Completed: 2026-02-11*
