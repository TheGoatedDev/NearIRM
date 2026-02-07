# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-31)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** v1.2 milestone complete — all phases shipped

## Current Position

Phase: 17 of 17 (Organisation Billing & Plan Management — Complete)
Plan: 3 of 3 in current phase
Status: Phase complete — Milestone complete
Last activity: 2026-02-07 — Phase 17 complete, all plans executed and verified

Progress: [██████████████████████████████] 100% (all 17 phases complete)

## Previous Milestone Performance (v1.0 + v1.1)

**Velocity:**
- Total plans completed: 46
- Average duration: 5.5min
- Total execution time: 182min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-infrastructure-teams | 4/4 | 12min | 3min |
| 02-alert-ingestion | 6/6 | 21min | 3.5min |
| 03-schedules-user-preferences | 10/10 | 26.4min | 2.64min |
| 04-notification-policies | 5/5 | 12.2min | 2.44min |
| 05-alert-lifecycle-escalation | 7/7 | 22.4min | 3.2min |
| 06-foundation-pages | 4/4 | 53min | 13.3min |
| 07-complex-configuration | 6/6 | 24min | 4min |
| 08-alert-management | 4/4 | 10min | 2.5min |
| 09-settings-hub | 5/5 | 16min | 3.2min |

*v1.2 metrics will be tracked from Phase 10 onwards*

**v1.2 Milestone Performance:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 10-route-structure-foundation | 3/3 | 12min | 4min |
| 11-marketing-layout | 2/2 | 4min | 2min |
| 12-seo-foundation | 3/3 | 11min | 3.7min |
| 13-marketing-pages | 6/6 | 15min | 2.5min |
| 14-documentation | 5/5 | 20min | 4min |
| 15-blog | 4/4 | 44min | 11min |
| 16-polar-payment-integration | 4/4 | 12.5min | 3.1min |
| 17-organisation-billing | 3/3 | 11.2min | 3.7min |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

**v1.2 Roadmap Decisions:**
- v1.2: Route groups for marketing vs authenticated pages (enables distinct layouts)
- v1.2: Fumadocs for documentation (native App Router, Tailwind v4 compatible)
- v1.2: Content Collections for blog (replaces abandoned Contentlayer)
- v1.2: Static MDX blog (no CMS, keeps deployment simple)
- v1.2: English only for v1.2 (defer multi-language until international demand)
- v1.2: Polar.sh replaces Stripe (better BetterAuth integration, simpler subscription management)

**Phase 14 Implementation Decisions:**
- Use fumadocs-ui/provider/next for Next.js framework integration
- @/.source path alias for generated content directory
- Flat sidebar with separator headers (no collapsible folders)
- Nav header with Home, Pricing, Dashboard links for marketing site navigation
- Fumadocs CSS imported in docs layout only (not root layout)
- URL-based authentication (integrationId in URL, no separate API keys)
- Migration guides focus on essential alerting, not all competitor features

**Phase 15-01 Implementation Decisions:**
- Used fumadocs-mdx defineCollections (not separate content-collections package) for consistency with docs
- Reading time calculated at runtime via getRawText() instead of at build time (fumadocs-mdx limitation)
- Fixed DocsLayout links prop location (fumadocs-ui API changed in recent version)

**Phase 15-02 Implementation Decisions:**
- BlogPostPreview type excludes functions for Server/Client Component boundary serialization
- Date serialized as ISO string for client transport
- Magazine layout with featured first post spanning 2 columns on desktop
- 9 posts per page with ellipsis pagination

**Phase 15-03 Implementation Decisions:**
- Used fumadocs-core TOCItemType for TOC structure (consistent with docs)
- Related posts scored by shared category count, sorted by score then date
- OG image matches existing /api/og design with NearIRM Blog branding

**Quick Task 007 Implementation Decisions:**
- Tailwind v4 container class no longer auto-centers (requires explicit mx-auto)

**Phase 16-01 Implementation Decisions:**
- Use @polar-sh/better-auth and @polar-sh/sdk packages (official Polar integration)
- Remove NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY without replacement (Polar uses server-side checkout)
- Rename TypeScript properties with _deprecated suffix (keeps DB column names unchanged, no migration needed)
- 90-day deprecation timeline for Stripe columns (remove after 2026-05-05)

**Phase 16-02 Implementation Decisions:**
- Use toNextJsHandler for Polar webhook route (type-safe Next.js integration with BetterAuth)
- Remove trial email hooks from config (Polar handles trials via standard subscription webhooks)
- Use placeholder product IDs (REPLACE_WITH_POLAR_*_PRODUCT_ID) until Polar products created

