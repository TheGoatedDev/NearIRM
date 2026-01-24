# Codebase Concerns

**Analysis Date:** 2026-01-24

## Tech Debt

**Incomplete Subscription Status Integration:**
- Issue: Subscription status is hardcoded as a placeholder with no actual API integration
- Files: `src/components/billing/subscription-manager.tsx` (lines 29-38)
- Impact: Users always see "requiresUpgrade: true" and cannot view accurate trial status or current subscription plan. All UI state is fake.
- Fix approach: Integrate with `getSubscriptionStatus()` from `src/server/api/utils/subscription-helpers.ts` via tRPC query, hook into real subscription data from database

**Placeholder Stripe Price IDs:**
- Issue: Hardcoded placeholder price IDs instead of actual Stripe product IDs
- Files: `src/server/better-auth/config.ts` (lines 132, 173)
- Impact: Subscription upgrades will fail at Stripe checkout because "price_basic_monthly" and "price_pro_monthly" don't exist. Blocks all monetization.
- Fix approach: Replace with actual Stripe Dashboard price IDs (e.g., "price_1234567890abcdef"). Store in environment variables `STRIPE_PRICE_ID_BASIC` and `STRIPE_PRICE_ID_PRO`

**Organization ID Used as Email Address:**
- Issue: Trial callback handlers pass `subscription.referenceId` (organization ID) directly to email sender instead of organization owner email
- Files: `src/server/better-auth/config.ts` (lines 143, 161, 183, 200), `src/app/api/stripe/webhook/route.ts` (line 47)
- Impact: Trial-related emails (start, expiry, reminder) are sent to invalid email addresses, users never receive critical notifications. Breaks trial lifecycle communication.
- Fix approach: Query organization member table to find owner user's email. Add helper function `getOrgOwnerEmail(orgId: string)` to retrieve owner's actual email before sending.

**Incomplete Error Handling in Billing Component:**
- Issue: Generic error messages with untyped error objects
- Files: `src/components/billing/subscription-manager.tsx` (lines 60-62, 81-83)
- Impact: Users cannot understand why subscription operations failed. Difficult to debug in production. No error recovery guidance.
- Fix approach: Implement typed error handling; catch specific error types (network, validation, Stripe); provide user-friendly error messages with recovery steps

**Console-Only Logging:**
- Issue: Trial lifecycle events use `console.log()` without structured logging
- Files: `src/server/better-auth/config.ts` (lines 105-106, 154, 194), `src/app/api/stripe/webhook/route.ts` (line 59), `src/app/api/trpc/[trpc]/route.ts` (line 27)
- Impact: Trial milestones and webhook errors are not persisted; impossible to audit subscriptions or debug production issues. Logs don't reach log aggregation services.
- Fix approach: Replace `console.log/error` with structured logger (Winston, Pino, or similar); log to file + monitoring service; include context (org ID, user ID, error code)

## Security Considerations

**Type Bypass in Webhook Handler:**
- Risk: Casting to `unknown` before passing to better-auth webhook handler bypasses type safety
- Files: `src/app/api/stripe/webhook/route.ts` (line 25: `as unknown as Parameters<typeof auth.api.stripeWebhook>[0]`)
- Current mitigation: The cast is contained in webhook route only; Stripe webhook signature is validated before processing
- Recommendations: Check if better-auth's stripeWebhook API signature can accept the arguments directly without casting. If not, document why the cast is necessary and what assumptions it makes. Consider filing issue with better-auth library.

**Optional Better Auth Secret in Development:**
- Risk: `BETTER_AUTH_SECRET` is optional in development (line 13 of `src/env.js`)
- Current mitigation: Session tampering would only affect development environment
- Recommendations: Even in development, require a secret or generate one automatically on startup. This ensures developers test with realistic conditions and prevents accidental deploy of development configuration.

