# Phase 16: Polar Payment Integration - Context

**Gathered:** 2026-02-05
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace Stripe with Polar.sh as the payment provider, fully integrated with BetterAuth for seamless subscription management. This includes checkout flow, billing portal, webhook handling, and complete removal of Stripe code. No existing customers to migrate.

</domain>

<decisions>
## Implementation Decisions

### Migration Strategy
- No existing paying customers — fresh start with Polar
- Hard cutover approach — rip out Stripe, implement Polar directly (no feature flag)
- Keep same pricing structure (recreate exact plans in Polar)

### Checkout Experience
- Embedded checkout UI within NearIRM pages (not redirect to Polar hosted)
- Upgrade/subscribe buttons appear on Settings/Billing page AND Pricing page
- After successful payment, redirect to "Welcome to Pro" page with next steps

### Subscription Management
- Hybrid approach: Show detailed billing info in-app, link to Polar portal for changes/invoices
- In-app billing shows: plan name, status, next billing date, usage stats, payment method last 4 digits, invoice history
- Cancellation keeps access until end of billing period (not immediate)

### Webhook Events
- Failed payments trigger both email notification AND in-app alert
- No audit logging for subscription events (subscription state lives in its own tables)

### Claude's Discretion
- Whether to remove Stripe DB columns or preserve historical data
- Welcome page design and content
- Reactivation flow (one-click vs fresh checkout)
- Sync strategy between Polar and local DB (webhook-driven vs hybrid)
- Webhook security implementation (signature verification per Polar's recommendations)

</decisions>

<specifics>
## Specific Ideas

- BetterAuth has good Polar.sh integration — leverage that for seamless auth-to-billing connection
- User mentioned they can provide Polar authentication details near the end of implementation

</specifics>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 16-polar-payment-integration*
*Context gathered: 2026-02-05*
