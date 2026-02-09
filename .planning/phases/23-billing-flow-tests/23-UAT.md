---
status: diagnosed
phase: 23-billing-flow-tests
source: 23-01-SUMMARY.md, 23-02-SUMMARY.md, 23-03-SUMMARY.md, 23-04-SUMMARY.md
started: 2026-02-09T13:00:00Z
updated: 2026-02-09T15:00:00Z
---

## Current Test

[testing complete]

## Tests

### 1. Trial Flow Tests Execute
expected: Running trial-flow.spec.ts completes with all 3 tests passing (trial banner, subscribe button, active status)
result: issue
reported: "All 3 tests failed. tRPC billing mock interception not working — mocked responses not reaching components."
severity: blocker

### 2. Subscription Banner Tests Execute
expected: Running subscription-banner.spec.ts completes with all 4 tests passing (trial banner on pages, active hides banner, canceled shows ending, expired shows read-only)
result: issue
reported: "3 of 4 failed. tRPC billing query mocks not intercepting correctly so billing state not reflected in UI. Active-hides-banner is a false positive — passes because unmocked data also results in no banner."
severity: blocker

### 3. Plan Selection Tests Execute
expected: Running plan-selection.spec.ts completes with all 4 tests passing ($29/month default, $290/year toggle, active plan badge, canceled resubscribe)
result: issue
reported: "All 4 failed. PlanSelectionCard not rendering due to tRPC mock interception issue. Test 4 also blocked by missing periodEnd prop."
severity: blocker

### 4. Checkout Flow Tests Execute
expected: Running checkout-flow.spec.ts completes with all 4 tests passing (monthly checkout redirect, yearly checkout redirect, loading state, webhook confirmation)
result: issue
reported: "All 4 failed. BetterAuth checkout endpoint mock intercepts wrong URL pattern (**/api/auth/polar/checkout* vs actual /api/auth/checkout). Also depends on tRPC mocks working for Subscribe button to render."
severity: blocker

### 5. Plan Change & Cancellation Tests Execute
expected: Running plan-change.spec.ts completes with all 6 tests passing (plan change dialog, confirm opens portal, keep current plan, cancel dialog, cancel opens portal, webhook confirmation)
result: issue
reported: "5 of 6 failed. Test 1 passes (proves tRPC mocks CAN work). Portal mock intercepts wrong URL (**/api/auth/polar/customer/portal* vs /api/auth/customer/portal). Cancel dialog tests fail due to tRPC mock inconsistency."
severity: blocker

### 6. Role-Based Access Tests Execute
expected: Running role-based-access.spec.ts completes with all 3 tests passing (non-owner sees plan info, non-owner has no management buttons, non-owner sees expired with admin prompt)
result: pass

## Summary

total: 6
passed: 1
issues: 5
pending: 0
skipped: 0

## Gaps

- truth: "Trial flow tests pass — trial banner, subscribe button, and active subscription status render correctly"
  status: failed
  reason: "User reported: All 3 tests failed. tRPC billing mock interception not working — mocked responses not reaching components."
  severity: blocker
  test: 1
  root_cause: "tRPC batch-stream mixed-batch path in route-helpers.ts: when GET batch contains both mocked (billing.getStatus, billing.getOwnerStatus) and unmocked procedures (teams.listOrgMembers, integrations.list, alert.list), the mixed-batch handler calls route.fetch() for real data, then replaces mocked entries in the head. But subsequent JSONL chunk lines from the real response contain the server's actual billing data (subscription: null), which the client's decode() processes AFTER the head, overwriting the mocked inline data."
  artifacts:
    - path: "e2e/utils/route-helpers.ts"
      issue: "Lines 93-191: mixed-batch path preserves real server chunk lines that overwrite mocked head entries"
    - path: "e2e/tests/dashboard/billing/trial-flow.spec.ts"
      issue: "All 3 tests fail — billing UI doesn't reflect mocked state"
  missing:
    - "Fix mixed-batch JSONL response to also replace/remove chunk lines for mocked procedures, or use a different mocking strategy that prevents real data from overwriting mocked data"

- truth: "Subscription banner tests pass — trial/canceled/expired banners display on dashboard pages"
  status: failed
  reason: "User reported: 3 of 4 failed. Test 2 (active hides banner) is a false positive — passes because unmocked bypass data also results in no banner."
  severity: blocker
  test: 2
  root_cause: "Same tRPC mixed-batch chunk overwrite issue as Gap 1. Additionally, subscription-banner tests only mock billing.getStatus and billing.syncSubscription (not getOwnerStatus), but the settings page queries getOwnerStatus for owners, creating a mixed batch where mocked entries get overwritten by real chunk data."
  artifacts:
    - path: "e2e/utils/route-helpers.ts"
      issue: "Lines 93-191: mixed-batch path chunk overwrite"
    - path: "e2e/tests/dashboard/billing/subscription-banner.spec.ts"
      issue: "3/4 tests fail, 1 false positive pass"
    - path: "src/app/(dashboard)/_components/subscription-banner.tsx"
      issue: "Lines 18-54: queries billing.getStatus, fires syncSubscription for owners"
  missing:
    - "Fix mixed-batch JSONL chunk handling to prevent real data overwriting mocked entries"

