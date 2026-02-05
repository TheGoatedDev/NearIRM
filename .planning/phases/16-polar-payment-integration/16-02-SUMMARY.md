---
phase: 16-polar-payment-integration
plan: 02
type: execute
status: complete
subsystem: authentication-billing
tags: [polar, better-auth, webhooks, checkout, billing]

requires:
  - phase: 16-polar-payment-integration
    plan: 01
    reason: "Polar packages and environment variables"

provides:
  - artifact: "BetterAuth Polar plugin configuration"
    description: "Server and client configured with Polar checkout, portal, and webhooks"
    scope: "Authentication and billing system"
  - artifact: "Polar webhook endpoint"
    description: "Webhook handler at /api/auth/polar/webhooks"
    scope: "Payment event processing"

affects:
  - phase: 16-polar-payment-integration
    plan: 03
    reason: "Billing UI components will use Polar client APIs"
  - phase: 16-polar-payment-integration
    plan: 04
    reason: "Welcome page will be reached via Polar checkout success redirect"

tech-stack:
  added:
    - name: "@polar-sh/better-auth"
      type: "plugin"
      purpose: "BetterAuth integration with Polar checkout, portal, and webhooks"
      version: "^1.8.0"
  patterns:
    - name: "Polar webhook delegation"
      description: "BetterAuth handles webhook signature verification and event routing"
      location: "src/app/api/auth/polar/webhooks/route.ts"
    - name: "Polar checkout sub-plugin"
      description: "Embedded checkout configuration with product slugs and success URL"
      location: "src/server/better-auth/config.ts"

key-files:
  created:
    - path: "src/app/api/auth/polar/webhooks/route.ts"
      purpose: "Polar webhook endpoint for subscription events"
      exports: ["POST handler"]
  modified:
    - path: "src/server/better-auth/config.ts"
      changes: ["Replaced Stripe plugin with Polar plugin", "Configured checkout, portal, webhooks sub-plugins", "Removed trial email hooks"]
    - path: "src/server/better-auth/client.ts"
      changes: ["Replaced stripeClient with polarClient plugin"]

decisions:
  - id: "use-betterauth-handler"
    question: "How to implement Polar webhook route?"
    chosen: "Delegate to BetterAuth handler via toNextJsHandler"
    alternatives:
      - option: "Use @polar-sh/nextjs Webhooks helper"
        rejected: "Package not installed, BetterAuth plugin already handles webhooks"
    rationale: "BetterAuth Polar plugin includes webhook handling with signature verification. Using toNextJsHandler provides type-safe Next.js integration."
    impact: "Simpler webhook implementation, automatic signature verification, type-safe event callbacks"

  - id: "remove-trial-email-hooks"
    question: "How to handle trial lifecycle events?"
    chosen: "Remove Stripe trial email hooks, rely on Polar webhooks"
    alternatives:
      - option: "Keep trial hooks in Polar config"
        rejected: "Polar handles trial lifecycle differently via webhooks"
    rationale: "Polar sends trial events through standard subscription webhooks (onSubscriptionCreated with trial status). Email sending will be implemented in webhook handlers in Plan 03."
    impact: "Cleaner config, trial email logic will move to webhook event handlers"

  - id: "placeholder-product-ids"
    question: "What product IDs to use during migration?"
    chosen: "Use REPLACE_WITH_POLAR_*_PRODUCT_ID placeholders"
    alternatives:
      - option: "Leave empty strings"
        rejected: "Would break at runtime"
      - option: "Use sandbox product IDs"
        rejected: "Would require manual sandbox setup first"
    rationale: "Placeholders clearly indicate what needs to be configured. Actual product IDs will be set when Polar products are created in sandbox."
    impact: "Config cannot be used until product IDs are set, but prevents accidental misconfiguration"

metrics:
  duration: "3.5 minutes"
  tasks_completed: 2
  files_created: 1
  files_modified: 2
  lines_added: 37
  lines_removed: 126
  commits: 3
  completed: 2026-02-05
