---
phase: 17-organisation-billing-and-plan-management
plan: 02
subsystem: billing-ui
tags: [billing, subscription, ui, banner, role-based, trial, dashboard]

# Dependency graph
requires:
  - phase: 17-01
    provides: Billing tRPC router, getStatus, getOwnerStatus endpoints, owner guard
provides:
  - Global subscription banner visible on all dashboard pages
  - Role-aware organization settings with plan selection for owners
  - Non-owner view shows status only with "Ask your admin" messaging
  - Monthly/yearly interval toggle matching PricingToggle pattern
affects: [17-03, 17-04, subscription-ui, billing-awareness]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Global banner in authenticated layout manages its own visibility"
    - "Owner sees full billing controls, non-owner sees status only"
    - "Monthly/yearly toggle with savings badge matches PricingToggle component"
    - "authClient.checkout with organizationId as referenceId"

key-files:
  created:
    - src/app/(dashboard)/_components/subscription-banner.tsx
  modified:
    - src/app/(dashboard)/_components/authenticated-layout-client.tsx
    - src/app/(dashboard)/dashboard/settings/organization/page.tsx

key-decisions:
  - "Global banner shows on all dashboard pages (between header and main content)"
  - "Non-owner CTA is static text 'Ask your admin' with no link (per locked decision)"
  - "PlanSelectionCard shows 'Manage Billing' for active subscriptions"
  - "Replaced authClient.customer.subscriptions.list with tRPC queries for cleaner data flow"

patterns-established:
  - "Global banner: Check org owner role via org.members array + session.user.id"
  - "Banner visibility: Returns null for active subscriptions (normal state)"
  - "Role-aware billing: Separate tRPC queries (getOwnerStatus vs getStatus) based on isOwner check"
  - "Monthly/yearly toggle: Same pattern as marketing PricingToggle with Switch + labels + savings badge"

# Metrics
duration: 6min
completed: 2026-02-07
---

# Phase 17 Plan 02: Trial Countdown UI Summary

**Global subscription banner on all dashboard pages with role-aware billing controls and plan selection for org owners**

## Performance

- **Duration:** 6 min
- **Started:** 2026-02-07T00:36:25Z
- **Completed:** 2026-02-07T00:42:45Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Global SubscriptionBanner visible on ALL dashboard pages (not just settings)
- Trial countdown shows "Trial: X days left" with amber warning banner
- Expired orgs see "read-only mode" warning with red destructive banner
- Canceled subscriptions show period end date with amber banner
- Owner CTA: "Subscribe Now" or "Resubscribe" button linking to settings
- Non-owner CTA: Static text "Ask your organisation admin to subscribe" (no link)
- PlanSelectionCard with monthly/yearly toggle matching existing PricingToggle pattern
- Org settings page fully role-aware: owners see full billing, non-owners see status only
- Non-owners CANNOT access pricing, invoices, or management controls
- Banner manages its own visibility (returns null for active subscriptions)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create global SubscriptionBanner and add to dashboard layout** - `f3935e9` (feat)
2. **Task 2: Create PlanSelectionCard and overhaul org settings with role-aware billing** - `83766b2` (feat)

## Files Created/Modified
- `src/app/(dashboard)/_components/subscription-banner.tsx` - Global subscription awareness banner with trial countdown
- `src/app/(dashboard)/_components/authenticated-layout-client.tsx` - Added SubscriptionBanner between header and main content
- `src/app/(dashboard)/dashboard/settings/organization/page.tsx` - Overhauled with role-based billing views (owner vs non-owner)

## Decisions Made

**1. Global banner placement**
- Renders in authenticated-layout-client between header and main content
- Visible on ALL dashboard pages (dashboard home, settings, alerts, etc.)
- Banner manages its own visibility logic (returns null when not applicable)

**2. Non-owner CTA is static text (no link)**
- Per locked decision: non-owners see "Ask your organisation admin to subscribe"
- NO clickable link or button for non-owners
- Respects the "no billing access for non-owners" requirement

**3. Replaced client-side subscription fetching with tRPC**
- Old: authClient.customer.subscriptions.list in useEffect
- New: api.billing.getStatus or api.billing.getOwnerStatus based on role
- Cleaner data flow, better type safety, consistent with backend patterns

**4. PlanSelectionCard shows "Manage Billing" for active subscriptions**
- Active subscriptions show "Current Plan" badge
- CTA button says "Manage Billing" (opens Polar portal)
- Non-active subscriptions show "Subscribe Now" button

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed variable naming conflict**
- **Found during:** Task 2, organization page refactor
- **Issue:** Variable `billingLoading` declared twice (line 38 useState, line 62 computed value)
- **Fix:** Renamed useState to `portalLoading` (tracks portal opening), kept `billingStatusLoading` (tracks query status)
- **Files modified:** src/app/(dashboard)/dashboard/settings/organization/page.tsx
- **Commit:** 83766b2

**2. [Rule 3 - Blocking] Fixed TypeScript property access on union types**
- **Found during:** Task 2, TypeScript compilation
- **Issue:** `billingStatus` union type (getStatus | getOwnerStatus) caused property access errors
- **Fix:** Use specific types `ownerBillingStatus` and `memberBillingStatus` instead of union
- **Files modified:** src/app/(dashboard)/dashboard/settings/organization/page.tsx
- **Commit:** 83766b2

## Issues Encountered

None

## User Setup Required

None - all UI components render with existing backend from 17-01.

## Next Phase Readiness

**UI complete for subscription awareness:**
- Plan 17-03 can add plan change/cancellation flows
- Plan 17-04 can add read-only mode enforcement
- All org members see subscription status (trial/expired banners)
- Owners have full plan selection and management controls

**Verified:**
- Global banner renders on all dashboard pages (SubscriptionBanner in layout)
- Owner sees full billing controls (PlanSelectionCard, Billing card)
- Non-owner sees status only with "Ask your admin" text
- Monthly/yearly toggle works with authClient.checkout
- TypeScript compilation passes with no errors

**No blockers for subsequent plans.**

## Self-Check: PASSED

All files verified:
- FOUND: src/app/(dashboard)/_components/subscription-banner.tsx
- FOUND: src/app/(dashboard)/_components/authenticated-layout-client.tsx (modified)
- FOUND: src/app/(dashboard)/dashboard/settings/organization/page.tsx (modified)

All commits verified:
- FOUND: f3935e9
- FOUND: 83766b2

---
*Phase: 17-organisation-billing-and-plan-management*
*Completed: 2026-02-07*
