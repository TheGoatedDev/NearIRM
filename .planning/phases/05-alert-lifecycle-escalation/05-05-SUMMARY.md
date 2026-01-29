---
phase: 05-alert-lifecycle-escalation
plan: 05
subsystem: api
tags: [trpc, next.js, acknowledgment, resolution, webhooks]

# Dependency graph
requires:
  - phase: 05-02
    provides: acknowledgeAlert and acknowledgeAlertByToken functions
  - phase: 05-03
    provides: resolveAlert function and auto-resolution scheduling
  - phase: 05-04
    provides: notification delivery for deep link tokens
provides:
  - tRPC acknowledge and resolve procedures with org membership verification
  - Token-based acknowledgment API route for deep links
  - External resolution handling in alert worker
affects: [frontend-ui, notification-templates]

# Tech tracking
tech-stack:
  added: []
  patterns: [org-membership-verification, token-based-authorization, external-webhook-resolution]

key-files:
  created:
    - src/app/api/alerts/[alertId]/acknowledge/route.ts
  modified:
    - src/server/api/routers/alert.ts
    - src/server/alerts/worker.ts

key-decisions:
  - "Business logic delegation: API endpoints delegate to business layer (acknowledgeAlert, resolveAlert) rather than implementing logic inline"
  - "Token-based auth: Deep link endpoint uses token for authorization instead of session, enabling unauthenticated acknowledgment"
  - "External resolution: Worker calls resolveAlert after transaction to properly stop escalation and cancel auto-resolve jobs"

patterns-established:
  - "API layer pattern: tRPC endpoints verify org membership before delegating to business logic"
  - "Token route pattern: Next.js API routes handle token-based operations with redirect flow"
  - "Worker integration: Alert worker delegates resolution to business layer for consistency"

# Metrics
duration: 2.5min
completed: 2026-01-29
---

# Phase 05 Plan 05: Acknowledgment & Resolution Endpoints Summary

**tRPC and token-based API endpoints exposing alert acknowledgment and resolution with org-scoped authorization and external webhook integration**

## Performance

- **Duration:** 2.5 min
- **Started:** 2026-01-29T15:08:50Z
- **Completed:** 2026-01-29T15:11:24Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- tRPC procedures for authenticated acknowledgment and manual resolution
- Token-based API route for deep link acknowledgment from notifications
- External resolution handling in alert worker with proper escalation cleanup

## Task Commits

Each task was committed atomically:

1. **Task 1: Add acknowledge and resolve procedures to alert router** - `c9b023b` (feat)
2. **Task 2: Create token-based acknowledgment API route** - `33d4b01` (feat)
3. **Task 3: Update alert worker to handle external resolution** - `998c4a2` (feat)

## Files Created/Modified

- `src/server/api/routers/alert.ts` - Added acknowledge and resolve tRPC procedures with org membership verification
- `src/app/api/alerts/[alertId]/acknowledge/route.ts` - Token-based acknowledgment endpoint for deep links
- `src/server/alerts/worker.ts` - External resolution handling via resolveAlert function

## Decisions Made

**1. Business logic delegation**
- API endpoints delegate to business layer (acknowledgeAlert, resolveAlert)
- Rationale: Keeps business logic centralized, API layer focused on auth and validation

**2. Organization membership verification**
- Both tRPC procedures verify user's org membership before allowing action
- Rationale: Prevents cross-org access, consistent with other protected endpoints

**3. Token-based authorization**
- Deep link endpoint uses token for authorization without session requirement
- Rationale: Enables acknowledgment from notification deep links without requiring login first

**4. External resolution integration**
- Worker calls resolveAlert after transaction for external resolved signals
- Rationale: Properly stops escalation and cancels auto-resolve jobs consistently

**5. Redirect flow for token endpoint**
- Success redirects to alert page with acknowledged=true param
- Failure redirects to login with error message and redirect back
- Rationale: Provides clear user feedback and smooth flow for both cases

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

**1. Schema import path correction**
- **Issue:** Initial import used @/server/db/schema/auth which doesn't exist
- **Resolution:** Corrected to @/server/db/schema/better-auth (actual schema location)
- **Impact:** Minor - caught immediately by typecheck

## Next Phase Readiness

**Phase 5 Wave 3 complete:**
- ✅ All acknowledgment and resolution endpoints functional
- ✅ Token-based deep link flow complete
- ✅ External webhook resolution integrated
- ✅ Build and typecheck pass
- ✅ Success criteria met:
  - tRPC acknowledge endpoint works for authenticated users
  - tRPC resolve endpoint requires comment, verifies membership
  - Token-based endpoint handles deep links with redirect flow
  - External resolved webhook calls resolveAlert with proper cleanup

**Ready for:**
- Frontend UI implementation (alert detail pages, action buttons)
- Notification template generation with deep link tokens
- End-to-end testing of alert lifecycle

**No blockers.**

---
*Phase: 05-alert-lifecycle-escalation*
*Completed: 2026-01-29*