---

# Phase 16 Plan 02: BetterAuth Polar Plugin Configuration Summary

**One-liner:** BetterAuth configured with Polar plugin for checkout, customer portal, and webhook-driven subscription sync

## What Was Built

Replaced BetterAuth's Stripe plugin with Polar plugin across server and client configurations, enabling:

1. **Server-side Polar integration** - `@polar-sh/better-auth` plugin with checkout, portal, and webhooks sub-plugins
2. **Client-side checkout/portal** - `polarClient()` plugin for embedded checkout and customer portal access
3. **Webhook endpoint** - `/api/auth/polar/webhooks` route that delegates to BetterAuth's Polar webhook handler

## Task Commits

| Task | Description | Commit | Files Changed |
|------|-------------|--------|---------------|
| 1 | Replace BetterAuth Stripe plugin with Polar plugin | 04543cb | src/server/better-auth/config.ts, src/server/better-auth/client.ts |
| 1-fix | Use toNextJsHandler for webhook route type safety | c4449b6 | src/app/api/auth/polar/webhooks/route.ts |
| 2 | Create Polar webhook handler route | 02a3e22 | src/app/api/auth/polar/webhooks/route.ts |

## Key Changes

### Server Configuration (config.ts)

**Removed:**
- Stripe plugin with complex trial hooks and email logic
- `@better-auth/stripe` and `stripe` imports
- Trial-specific email handlers (TrialStartedEmail, TrialExpiredEmail)
- Stripe environment variable references

**Added:**
- Polar plugin with checkout, portal, webhooks sub-plugins
- `@polar-sh/better-auth` and `@polar-sh/sdk` imports
- Polar client with sandbox/production server switching
- Webhook event callbacks (onSubscriptionCreated, onSubscriptionUpdated, etc.)
- Placeholder product IDs for basic and pro plans

**Preserved:**
- Organization `allowUserToCreateOrganization` logic (unchanged - queries subscription table)
- Magic link configuration
- Email verification configuration

### Client Configuration (client.ts)

**Changed:**
- Replaced `stripeClient({ subscription: true })` with `polarClient()`
- Import from `@polar-sh/better-auth/client` instead of `@better-auth/stripe/client`

### Webhook Route (route.ts)

**Created:**
- POST handler at `/api/auth/polar/webhooks`
- Uses `toNextJsHandler` to wrap BetterAuth's handler
- BetterAuth Polar plugin handles signature verification and event routing to configured callbacks

## Technical Details

### Polar Plugin Configuration

```typescript
polar({
  client: polarClient,
  createCustomerOnSignUp: true,
  use: [
    checkout({
      products: [
        { productId: "REPLACE_WITH_POLAR_BASIC_PRODUCT_ID", slug: "basic" },
        { productId: "REPLACE_WITH_POLAR_PRO_PRODUCT_ID", slug: "pro" }
      ],
      successUrl: "{BETTER_AUTH_URL}/dashboard/welcome-pro?checkout_id={CHECKOUT_ID}",
      authenticatedUsersOnly: true
    }),
    portal(),
    webhooks({
      secret: env.POLAR_WEBHOOK_SECRET,
      onSubscriptionCreated: async (payload) => { /* ... */ },
      onSubscriptionUpdated: async (payload) => { /* ... */ },
      onSubscriptionCanceled: async (payload) => { /* ... */ },
      onOrderPaid: async (payload) => { /* ... */ }
    })
  ]
})
```

### Webhook Event Flow

1. Polar sends webhook to `/api/auth/polar/webhooks`
2. BetterAuth handler verifies signature using `POLAR_WEBHOOK_SECRET`
3. Event routed to appropriate callback (onSubscriptionCreated, etc.)
4. Callback logs event (full sync logic in Plan 03)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Webhook route TypeScript errors**

