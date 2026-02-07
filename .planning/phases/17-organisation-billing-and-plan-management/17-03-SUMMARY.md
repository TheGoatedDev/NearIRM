---
phase: 17-organisation-billing-and-plan-management
plan: 03
subsystem: billing-ui
tags: [billing, subscription, plan-management, ui, dialog, polar]

# Dependency graph
requires:
  - phase: 17-01
    provides: Billing tRPC router, subscription helpers
  - phase: 16-polar-payment-integration
    provides: Polar customer portal, authClient integration
provides:
  - Plan change confirmation dialog with proration explanation
  - Cancellation warning dialog with read-only mode details
  - Adaptive PlanSelectionCard for all subscription states
  - Full subscription lifecycle UI (trial → active → change/cancel → resubscribe)
affects: [17-04, billing-ui, subscription-management-ui]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Confirmation dialogs before redirecting to Polar portal for state changes"
    - "Adaptive card UI based on subscription status (trialing/active/canceled/expired)"
    - "Dialog success callbacks trigger data refetch for reactive UI updates"

key-files:
  created:
    - src/app/(dashboard)/dashboard/settings/_components/plan-change-dialog.tsx
    - src/app/(dashboard)/dashboard/settings/_components/cancel-subscription-dialog.tsx
  modified:
    - src/app/(dashboard)/dashboard/settings/_components/plan-selection-card.tsx

key-decisions:
  - "Dialogs redirect to Polar portal instead of handling state changes locally (Polar manages proration server-side)"
  - "Plan change dialog explains proration before redirecting (informed consent pattern)"
  - "Cancel dialog uses destructive variant with clear read-only mode warning"
  - "Active subscriptions show Switch to X button instead of toggle (makes change explicit)"

patterns-established:
  - "AlertDialog with proration explanation → portal redirect for plan changes"
  - "Destructive AlertDialog with access-until date → portal redirect for cancellation"
  - "Adaptive card states: active (change/cancel), canceled (resubscribe), trial/expired (subscribe)"

# Metrics
duration: 2.8min
completed: 2026-02-07
---

# Phase 17 Plan 03: Plan Change and Cancellation Flows Summary

**Confirmation dialogs for plan interval switching and subscription cancellation with clear proration and read-only mode warnings**

## Performance

- **Duration:** 2.8 min
- **Started:** 2026-02-07T00:24:15Z
- **Completed:** 2026-02-07T00:27:00Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Plan change dialog explains proration for monthly ↔ yearly switches before redirecting to Polar portal
- Cancellation dialog warns about read-only mode, shows access-until date, uses destructive styling
- PlanSelectionCard adapts UI for all subscription states (trialing, active, canceled, expired, null)
- Active subscriptions show explicit "Switch to Yearly/Monthly" button (not toggle)
- Canceled subscriptions show period end warning + resubscribe CTA
- All state changes redirect to Polar portal (Polar handles proration calculations)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create plan change and cancellation confirmation dialogs** - `11a645c` (feat)
2. **Task 2: Add plan change and cancellation actions to PlanSelectionCard** - `d8a61cd` (feat)

## Files Created/Modified
- `src/app/(dashboard)/dashboard/settings/_components/plan-change-dialog.tsx` - AlertDialog explaining proration before plan interval switch
- `src/app/(dashboard)/dashboard/settings/_components/cancel-subscription-dialog.tsx` - Destructive AlertDialog warning about read-only mode and showing access-until date
- `src/app/(dashboard)/dashboard/settings/_components/plan-selection-card.tsx` - Extended with plan change/cancel actions, adaptive UI for all subscription states

## Decisions Made

**1. Confirmation dialogs before Polar portal redirect**
- User sees explanation locally (proration impact, read-only mode warning)
- Then redirects to Polar portal to complete the action
- Prevents accidental changes while keeping Polar as source of truth for billing operations

**2. Proration explanation in PlanChangeDialog**
- Monthly → Yearly: "You'll receive a prorated credit for your remaining monthly period"
- Yearly → Monthly: "Your payment will be prorated"
- Clear, non-technical language about immediate effect

**3. Destructive styling for CancelSubscriptionDialog**
- Red button with "Cancel Subscription" label
- Clear warning about read-only mode: "view all your data but won't be able to create or modify"
- Shows formatted period end date: "You'll retain full access until [date]"
- Mentions ability to resubscribe anytime

**4. Active subscription shows explicit change button (not toggle)**
- Instead of interval toggle, shows "Switch to Yearly (save X%)" or "Switch to Monthly"
- Makes the change action explicit vs accidental toggle
- Prevents confusion about whether toggle immediately changes subscription

**5. Adaptive card states handle full lifecycle**
- **Active:** Change interval + Manage billing + Cancel link
- **Canceled (with remaining access):** Period end warning + Interval toggle + Resubscribe button
- **Trialing/Expired/Null:** Interval toggle + Subscribe button + Trial messaging
- Covers all possible transitions without cluttering UI

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None

## User Setup Required

None - uses existing Polar integration from Phase 16.

## Next Phase Readiness

**UI components ready for integration:**
- Plan 17-04 can import PlanSelectionCard for billing settings page
- PlanSelectionCard accepts `onSubscriptionChanged` callback for data refetch
- Both dialogs handle success/error states with toast notifications

**Verified:**
- PlanChangeDialog exists with proration explanation (FOUND: plan-change-dialog.tsx)
- CancelSubscriptionDialog exists with read-only warning (FOUND: cancel-subscription-dialog.tsx)
- Both dialogs redirect to Polar portal via authClient.customer.portal
- PlanSelectionCard imports both dialogs and shows adaptive UI
- Active subscriptions show change/cancel actions
- Canceled subscriptions show resubscribe flow
- Trialing shows subscribe prompt

**No blockers for subsequent plans.**

## Self-Check: PASSED

All files verified:
- FOUND: src/app/(dashboard)/dashboard/settings/_components/plan-change-dialog.tsx
- FOUND: src/app/(dashboard)/dashboard/settings/_components/cancel-subscription-dialog.tsx

All commits verified:
- FOUND: 11a645c
- FOUND: d8a61cd

---
*Phase: 17-organisation-billing-and-plan-management*
*Completed: 2026-02-07*