**Public Stripe Keys Exposed in Code:**
- Risk: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` is correctly marked as public, but ensure it's used only for client-side Stripe operations
- Current mitigation: Zod schema properly validates environment variables; publishable key is meant to be public
- Recommendations: Audit all uses of STRIPE_SECRET_KEY to ensure it's never sent to client; verify no production secrets are committed in `.env.example`

**Webhook Secret Validation Order:**
- Risk: Both better-auth and custom webhook handlers construct events from same signature
- Files: `src/app/api/stripe/webhook/route.ts` (lines 22-32)
- Current mitigation: Signature is validated before processing either event
- Recommendations: Consider if processing same webhook twice with different handlers could cause race conditions (e.g., double-charging). Add idempotency keys to webhook processing.

## Known Issues

**Email Delivery Failure for Trial Notifications:**
- Symptoms: Users starting trials don't receive welcome/expiry/reminder emails
- Cause: Organization ID is passed to email template instead of owner's email address (see Tech Debt section above)
- Files: `src/server/better-auth/config.ts`, `src/app/api/stripe/webhook/route.ts`
- Workaround: None currently; emails will fail silently
- Priority: Critical - blocks subscription flow and user awareness

**Subscription Status Always Shows "Requires Upgrade":**
- Symptoms: Subscription manager always displays upgrade banners even for active subscriptions
- Cause: Hardcoded placeholder state in component (line 32-38)
- Files: `src/components/billing/subscription-manager.tsx`
- Trigger: Load `/settings/billing` or any page with SubscriptionManager component
- Workaround: None; UI is not functional
- Priority: Critical - breaks billing page completely

**Window.location Used Without Fallback:**
- Symptoms: Stripe checkout redirect fails in non-browser environments (SSR, tests, preview)
- Cause: `window.location` accessed directly without `typeof window` check
- Files: `src/components/billing/subscription-manager.tsx` (lines 58, 79)
- Workaround: Works in browser only; fails in Next.js server components or middleware
- Priority: High - could cause runtime errors during build or in edge functions

## Test Coverage Gaps

**Subscription Upgrade Flow Not Tested:**
- What's not tested: Actually initiating a subscription upgrade, Stripe checkout redirect, payment processing
- Files: No test file for `src/components/billing/subscription-manager.tsx`
- Risk: Breaking changes in Stripe API or subscription logic go unnoticed until production
- Priority: High - revenue-critical feature

**Webhook Processing Not Tested:**
- What's not tested: Stripe webhook event handling, trial lifecycle callbacks, email sending on events
- Files: No test for `src/app/api/stripe/webhook/route.ts`
- Risk: Webhook failures silent-fail (errors logged to console only); trials expire without notifications
- Priority: Critical - affects all customers on trial or subscription

**Email Sending Not Tested:**
- What's not tested: Email template rendering, SMTP delivery, retry logic
- Files: `src/emails/*`, `src/server/notifications/senders.ts` - no corresponding test files
- Risk: Email configuration errors discovered in production; users miss critical notifications
- Priority: High - affects user experience and legal compliance

**Organization Creation/Subscription Guard Not Tested:**
- What's not tested: Multi-org scenario, subscription requirement validation, trial-to-paid flow
- Files: `src/server/better-auth/config.ts` (lines 70-100) - complex business logic with no tests
- Risk: Users could create unlimited orgs without trial, or bypass subscription checks
- Priority: Medium - affects business model enforcement

**Error Scenarios in tRPC Routers:**
- What's not tested: Database failures, validation errors, permission denied scenarios
- Files: `src/server/api/routers/*.ts` - only happy-path tested by E2E tests
- Risk: Error handling code never executed; could mask serious issues until production failure
- Priority: Medium

## Performance Bottlenecks

**Global Database Connection Caching in Development:**
- Problem: Database connection pooled globally in development to avoid HMR recreation
- Files: `src/server/db/index.ts` (lines 12-23)
- Current behavior: Works as intended; saves connection on every module reload
- Potential concern: If module is reloaded, stale connection reference could cause connection exhaustion; no cleanup mechanism
- Improvement path: Add connection lifecycle management; explicitly close old connections before caching new ones; add monitoring for connection pool size

**Large Component Files:**
- Problem: Heavy client components with multiple concerns not split into smaller components
- Files:
  - `src/components/ui/sidebar.tsx` (725 lines) - UI component, expected to be large
  - `src/app/_components/targets-section.tsx` (453 lines) - mixing UI, state, API calls
  - `src/app/auth/_components/auth-form.tsx` (371 lines) - can be split into signup/signin
- Current behavior: Works but harder to maintain, test, and reason about
- Improvement path: Extract auth form into separate signup/signin components; split targets-section into smaller hooks and subcomponents

## Fragile Areas

**Better Auth Configuration:**
- Files: `src/server/better-auth/config.ts`
- Why fragile: Large configuration object with multiple plugins; trial callbacks are side effects (email sending) in auth config; any email failure silently fails
- Safe modification: Add try-catch around email sending in all trial callbacks; centralize email sending logic; add logging before any email call
- Test coverage: No unit tests for callbacks

**Stripe Webhook Handler:**
- Files: `src/app/api/stripe/webhook/route.ts`
- Why fragile: Processes webhooks with custom logic + delegates to better-auth; if either fails, webhook silently fails with generic "Webhook error" response
- Safe modification: Add distinct error logging for better-auth vs custom handlers; validate metadata.organizationId exists before using; add replay protection (webhook signature includes timestamp)
- Test coverage: No tests

**Subscription Status Query:**
- Files: `src/server/api/utils/subscription-helpers.ts`
- Why fragile: Trial end date logic relies on precise Date comparisons; rounding/timezone issues could cause off-by-one-day errors
- Safe modification: Test with edge cases (trial ending at midnight, DST transitions); consider storing trial end as integer timestamp instead of Date
- Test coverage: No tests

**Organization Creation Guard:**
- Files: `src/server/better-auth/config.ts` (lines 70-100)
- Why fragile: Blocks org creation based on subscription status; complex query logic; no rate limiting on creation attempts
- Safe modification: Add explicit error codes instead of generic FORBIDDEN; log all rejections with user/org IDs; test subscription status check edge cases
- Test coverage: No tests

## Scaling Limits

**Email Sending is Synchronous:**
- Current capacity: As fast as SMTP server; blocks request if email fails
- Limit: High email volume (>100 emails/minute) could timeout requests
- Scaling path: Make email sending asynchronous using job queue (BullMQ, Inngest, etc.); webhook handlers should return immediately after queuing email

**No Caching for Subscription Status:**
- Current capacity: Every page load queries subscription table
- Limit: Multiple organization switching could cause N+1 queries per session
- Scaling path: Cache subscription status in Redis or session; invalidate on webhook events

**Database Connection Pool:**
- Current capacity: Default mysql2 pool size (default: 10 connections)
- Limit: >10 concurrent database operations will queue
- Scaling path: Monitor connection pool; increase for production; consider connection pooling service (PgBouncer for future Postgres migration)

## Dependencies at Risk

**Better Auth Stripe Plugin:**
- Risk: Plugin is relatively new (v1.4.13); Stripe API surface is large; better-auth maintains integration on behalf of users
- Impact: If plugin has bugs or breaks, all subscription functionality breaks
- Current mitigation: Validate webhook signatures before processing
- Recommendation: Pin version to patch-level (avoid auto-update); monitor better-auth GitHub for issues; have fallback plan to handle webhooks manually

**Stripe JavaScript SDK (v20.2.0):**
- Risk: Major version mismatch possible; Stripe frequently deprecates API versions
- Impact: Checkout flow or billing portal could break with API changes
- Current mitigation: Using API version "2025-12-15.clover" pinned in both `src/server/better-auth/config.ts` and webhook route
- Recommendation: Monitor Stripe API changelog; test upgrades in staging first

**Web Push Notifications (web-push v3.6.7):**
- Risk: Web Push API is in flux; VAPID keys have expiration/rotation requirements
- Impact: Push notifications silently fail to deliver if keys expire
- Current mitigation: Keys stored in environment variables
- Recommendation: Implement key rotation system; monitor delivery failures; add health checks for push service

## Missing Critical Features

**Trial-to-Paid Conversion Flow:**
- Problem: No automated way to convert trial subscription to paid; users could theoretically skip payment
- Blocks: Revenue collection; sustainable business model
- Current behavior: Placeholder subscription manager with no actual conversion logic
- Fix: Implement payment method collection before trial ends; reminder emails with checkout link; automated conversion to paid plan

**Subscription Usage Tracking:**
- Problem: No way to track alert count, notification target count against subscription limits
- Blocks: Enforcing plan quotas (e.g., "Basic: up to 100 alerts/month"); preventing overage abuse
- Current behavior: No enforcement; users can exceed plan limits
- Fix: Add usage tracking table; increment counters on alert/target creation; check usage in queries before allowing new resources

**Subscription Cancellation:**
- Problem: Users cannot self-serve cancel subscriptions; no API endpoint or UI
- Blocks: User control; required for GDPR/compliance
- Current behavior: Can only manage via Stripe dashboard (not user-friendly)
- Fix: Add cancellation endpoint in tRPC router; Stripe webhook for cancellation_at date; UI to confirm and process cancellation

**Trial Extension/Upgrade Flexibility:**
- Problem: Trial is hardcoded to 30 days; no way to grant extensions or custom terms
- Blocks: Customer success; retention strategies; special cases (e.g., enterprise trials)
- Current behavior: Rigid 30-day trial on both plans
- Fix: Add trial extension endpoint; allow admins to extend trials via dashboard

---

*Concerns audit: 2026-01-24*