**Phase 16-03 Implementation Decisions:**
- Portal opens in new tab instead of redirect (better UX - user doesn't lose dashboard context)
- Removed Stripe-specific parameters (customerType, returnUrl, successUrl, cancelUrl) from all Polar API calls
- Changed button text from "Open Billing Portal" to "Manage Billing" for consistency

**Phase 16-04 Implementation Decisions:**
- Extract PricingCTA as client component to keep pricing page as server component (preserves SEO)
- Link to Polar portal for payment method details (BetterAuth API doesn't expose card last 4)
- Query local tRPC routes for usage stats (app-specific data, not Polar billing data)
- Replace Stripe test keys with Polar placeholders in e2e setup (maintain env validation structure)

**Phase 17-01 Implementation Decisions:**
- 14-day trial auto-starts on org creation (no manual initiation required)
- Owner guard checks membership.role=owner (forbids non-owners)
- Canceled subscriptions with periodEnd in future still grant access
- Checkout and cancelSubscription endpoints are validation-only (client-side handles actual operations)

**Phase 17-02 Implementation Decisions:**
- Global banner shows on all dashboard pages (between header and main content)
- Non-owner CTA is static text "Ask your admin" with no link (per locked decision)
- PlanSelectionCard shows "Manage Billing" for active subscriptions
- Replaced authClient.customer.subscriptions.list with tRPC queries for cleaner data flow

**Phase 17-03 Implementation Decisions:**
- Dialogs redirect to Polar portal instead of handling state changes locally (Polar manages proration server-side)
- Plan change dialog explains proration before redirecting (informed consent pattern)
- Cancel dialog uses destructive variant with clear read-only mode warning
- Active subscriptions show "Switch to X" button instead of toggle (makes change explicit)

### Roadmap Evolution

- Phase 17 added: Organisation Billing & Plan Management — billing per org with plan selection/switching

### Pending Todos

None yet.

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 006 | Create custom blog MDX components using shadcn/ui | 2026-02-02 | 6fb05e3 | [006-create-custom-blog-mdx-components-using-](./quick/006-create-custom-blog-mdx-components-using-/) |
| 007 | Fix header and footer content centering with mx-auto | 2026-02-02 | 50ebda8 | [007-fix-header-footer-content-centering-x-margin](./quick/007-fix-header-footer-content-centering-x-margin/) |
| 008 | Fix Docker build ESM require error in env.js | 2026-02-02 | 7ef9667 | [008-fix-docker-build-esm-require-error-in-en](./quick/008-fix-docker-build-esm-require-error-in-en/) |
| 009 | Fix all lint issues from pnpm check --unsafe | 2026-02-02 | 3a80a8b | [009-pnpm-check-unsafe-and-fix-all-issues](./quick/009-pnpm-check-unsafe-and-fix-all-issues/) |
| 010 | Fix pnpm build and Docker build errors | 2026-02-02 | 2d9723a | [010-fix-pnpm-build-and-docker-build-typescri](./quick/010-fix-pnpm-build-and-docker-build-typescri/) |
| 011 | Update shadcn theme to violet/zinc mira style | 2026-02-04 | 0509876 | [011-update-shadcn-theme-violet-zinc-mira](./quick/011-update-shadcn-theme-violet-zinc-mira/) |
| 012 | Create iPhone mockup component with interactive React support | 2026-02-04 | b807c30 | [012-create-iphone-mockup-component-with-inte](./quick/012-create-iphone-mockup-component-with-inte/) |
| 013 | Integrate homepage animation into iPhone mockup | 2026-02-04 | 60cc616 | [013-integrate-homepage-animation-into-iphone](./quick/013-integrate-homepage-animation-into-iphone/) |
| 014 | Scale down hero animation content for iPhone mockup | 2026-02-04 | 7964a6b | [014-scale-down-hero-animation-content-for-ip](./quick/014-scale-down-hero-animation-content-for-ip/) |
| 015 | Move settings pages to /dashboard/settings route | 2026-02-05 | 27f6189 | [015-move-settings-page-to-dashboard-route-gr](./quick/015-move-settings-page-to-dashboard-route-gr/) |
| 016 | Fix organization member invitations with email and accept UI | 2026-02-07 | 283ecd3 | [016-inviting-members-to-a-organisation-via-t](./quick/016-inviting-members-to-a-organisation-via-t/) |

### Blockers/Concerns

**Phase 16 Complete — Polar Payment Integration:**
- ✅ BetterAuth Polar plugin configured (checkout, portal, webhooks)
- ✅ Billing UI fully migrated to Polar APIs
- ✅ Auth-aware pricing page with Polar checkout
- ✅ Enhanced billing details (payment method, invoices, usage stats)
- ✅ Zero Stripe code remains (except deprecated DB columns scheduled for removal 2026-05-05)

**Production Readiness:**
- Replace placeholder product IDs with real Polar product IDs
- Set real POLAR_ACCESS_TOKEN and POLAR_WEBHOOK_SECRET in production
- Verify webhook endpoint /api/auth/polar/webhooks receives events
- Test full checkout flow: signup → trial → subscription → portal

**Phase 17 Complete — Organisation Billing & Plan Management:**
- ✅ 14-day trial auto-starts on org creation
- ✅ Owner-only billing guards protect management endpoints
- ✅ Global subscription banner on all dashboard pages
- ✅ Role-aware org settings (owner vs non-owner views)
- ✅ Plan selection with monthly/yearly toggle and Polar checkout
- ✅ Plan change and cancellation confirmation dialogs
- ✅ Verification: 23/23 must-haves passed

**v1.2 Milestone Complete — All 17 phases shipped.**

## Session Continuity

Last session: 2026-02-07
Stopped at: Quick task 016 complete - fixed organization invitation flow
Resume file: None
Next: /gsd:complete-milestone
