---
status: testing
phase: 23-billing-flow-tests
source: 23-01-SUMMARY.md, 23-02-SUMMARY.md, 23-03-SUMMARY.md, 23-04-SUMMARY.md
started: 2026-02-09T13:00:00Z
updated: 2026-02-09T13:00:00Z
---

## Current Test

number: 1
name: Trial Flow Tests Execute
expected: |
  Running `npx playwright test e2e/tests/dashboard/billing/trial-flow.spec.ts` completes with all 3 tests passing:
  1. Trial status banner displays on settings page
  2. Subscribe Now button visible during trial
  3. Active subscription shows correct banner
awaiting: user response

## Tests

### 1. Trial Flow Tests Execute
expected: Running `npx playwright test e2e/tests/dashboard/billing/trial-flow.spec.ts` completes with all 3 tests passing (trial banner, subscribe button, active status)
result: [pending]

### 2. Subscription Banner Tests Execute
expected: Running `npx playwright test e2e/tests/dashboard/billing/subscription-banner.spec.ts` completes with all 4 tests passing (trial banner on all 6 pages, active hides banner, canceled shows ending, expired shows read-only)
result: [pending]

### 3. Plan Selection Tests Execute
expected: Running `npx playwright test e2e/tests/dashboard/billing/plan-selection.spec.ts` completes with all 4 tests passing ($29/month default, $290/year toggle, active plan badge, canceled resubscribe)
result: [pending]

### 4. Checkout Flow Tests Execute
expected: Running `npx playwright test e2e/tests/dashboard/billing/checkout-flow.spec.ts` completes with all 4 tests passing (monthly checkout redirect, yearly checkout redirect, loading state, webhook confirmation)
result: [pending]

### 5. Plan Change & Cancellation Tests Execute
expected: Running `npx playwright test e2e/tests/dashboard/billing/plan-change.spec.ts` completes with all 6 tests passing (plan change dialog, confirm opens portal, keep current plan, cancel dialog, cancel opens portal, webhook confirmation)
result: [pending]

### 6. Role-Based Access Tests Execute
expected: Running `npx playwright test e2e/tests/dashboard/billing/role-based-access.spec.ts` completes with all 3 tests passing (non-owner sees plan info, non-owner has no management buttons, non-owner sees expired with admin prompt)
result: [pending]

## Summary

total: 6
passed: 0
issues: 0
pending: 6
skipped: 0

## Gaps

[none yet]