- **Found during:** Task 2 verification (typecheck)
- **Issue:** Manual Request/Response handling caused type errors with BetterAuth handler API
- **Fix:** Switched to `toNextJsHandler` wrapper for type-safe Next.js integration
- **Files modified:** src/app/api/auth/polar/webhooks/route.ts
- **Commit:** c4449b6

**2. [Rule 2 - Missing Critical] Removed unused trial email imports**

- **Found during:** Task 1 implementation
- **Issue:** TrialStartedEmail and TrialExpiredEmail imports no longer used after removing Stripe trial hooks
- **Fix:** Removed unused email template imports from config.ts
- **Files modified:** src/server/better-auth/config.ts
- **Commit:** 04543cb

## Testing Notes

### Expected TypeScript Errors (Not Fixed)

These errors are expected and will be resolved in Plan 03:

1. **src/app/(dashboard)/dashboard/settings/organization/page.tsx** - `Property 'subscription' does not exist` (2 errors)
2. **src/components/billing/subscription-manager.tsx** - `Property 'subscription' does not exist` (2 errors)
3. **src/app/api/stripe/webhook/route.ts** - Stripe webhook errors (old route, will be removed)

### Verification Passed

- ✅ No Stripe imports in config.ts or client.ts
- ✅ Polar plugin configured with checkout, portal, webhooks sub-plugins
- ✅ Webhook route exists at /api/auth/polar/webhooks
- ✅ Webhook route exports POST handler
- ✅ No Polar-specific TypeScript errors

### Manual Testing Required (Plan 03+)

- Polar product IDs must be set in config.ts (currently placeholders)
- Checkout flow cannot be tested until product IDs configured
- Webhook signature verification requires POLAR_WEBHOOK_SECRET in environment
- Portal link generation requires active organization with Polar customer

## Next Phase Readiness

### Blockers: None

### Completed Artifacts

- [x] BetterAuth server uses Polar plugin
- [x] BetterAuth client uses Polar client plugin
- [x] Polar webhook endpoint created and integrated
- [x] No Stripe references remain in BetterAuth configs

### Ready for Plan 03

Plan 03 can now proceed to update billing UI components:

1. **subscription-manager.tsx** - Replace Stripe API calls with Polar client APIs
2. **organization/page.tsx** - Update subscription queries for Polar
3. **Webhook sync logic** - Implement database sync in webhook callbacks

### Dependencies for Future Plans

**Plan 03 - Update Billing UI:**
- Can use `authClient.checkout({ slug, referenceId })` for checkout buttons
- Can use `authClient.customer.portal({ referenceId })` for portal links
- Can query subscriptions via `authClient.customer.subscriptions.list({ query: { referenceId } })`

**Plan 04 - Welcome Page:**
- `{BETTER_AUTH_URL}/dashboard/welcome-pro?checkout_id={CHECKOUT_ID}` route ready
- Checkout success will redirect to this page

## Open Questions

1. **Polar product IDs:** Need to create products in Polar sandbox and update config placeholders
2. **Trial email logic:** Should trial start emails be sent from onSubscriptionCreated webhook or kept separate?
3. **Old Stripe webhook route:** When to remove /api/stripe/webhook/route.ts? (Safe to delete after Plan 04 complete)

## Lessons Learned

1. **BetterAuth webhook delegation pattern** - Using `toNextJsHandler` is simpler than manual Request/Response handling and provides type safety
2. **Trial lifecycle differs** - Polar doesn't have Stripe's explicit trial hooks; trials are a subscription status handled via standard webhook events
3. **Placeholder strategy** - Clear placeholders (REPLACE_WITH_*) prevent accidental misconfiguration and document what's needed

## Self-Check: PASSED

### Created Files Verification

✅ src/app/api/auth/polar/webhooks/route.ts - FOUND

### Commits Verification

✅ 04543cb - FOUND
✅ c4449b6 - FOUND
✅ 02a3e22 - FOUND