- truth: "Plan selection tests pass — pricing display, toggle, current plan badge, resubscribe button all work"
  status: failed
  reason: "User reported: All 4 failed. PlanSelectionCard not rendering due to tRPC mock interception issue. Test 4 also has secondary issue."
  severity: blocker
  test: 3
  root_cause: "Tests 1-3: Same tRPC mixed-batch chunk overwrite as Gap 1. Test 4: Additionally, settings/page.tsx does NOT pass periodEnd prop to PlanSelectionCard, so the '{isCanceled && periodEnd && (...)}' guard in plan-selection-card.tsx line 186 always evaluates to false, preventing 'Subscription ending' text and Resubscribe button from rendering."
  artifacts:
    - path: "e2e/utils/route-helpers.ts"
      issue: "Mixed-batch chunk overwrite"
    - path: "src/app/(dashboard)/dashboard/settings/page.tsx"
      issue: "Lines 279-296: PlanSelectionCard rendered WITHOUT periodEnd prop"
    - path: "src/app/(dashboard)/dashboard/settings/_components/plan-selection-card.tsx"
      issue: "Line 186: periodEnd guard prevents canceled state rendering"
  missing:
    - "Fix tRPC mixed-batch handling"
    - "Add periodEnd={ownerBillingStatus?.subscription?.periodEnd} to PlanSelectionCard props in settings/page.tsx"

- truth: "Checkout flow tests pass — checkout redirects to mock Polar URL, webhook confirmation updates status"
  status: failed
  reason: "User reported: All 4 failed. BetterAuth checkout endpoint mock not intercepting, checkout redirect never happens."
  severity: blocker
  test: 4
  root_cause: "CONFIRMED: Mock URL pattern mismatch. mockSubscriptionCheckout in route-helpers.ts line 209 intercepts '**/api/auth/polar/checkout*' but the Polar BetterAuth plugin registers the endpoint as '/checkout' (not '/polar/checkout'). The client resolves this to '/api/auth/checkout'. The extra '/polar/' segment means the mock never matches. Secondary: tRPC mock issue prevents Subscribe button from rendering."
  artifacts:
    - path: "e2e/utils/route-helpers.ts"
      issue: "Line 209: wrong URL pattern '**/api/auth/polar/checkout*' — should be '**/api/auth/checkout*'"
    - path: "node_modules/@polar-sh/better-auth/dist/index.js"
      issue: "Line 390-391: endpoint path is '/checkout', plugin id 'polar' is NOT a URL prefix"
    - path: "node_modules/better-auth/dist/client/proxy.mjs"
      issue: "Line 30: client resolves to '/api/auth/checkout'"
    - path: "e2e/tests/dashboard/billing/checkout-flow.spec.ts"
      issue: "Line 111: inline delayed mock also uses wrong pattern"
  missing:
    - "Fix mockSubscriptionCheckout pattern from '**/api/auth/polar/checkout*' to '**/api/auth/checkout*'"
    - "Fix inline mock at checkout-flow.spec.ts line 111"
    - "Fix tRPC mixed-batch handling so Subscribe button renders"

- truth: "Plan change and cancellation tests pass — dialogs open, portal launches, webhook confirmation works"
  status: failed
  reason: "User reported: 5 of 6 failed. Test 1 passes proving tRPC mocks CAN work. Portal popup never fires, cancel dialog can't find expected text."
  severity: blocker
  test: 5
  root_cause: "CONFIRMED (tests 2,5,6): Mock URL pattern mismatch. mockCustomerPortal in route-helpers.ts line 227 intercepts '**/api/auth/polar/customer/portal*' but actual URL is '/api/auth/customer/portal'. Tests 3,4: tRPC mixed-batch chunk overwrite prevents dialog from opening / cancel state from rendering."
  artifacts:
    - path: "e2e/utils/route-helpers.ts"
      issue: "Line 227: wrong URL pattern '**/api/auth/polar/customer/portal*' — should be '**/api/auth/customer/portal*'"
    - path: "node_modules/@polar-sh/better-auth/dist/index.js"
      issue: "Line 136: portal endpoint path is '/customer/portal'"
    - path: "e2e/tests/dashboard/billing/plan-change.spec.ts"
      issue: "Tests 2,5,6 depend on portal mock; tests 3,4 depend on tRPC mocks"
  missing:
    - "Fix mockCustomerPortal pattern from '**/api/auth/polar/customer/portal*' to '**/api/auth/customer/portal*'"
    - "Fix tRPC mixed-batch handling for tests 3,4"
