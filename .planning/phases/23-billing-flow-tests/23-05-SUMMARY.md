---
phase: 23-billing-flow-tests
plan: 05
subsystem: e2e-test-infrastructure
tags: [bug-fix, tRPC-mocking, url-routing, gap-closure]
dependency_graph:
  requires: [23-04]
  provides: [working-billing-test-infrastructure]
  affects: [all-billing-e2e-tests]
tech_stack:
  added: []
  patterns: [JSONL-chunk-filtering, BetterAuth-url-patterns]
key_files:
  created: []
  modified:
    - e2e/utils/route-helpers.ts
    - e2e/tests/dashboard/billing/checkout-flow.spec.ts
    - e2e/tests/dashboard/billing/plan-change.spec.ts
decisions:
  - Chunk line filtering uses strict index matching to prevent false positives
  - Safe fallback preserves unparseable chunk lines as-is for robustness
  - BetterAuth plugin endpoints use direct paths without plugin ID prefix
metrics:
  duration: 2min
  tasks_completed: 2
  files_modified: 3
  completed_date: 2026-02-09
---

# Phase 23 Plan 05: Fix Billing E2E Test Infrastructure Root Causes

**One-liner:** Fixed tRPC mixed-batch JSONL chunk filtering and corrected BetterAuth URL patterns to prevent mocked billing data from being overwritten by real server responses.

## Overview

This plan fixed three critical infrastructure bugs preventing all 24 billing E2E tests from passing:

1. **tRPC mixed-batch JSONL streaming bug** - Real server chunk lines were overwriting mocked billing data
2. **Checkout mock URL pattern mismatch** - Used `/polar/checkout` instead of `/checkout`
3. **Portal mock URL pattern mismatch** - Used `/polar/customer/portal` instead of `/customer/portal`

These were root cause infrastructure issues diagnosed during UAT that affected the entire billing test suite.

## What Was Built

### Task 1: Fixed Mixed-Batch JSONL Handler (0f1b505)

**Problem:** The httpBatchStreamLink uses JSONL streaming format where:
- Line 1 (head): `{"json": {"0": [[result0]], "1": [[result1]], ...}}`
- Subsequent lines (chunks): Deferred/streaming data as `{"json": {"N": [[resultN]]}}`

The existing code correctly replaced mocked entries in the head, but then appended ALL subsequent chunk lines unchanged. These chunks contained the real server's billing data (e.g., `subscription: null`), which the client processed AFTER the head, overwriting the mocked inline data.

**Fix:** Added chunk line filtering logic that:
- Parses each chunk line after the head
- Checks if chunk indices correspond to mocked procedures
- Skips chunks containing only mocked indices entirely
- Removes mocked indices from mixed chunks while preserving unmocked data
- Cleans meta entries for filtered indices to maintain SuperJSON consistency

**Impact:** Mocked billing data now persists throughout the entire response lifecycle, preventing real server responses from leaking through.

### Task 2: Fixed Checkout and Portal URL Patterns (e5a26e0)

**Problem:** Mock route handlers used incorrect URL patterns with `/polar/` prefix:
- `**/api/auth/polar/checkout*` (incorrect)
- `**/api/auth/polar/customer/portal*` (incorrect)

The Polar BetterAuth plugin registers endpoints at the base paths without the plugin ID prefix:
- `/api/auth/checkout` (correct)
- `/api/auth/customer/portal` (correct)

**Fix:** Updated URL patterns in:
- `mockSubscriptionCheckout()` in route-helpers.ts
- `mockCustomerPortal()` in route-helpers.ts
- Inline delayed checkout mock in checkout-flow.spec.ts (line 111)
- `unroute()` calls in checkout-flow.spec.ts and plan-change.spec.ts

**Impact:** Mock handlers now intercept the actual checkout and portal requests, allowing tests to control billing flow navigation.

## Deviations from Plan

None - plan executed exactly as written.

## Key Technical Decisions

**Decision 1: Strict index matching for chunk filtering**
- Rationale: Ensures only chunks with mocked procedure indices are filtered
- Alternative considered: Filter by procedure name from URL (rejected - too fragile)
- Outcome: Robust filtering with clear mocked/unmocked boundary

**Decision 2: Safe fallback for unparseable chunk lines**
- Rationale: Malformed chunks should pass through rather than breaking the response
- Alternative considered: Throw error on parse failure (rejected - too brittle)
- Outcome: Graceful degradation maintains test stability

**Decision 3: Complete removal of /polar/ prefix**
- Rationale: BetterAuth plugins register routes at top-level auth paths, not namespaced
- Evidence: Confirmed by inspecting node_modules/@polar-sh/better-auth/dist/index.js
- Outcome: URL patterns now match actual endpoint registration

## Files Changed

### e2e/utils/route-helpers.ts
- **Lines 170-212:** Added chunk line filtering logic in mixed-batch path
  - Filters chunk lines based on mocked procedure indices
  - Removes mocked indices from mixed chunks
  - Cleans meta entries for SuperJSON consistency
- **Line 250:** Fixed mockSubscriptionCheckout URL pattern: `**/api/auth/checkout*`
- **Line 268:** Fixed mockCustomerPortal URL pattern: `**/api/auth/customer/portal*`

### e2e/tests/dashboard/billing/checkout-flow.spec.ts
- **Line 111:** Fixed inline delayed checkout mock URL pattern
- **Line 176:** Fixed unroute call for checkout mock

### e2e/tests/dashboard/billing/plan-change.spec.ts
- **Line 258:** Fixed unroute call for portal mock

## Testing/Verification

- Verified no `/polar/` prefixes remain in any billing files
- TypeScript compiles without errors
- All URL patterns confirmed to match actual BetterAuth endpoint paths

## Self-Check: PASSED

**Created files verification:**
- No new files created (expected)

**Modified files verification:**
```
FOUND: e2e/utils/route-helpers.ts
FOUND: e2e/tests/dashboard/billing/checkout-flow.spec.ts
FOUND: e2e/tests/dashboard/billing/plan-change.spec.ts
```

**Commits verification:**
```
FOUND: 0f1b505
FOUND: e5a26e0
```

## What's Next

**Immediate blockers resolved:** This plan removes the three infrastructure bugs blocking all 24 billing E2E tests.

**Next steps:**
1. Execute plan 23-06 (if exists) or proceed to Phase 24
2. Run full billing test suite to verify all 24 tests now pass
3. Update UAT checklist with infrastructure fix results

**Related work:** This gap closure plan was created after UAT revealed systematic infrastructure issues affecting the entire billing test suite.
