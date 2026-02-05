---
phase: 16-polar-payment-integration
plan: 03
subsystem: billing-ui
tags: [polar, billing, subscription, ui, checkout]

dependencies:
  requires:
    - phase: 16
      plan: 02
      reason: "BetterAuth Polar plugin configuration provides client API"
  provides:
    - "Polar checkout integration in subscription manager"
    - "Polar billing portal access in organization settings"
    - "Welcome to Pro post-checkout success page"
  affects:
    - phase: 16
      plan: 04
      reason: "Plan 16-04 will enhance organization page with billing details"

tech-stack:
  added:
    - "@polar-sh/better-auth client API usage"
  patterns:
    - "authClient.checkout for plan upgrades"
    - "authClient.customer.portal for billing management"
    - "authClient.customer.subscriptions.list for subscription status"

key-files:
  created:
    - src/app/(dashboard)/dashboard/welcome-pro/page.tsx
  modified:
    - src/components/billing/subscription-manager.tsx
    - src/app/(dashboard)/dashboard/settings/organization/page.tsx

decisions:
  - decision: "Portal opens in new tab instead of redirect"
    rationale: "Better UX - user doesn't lose dashboard context"
    alternatives: ["window.location.href redirect"]
  - decision: "Removed Stripe-specific parameters (customerType, returnUrl, successUrl, cancelUrl)"
    rationale: "Polar API has simpler checkout flow with defaults"
    alternatives: ["Keep parameters as optional"]
  - decision: "Changed button text from 'Open Billing Portal' to 'Manage Billing'"
    rationale: "More action-oriented, consistent with organization page"
    alternatives: ["Keep original text"]

metrics:
  duration: 148s
  completed: 2026-02-05
---

# Phase 16 Plan 03: Billing UI Polar Migration Summary

**One-liner:** Migrated all billing UI components from Stripe to Polar APIs with checkout, portal, and subscription queries.

## What Was Built

Updated three billing UI components to use Polar's BetterAuth plugin APIs instead of Stripe:

1. **Subscription Manager** (`src/components/billing/subscription-manager.tsx`):
   - Replaced `authClient.subscription.upgrade` with `authClient.checkout`
   - Replaced `authClient.subscription.billingPortal` with `authClient.customer.portal`
   - Replaced subscription status fetch with `authClient.customer.subscriptions.list`
   - Portal now opens in new tab (`window.open(_blank)`) instead of redirect
   - Removed Stripe-specific parameters (customerType, successUrl, cancelUrl)

2. **Organization Settings Page** (`src/app/(dashboard)/dashboard/settings/organization/page.tsx`):
   - Replaced `authClient.subscription.list` with `authClient.customer.subscriptions.list`
   - Updated subscription data mapping to use Polar field names (trial_end, current_period_end)
   - Replaced `authClient.subscription.billingPortal` with `authClient.customer.portal`
   - Portal opens in new tab for better UX

3. **Welcome to Pro Page** (`src/app/(dashboard)/dashboard/welcome-pro/page.tsx`):
   - Created new success page at `/dashboard/welcome-pro`
   - Displays confirmation with green checkmark and celebration icons
   - Lists all Pro plan features with descriptions
   - Includes CTAs to Dashboard and Billing Details
   - Uses existing shadcn/ui components (Card, Button, lucide-react icons)

## Deviations from Plan

None - plan executed exactly as written.

## Key Implementation Details

**Polar API Mapping:**
- Checkout: `authClient.checkout({ slug, referenceId })` - simplified from Stripe's multi-parameter approach
- Portal: `authClient.customer.portal({ referenceId })` - no returnUrl needed
- Subscriptions: `authClient.customer.subscriptions.list({ query: { referenceId } })` - returns items array

**Field Name Changes:**
- `trialEnd` → `trial_end` (Polar uses snake_case)
- `periodEnd` → `current_period_end`
- `sub.status` → `sub.status` (same)
- `sub.product.name` → plan name (for display)

**UX Improvements:**
- Portal opens in new tab (_blank) - user doesn't lose dashboard context
- Simplified checkout flow - fewer parameters required
- Consistent button text "Manage Billing" across components

## Technical Decisions

1. **Portal Opens in New Tab**
   - Decision: Use `window.open(url, "_blank")` instead of `window.location.href`
   - Rationale: User stays in dashboard context, can return easily after billing management
   - Alternative: Full page redirect (original Stripe approach)

2. **Removed Stripe-Specific Parameters**
   - Decision: Remove customerType, returnUrl, successUrl, cancelUrl from all calls
   - Rationale: Polar API handles these via plugin configuration defaults
   - Alternative: Could pass optional parameters, but not needed

3. **Button Text Standardization**
   - Decision: "Manage Billing" instead of "Open Billing Portal"
   - Rationale: More action-oriented, matches organization settings page
   - Alternative: Keep different text per component

## Verification Results

All success criteria met:

- ✅ Subscription manager uses `authClient.checkout` for plan upgrades
- ✅ Organization page uses `authClient.customer.portal` for billing management
- ✅ Portal opens in new tab (hybrid approach per user decision)
- ✅ Welcome to Pro page created with feature list and navigation
- ✅ No Stripe references in any UI component (0 matches)
- ✅ All modified files typecheck cleanly (no errors in billing UI components)

**Typecheck Status:** Modified files compile cleanly. Pre-existing TypeScript errors remain in:
- `src/app/(public)/pricing/page.tsx` (pricing page - not in scope)
- `src/app/api/stripe/webhook/route.ts` (old Stripe webhook - plan 16-04 will remove)

## Task Commits

| Task | Description | Commit | Files |
|------|-------------|--------|-------|
| 1 | Migrate billing UI from Stripe to Polar APIs | 616245d | subscription-manager.tsx, organization/page.tsx |
| 2 | Create Welcome to Pro success page | f7100db | welcome-pro/page.tsx |

## Integration Points

**Depends on:**
- Plan 16-02: BetterAuth Polar plugin configuration (provides `authClient.checkout`, `authClient.customer.*`)

**Enables:**
- Plan 16-04: Enhanced billing details (will add payment method, invoices, usage stats to organization page)

**API Contracts:**
- Checkout: `authClient.checkout({ slug: "basic" | "pro", referenceId: string })`
- Portal: `authClient.customer.portal({ referenceId: string })`
- Subscriptions: `authClient.customer.subscriptions.list({ query: { referenceId: string } })`

## Next Phase Readiness

**What's Ready:**
- All billing UI components now use Polar APIs
- Users can initiate checkout for Basic or Pro plans
- Users can access Polar billing portal from settings
- Post-checkout success flow displays Welcome to Pro page
- No Stripe references remain in billing UI

**What's Blocked:**
- Nothing - plan 16-04 can proceed to add enhanced billing details

**Known Issues:**
- Pre-existing TypeScript errors in pricing page and old Stripe webhook (not in scope)
- Actual Polar product IDs still placeholder (REPLACE_WITH_POLAR_*_PRODUCT_ID)

**Recommendations:**
- Plan 16-04 should add real Polar product IDs to server config
- Plan 16-04 should remove old Stripe webhook route
- Consider updating pricing page to remove Stripe-specific code

## Self-Check: PASSED

All created files exist:
- ✅ src/app/(dashboard)/dashboard/welcome-pro/page.tsx

All commits verified:
- ✅ 616245d (Task 1: Migrate billing UI)
- ✅ f7100db (Task 2: Welcome to Pro page)
