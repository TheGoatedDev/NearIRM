---
phase: 23-billing-flow-tests
plan: 02
subsystem: E2E Testing
tags: [e2e-tests, billing, plan-selection, checkout, playwright]

dependency_graph:
  requires:
    - org-context fixture (authenticated user as owner)
    - route-helpers (mockSubscriptionCheckout)
    - plan-selection-card component
    - pricing constants
  provides:
    - Plan selection UI test coverage
    - Checkout flow test coverage
  affects:
    - Billing integration test suite completeness

tech_stack:
  added: []
  patterns:
    - Playwright page.route() for tRPC billing query mocking
    - BetterAuth checkout API interception
    - Subscription state mocking (trialing, active, canceled)

key_files:
  created:
    - e2e/tests/dashboard/billing/plan-selection.spec.ts (370 lines)
    - e2e/tests/dashboard/billing/checkout-flow.spec.ts (291 lines)
  modified: []

decisions:
  - title: Mocking billing owner status with tRPC query interception
    rationale: PlanSelectionCard relies on billing.getOwnerStatus tRPC query to determine UI state (trialing/active/canceled). Tests mock this at the browser network layer using page.route() to return different subscription states.
    alternatives: Could mock at server tRPC handler level, but page.route() is consistent with existing E2E test patterns.
  - title: Checkout URL interception via mockSubscriptionCheckout helper
    rationale: BetterAuth authClient.checkout() calls /api/auth/polar/checkout and returns { url }. Tests use mockSubscriptionCheckout() to intercept this and return mock checkout URL, then verify window.location.href redirect.
    alternatives: Could test against real Polar sandbox, but mocking is faster and more reliable for E2E.

metrics:
  duration_seconds: 165
  tasks_completed: 2
  files_created: 2
  commits: 2
  tests_added: 7
  completed_date: 2026-02-09
---

# Phase 23 Plan 02: Plan Selection UI and Checkout Flow Tests Summary

Plan selection UI displays monthly/yearly pricing toggle with correct values, and checkout initiation redirects to mocked Polar checkout URL.

## Objective

Test plan selection UI displays correct pricing with monthly/yearly toggle, and checkout initiation redirects to mocked Polar checkout URL. Verifies BILL-03 (plan selection displays monthly/yearly options with correct pricing) and BILL-02 (owner can initiate checkout via mocked Polar) by intercepting billing tRPC queries and BetterAuth checkout SDK calls via page.route().

## Execution Summary

**Status:** Complete
**Duration:** 165 seconds (~3 minutes)
**Tasks:** 2/2 completed

## Tasks Completed

### Task 1: Create plan selection UI E2E tests
**File:** e2e/tests/dashboard/billing/plan-selection.spec.ts
**Commit:** 67eef06

Created comprehensive plan selection UI tests covering four scenarios:

1. **Monthly pricing by default** - Verifies $29/month displayed on initial load with trialing subscription status
2. **Yearly pricing toggle** - Verifies toggle switches to $290/year with "Save 17%" badge
3. **Active subscription badge** - Verifies "Current Plan" badge and "Switch to Yearly" button for active monthly subscription
4. **Canceled subscription UI** - Verifies "Subscription ending" warning and "Resubscribe" button

All tests use page.route() to mock billing.getOwnerStatus, billing.getStatus, and billing.syncSubscription tRPC queries with appropriate subscription states.

### Task 2: Create checkout flow E2E tests
**File:** e2e/tests/dashboard/billing/checkout-flow.spec.ts
**Commit:** 9199d2f

Created checkout flow tests covering three scenarios:

1. **Monthly checkout initiation** - Verifies clicking "Subscribe Now" redirects to mocked Polar checkout URL
2. **Yearly checkout initiation** - Verifies toggling to yearly then clicking "Subscribe Now" redirects correctly
3. **Loading state** - Verifies button text changes to "Loading..." during checkout API request

Tests use mockSubscriptionCheckout() helper to intercept BetterAuth checkout API calls and return mock URLs, then verify window.location.href redirect using page.waitForURL().

## Implementation Details

### Mocking Strategy

**Billing status mocking:**
- `billing.getOwnerStatus` returns subscription state (trialing, active, canceled)
- `billing.getStatus` returns user access level
- `billing.syncSubscription` mocked to prevent external API calls
- All mocked via page.route() with tRPC batched response format: `[{ result: { data: {...} } }]`

**Checkout mocking:**
- BetterAuth checkout endpoint `/api/auth/polar/checkout` mocked to return `{ url: "..." }`
- Tests verify redirect using `page.waitForURL()` with pattern matching

### Test Data

**Pricing values (from src/lib/pricing.ts):**
- Monthly: $29
- Annual: $290
- Savings: 17%

**Subscription states tested:**
- Trialing: 14 days left, shows "Subscribe Now"
- Active: Shows "Current Plan" badge and plan management options
- Canceled: Shows "Subscription ending" warning and "Resubscribe" button

## Deviations from Plan

None - plan executed exactly as written.

## Test Coverage

**Plan Selection Tests (4 tests):**
- ✓ Monthly pricing display
- ✓ Yearly pricing toggle with savings
- ✓ Active subscription UI
- ✓ Canceled subscription UI

**Checkout Flow Tests (3 tests):**
- ✓ Monthly checkout redirect
- ✓ Yearly checkout redirect
- ✓ Loading state during request

**Total: 7 E2E tests added**

## Verification

- [x] Both spec files created under `e2e/tests/dashboard/billing/`
- [x] Plan selection tests verify $29/month default, $290/year after toggle, 17% savings badge
- [x] Checkout tests verify redirect to mock checkout URL via page.route() interception
- [x] Active subscription shows "Current Plan" badge and plan change button
- [x] Canceled subscription shows "Resubscribe" button
- [x] Loading state shown during checkout request
- [x] TypeScript syntax is correct (library type errors unrelated to test code)
- [x] All commits follow atomic task pattern

## Next Steps

Proceed to 23-03-PLAN.md for billing portal and subscription management E2E tests.

## Self-Check: PASSED

### Created Files Verification

```bash
[ -f "e2e/tests/dashboard/billing/plan-selection.spec.ts" ] && echo "FOUND"
[ -f "e2e/tests/dashboard/billing/checkout-flow.spec.ts" ] && echo "FOUND"
```

**Result:**
- ✓ plan-selection.spec.ts exists (370 lines)
- ✓ checkout-flow.spec.ts exists (291 lines)

### Commits Verification

```bash
git log --oneline --all | grep -E "67eef06|9199d2f"
```

**Result:**
- ✓ 67eef06: test(23-02): add plan selection UI E2E tests
- ✓ 9199d2f: test(23-02): add checkout flow E2E tests

All claims verified successfully.
