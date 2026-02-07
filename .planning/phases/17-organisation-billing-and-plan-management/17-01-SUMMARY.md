---
phase: 17-organisation-billing-and-plan-management
plan: 01
subsystem: billing
tags: [billing, subscription, trpc, better-auth, polar, trial, organization]

# Dependency graph
requires:
  - phase: 16-polar-payment-integration
    provides: Polar plugin, subscription schema, webhook handling
provides:
  - Automatic 14-day trial subscription on org creation
  - Owner-only billing guard middleware
  - Billing tRPC router with status queries and management endpoints
  - Subscription status helpers with canceled-with-access logic
  - Centralized billing configuration
affects: [17-02, 17-03, 17-04, billing-ui, subscription-management]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Owner-only guards extend orgGuard with role checks"
    - "Trial subscriptions auto-created in afterCreateOrganization hook"
    - "Canceled subscriptions with remaining period grant access"
    - "BYPASS_SUBSCRIPTION_CHECK for development/self-hosted"

key-files:
  created:
    - src/lib/billing-config.ts
    - src/server/api/routers/billing.ts
  modified:
    - src/server/api/routers/org-guard.ts
    - src/server/better-auth/config.ts
    - src/server/api/utils/subscription-helpers.ts
    - src/server/api/root.ts

key-decisions:
  - "14-day trial auto-starts on org creation (no manual initiation required)"
  - "Owner guard checks membership.role=owner (forbids non-owners)"
  - "Canceled subscriptions with periodEnd in future still grant access"
  - "Checkout and cancelSubscription endpoints are validation-only (client-side handles actual operations)"

patterns-established:
  - "orgOwnerGuard: extends orgGuard with role=owner check for billing management"
  - "getSubscriptionStatus: returns isCanceled, cancelAtPeriodEnd, planName for UI display"
  - "BILLING_CONFIG: centralizes trial days, plan name, interval slugs"

# Metrics
duration: 2.4min
completed: 2026-02-07
---

# Phase 17 Plan 01: Backend Billing Foundation Summary

**Automatic 14-day trial subscriptions on org creation with owner-only billing guards and tRPC status/management endpoints**

## Performance

- **Duration:** 2.4 min
- **Started:** 2026-02-07T00:15:37Z
- **Completed:** 2026-02-07T00:18:04Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Trial subscriptions automatically created when organizations are created (14-day, status=trialing)
- Owner-only guard middleware protects billing management endpoints
- Billing tRPC router serves subscription status to any member and full details to owners
- Canceled subscriptions with remaining period still grant access (canceledWithAccess logic)
- BYPASS_SUBSCRIPTION_CHECK development flag works with all new endpoints

## Task Commits

Each task was committed atomically:

1. **Task 1: Create billing config, owner guard, and trial auto-start hook** - `aba0e7d` (feat)
2. **Task 2: Create billing tRPC router and register in app router** - `a04d011` (feat)

## Files Created/Modified
- `src/lib/billing-config.ts` - Centralized billing constants (trial days, plan name, intervals)
- `src/server/api/routers/billing.ts` - Billing tRPC router with getStatus, getOwnerStatus, checkout, cancelSubscription
- `src/server/api/routers/org-guard.ts` - Added orgOwnerGuard middleware that checks role=owner
- `src/server/better-auth/config.ts` - Updated afterCreateOrganization hook to auto-create trial subscription
- `src/server/api/utils/subscription-helpers.ts` - Extended getSubscriptionStatus with isCanceled, cancelAtPeriodEnd, planName, canceledWithAccess logic
- `src/server/api/root.ts` - Registered billing router in app router

## Decisions Made

**1. Auto-start trial on org creation**
- Replaces manual trial initiation flow
- Simplifies onboarding (users don't need to click "start trial")
- Hook inserts subscription record with 14-day trial period immediately after org creation

**2. Owner-only billing guard pattern**
- orgOwnerGuard extends orgGuard with membership.role check
- Non-owners get FORBIDDEN error on billing management endpoints
- Any member can read subscription status via getStatus
- Only owners can access getOwnerStatus, checkout, cancelSubscription

**3. Canceled-with-access logic**
- Canceled subscriptions with periodEnd > now still grant hasAccess=true
- Users retain access until end of billing period
- isCanceled flag lets UI show "will expire" messaging

**4. Validation-only mutation endpoints**
- checkout endpoint validates permissions but actual checkout is client-side (BetterAuth Polar plugin)
- cancelSubscription endpoint validates permissions but actual cancellation is via Polar portal
- Keeps backend lightweight, lets Polar handle payment/subscription lifecycle

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Backend complete for UI plans:**
- Plan 17-02 can query billing.getStatus for trial banners
- Plan 17-03 can use billing.getOwnerStatus for billing page
- Plan 17-04 can call billing.checkout for plan selection

**Verified:**
- Trial subscriptions auto-created (afterCreateOrganization hook with db.insert)
- Owner guard rejects non-owners (membership.role check with FORBIDDEN)
- Billing router registered (billing: billingRouter in app router)
- Canceled-with-access logic exists (canceledWithAccess check in getSubscriptionStatus)
- BYPASS_SUBSCRIPTION_CHECK works (returns mock data with hasAccess=true)

**No blockers for subsequent plans.**

## Self-Check: PASSED

All files verified:
- FOUND: src/lib/billing-config.ts
- FOUND: src/server/api/routers/billing.ts

All commits verified:
- FOUND: aba0e7d
- FOUND: a04d011

---
*Phase: 17-organisation-billing-and-plan-management*
*Completed: 2026-02-07*
