# Roadmap: NIR-IRM

## Overview

This roadmap delivers a complete incident response management system from infrastructure foundation through alert ingestion, policy-based routing, schedule management, and lifecycle tracking. The journey progresses from setting up the queueing infrastructure and team structure, through reliable webhook ingestion and policy-based routing, to complete escalation and acknowledgment flows that close the alerting loop. v1.1 extends this foundation with complete frontend UI integration, exposing all backend functionality through user-facing pages for configuration, monitoring, and incident response. v1.2 creates the public face of NearIRM with a marketing website, documentation, and blog that position the product as the simpler PagerDuty alternative. v1.3 adds a comprehensive end-to-end test suite covering every user flow, from authentication through billing, with production-build testing, CI pipeline, and cross-tenant security validation. v1.4 replaces Drizzle ORM with Prisma across the entire codebase, cleaning up schema inconsistencies and leveraging Prisma's type-safe relation queries, generated Zod schemas, and built-in validation.

## Milestones

- v1.0 MVP Backend - Phases 1-5 (shipped 2026-01-29)
- v1.1 Frontend UI - Phases 6-9 (shipped 2026-01-31)
- v1.2 Marketing Site & Public Presence - Phases 10-17 (shipped 2026-02-07)
- v1.3 End-to-End Test Suite - Phases 18-24 (shipped 2026-02-09)
- v1.4 Drizzle to Prisma Migration - Phases 25-31 (shipped 2026-02-12)

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

<details>
<summary>v1.0 Backend (Phases 1-5) - SHIPPED 2026-01-29</summary>

- [x] **Phase 1: Infrastructure & Teams** - Redis/BullMQ foundation and team management
- [x] **Phase 2: Alert Ingestion** - Webhook receivers and alert normalization
- [x] **Phase 3: Schedules & User Preferences** - On-call rotations and notification preferences
- [x] **Phase 4: Notification Policies** - Policy-based alert routing and escalation rules
- [x] **Phase 5: Alert Lifecycle & Escalation** - Acknowledgment, auto-resolution, and escalation loop

### Phase 1: Infrastructure & Teams
**Goal**: Redis and BullMQ are operational, teams can be created and managed within organizations
**Depends on**: Nothing (brownfield project with existing auth/billing/notifications)
**Requirements**: INFRA-01, INFRA-02, TEAM-01, TEAM-02, TEAM-03
**Success Criteria** (what must be TRUE):
  1. Redis is connected and healthy (cache operations succeed)
  2. BullMQ processes jobs reliably (test job completes within expected time)
  3. User can create a team within their organization
  4. User can add and remove members from teams
  5. User can belong to multiple teams and see all their memberships
**Plans**: 4 plans

Plans:
- [x] 01-01-PLAN.md — Redis/BullMQ infrastructure and health endpoint
- [x] 01-02-PLAN.md — Team database schema (teams, members, audit log)
- [x] 01-03-PLAN.md — Teams tRPC router with CRUD operations
- [x] 01-04-PLAN.md — Phase verification (queue test, API test)

### Phase 2: Alert Ingestion
**Goal**: Alerts from Grafana and custom webhooks are reliably ingested, deduplicated, and normalized
**Depends on**: Phase 1 (BullMQ for queue-first ingestion pattern)
**Requirements**: INGEST-01, INGEST-02, INGEST-03, INGEST-04, INGEST-05, INGEST-06
**Success Criteria** (what must be TRUE):
  1. System receives webhook from Grafana Alertmanager and returns 202 within 2 seconds
  2. System receives webhook from custom source (generic format) and returns 202 within 2 seconds
  3. Duplicate alert with same incident key does not create new alert record (deduplicated)
  4. Alert data is parsed and normalized with severity, labels, and source extracted
  5. Alert has severity level assigned (P1-P5 or equivalent)
  6. Alert state changes appear in audit log (who, what, when)
**Plans**: 6 plans

Plans:
- [x] 02-01-PLAN.md — Database schema (integrations, alerts, audit log)
- [x] 02-02-PLAN.md — Core utilities (fingerprint, normalize, schemas)
- [x] 02-03-PLAN.md — Alert ingestion queue and worker
- [x] 02-04-PLAN.md — Webhook endpoints (Grafana, generic)
- [x] 02-05-PLAN.md — Integration management tRPC router
- [x] 02-06-PLAN.md — Worker script and phase verification

### Phase 3: Schedules & User Preferences
**Goal**: On-call schedules resolve current on-call team, users can configure notification channel preferences
**Depends on**: Phase 1 (teams exist to assign to schedules)
**Requirements**: SCHED-01, SCHED-02, SCHED-03, SCHED-04, PREF-01, PREF-02, PREF-03
**Success Criteria** (what must be TRUE):
  1. User can create weekly team rotation schedule (Team A this week, Team B next week)
  2. User can assign schedule to notification policy step (Phase 4 will consume this)
  3. System resolves which team is currently on-call from schedule at any given time
  4. User can swap shifts with one-click shift swap
  5. User can configure notification preferences (which channel for standard vs important alerts)
  6. System sends WhatsApp messages for important notifications
  7. ~~System makes WhatsApp calls for critical escalations~~ (Deferred: WAHA does not support voice calls)
**Plans**: 10 plans (8 original + 2 gap closure)

Plans:
- [x] 03-01-PLAN.md — Schedule database schema (schedules, layers, overrides)
- [x] 03-02-PLAN.md — User preferences database schema
- [x] 03-03-PLAN.md — WhatsApp Cloud API integration
- [x] 03-04-PLAN.md — Schedule resolution algorithm (TDD)
- [x] 03-05-PLAN.md — Schedules tRPC router with CRUD operations
- [x] 03-06-PLAN.md — Preferences tRPC router with channel resolution
- [x] 03-07-PLAN.md — Shift swap implementation
- [x] 03-08-PLAN.md — Phase verification
- [x] 03-09-PLAN.md — [GAP CLOSURE] Replace Meta Cloud API with WAHA
- [x] 03-10-PLAN.md — [GAP CLOSURE] Implement WhatsApp verification flow

### Phase 4: Notification Policies
**Goal**: Alerts route through policies to correct teams/users based on severity, labels, and schedules
**Depends on**: Phase 2 (alerts exist to route), Phase 3 (schedules and preferences exist)
**Requirements**: POLICY-01, POLICY-02, POLICY-03, POLICY-04, POLICY-05, POLICY-06
**Success Criteria** (what must be TRUE):
  1. User can create notification policy with matching rules (severity, labels, source)
  2. User can define policy steps with escalation (step 1 → wait N minutes → step 2)
  3. Policy step can target team directly or reference schedule for dynamic on-call resolution
  4. User can configure timeout duration between escalation steps (e.g., 5 min, 15 min, 30 min)
  5. Policy classifies notification as standard or important (determines user's channel preference)
  6. User can create suppression rule to mute alerts during maintenance windows
**Plans**: 5 plans

Plans:
- [x] 04-01-PLAN.md — Database schema (policies, steps, escalations, suppression windows)
- [x] 04-02-PLAN.md — Policy matching and suppression checking utilities
- [x] 04-03-PLAN.md — Policies tRPC router with CRUD and reordering
- [x] 04-04-PLAN.md — Escalation execution worker with BullMQ delayed jobs
- [x] 04-05-PLAN.md — Alert-to-policy integration and phase verification

### Phase 5: Alert Lifecycle & Escalation
**Goal**: Users can acknowledge and resolve alerts with full lifecycle tracking
**Depends on**: Phase 4 (policies route notifications)
**Requirements**: LIFE-01, LIFE-02, LIFE-03, LIFE-04, NOTIF-01, NOTIF-02
**Success Criteria** (what must be TRUE):
  1. User can acknowledge alert from any notification channel (stops escalation)
  2. System auto-resolves alert after timeout if no new firing events received
  3. System resolves alert when external source sends resolved webhook event
  4. Alert displays current status (firing → acknowledged → resolved) with timestamps
  5. System re-notifies and escalates to next policy step if acknowledgment timeout exceeded
  6. System tracks delivery confirmation for each notification attempt (success/failure)
**Plans**: 7 plans

Plans:
- [x] 05-01-PLAN.md — Database schema (acknowledgment tokens, notification delivery, policy extensions)
- [x] 05-02-PLAN.md — Acknowledgment flow (token generation, validation, escalation cancellation)
- [x] 05-03-PLAN.md — Resolution logic (auto-resolve, manual, external)
- [x] 05-04-PLAN.md — Notification delivery worker with channel dispatch
- [x] 05-05-PLAN.md — API endpoints (tRPC acknowledge/resolve, token deep link)
- [x] 05-06-PLAN.md — Re-escalation logic (timeout handling, re-fire behavior)
- [x] 05-07-PLAN.md — Phase verification

</details>

<details>
<summary>v1.1 Frontend UI (Phases 6-9) - SHIPPED 2026-01-31</summary>

- [x] **Phase 6: Foundation Pages** - Teams and Navigation
- [x] **Phase 7: Complex Configuration** - Policies and Schedules with nested forms
- [x] **Phase 8: Alert Management** - Alert list, detail, and actions
- [x] **Phase 9: Settings Hub** - Preferences, Integrations, Organization

### Phase 6: Foundation Pages
**Goal**: Users can manage teams and view notification infrastructure through the UI
**Depends on**: Phase 5 (all backend functionality complete)
**Requirements**: TEAM-01, TEAM-02, TEAM-03, TEAM-04, TEAM-05, TEAM-06, TEAM-07, NAV-01, NAV-02, NAV-03, NAV-04
**Success Criteria** (what must be TRUE):
  1. User can view list of teams in their organization
  2. User can create new team and see it appear in the list immediately
  3. User can click team to view detail page with member list
  4. User can add and remove team members with immediate UI feedback
  5. User can navigate between pages using sidebar (no anchor links)
  6. Sidebar highlights current active page
  7. Layout is usable on mobile devices (tablet 768px, phone 375px minimum)
  8. All queries filter by organization_id (verified in browser network tab)
**Plans**: 4 plans

Plans:
- [x] 06-01-PLAN.md — Navigation infrastructure (breadcrumbs, layout, real routes)
- [x] 06-02-PLAN.md — Teams list page with sortable table and create dialog
- [x] 06-03-PLAN.md — Team detail page with member management
- [x] 06-04-PLAN.md — Human verification of all success criteria

### Phase 7: Complex Configuration
**Goal**: Users can configure notification policies and on-call schedules through visual builders
**Depends on**: Phase 6 (teams exist to reference in policies/schedules)
**Requirements**: POLICY-01, POLICY-02, POLICY-03, POLICY-04, POLICY-05, POLICY-06, POLICY-07, POLICY-08, POLICY-09, POLICY-10, SCHED-01, SCHED-02, SCHED-03, SCHED-04, SCHED-05, SCHED-06, SCHED-07, SCHED-08
**Success Criteria** (what must be TRUE):
  1. User can create notification policy and add escalation steps using visual form (not JSON)
  2. User can configure step timeout and target (team, schedule, or user) for each escalation step
  3. User can reorder policies by priority using drag-and-drop or position input
  4. User can create suppression window and see it listed on policies page
  5. User can create on-call schedule with weekly rotation of teams
  6. User can view schedule in calendar format showing which team is on-call each day
  7. "Who's on-call now" widget visible on dashboard shows current on-call team with countdown
  8. User can create shift override and see it reflected in calendar immediately
  9. Schedule calendar uses timezone-aware display (shows times in user's timezone)
**Plans**: 6 plans

Plans:
- [x] 07-01-PLAN.md — Install dnd-kit/cmdk and policies list with drag-drop reorder
- [x] 07-02-PLAN.md — Schedules list page with create dialog
- [x] 07-03-PLAN.md — Policy detail with escalation step builder (vertical timeline)
- [x] 07-04-PLAN.md — Schedule detail with monthly calendar and override creation
- [x] 07-05-PLAN.md — Suppression windows and on-call dashboard widget
- [x] 07-06-PLAN.md — Human verification of all success criteria

### Phase 8: Alert Management
**Goal**: Users can view, filter, search, acknowledge, and resolve alerts through the UI
**Depends on**: Phase 7 (policies and schedules provide context for alert detail)
**Requirements**: ALERT-01, ALERT-02, ALERT-03, ALERT-04, ALERT-05, ALERT-06, ALERT-07, ALERT-08, ALERT-09
**Success Criteria** (what must be TRUE):
  1. User can view alert list filtered by status (firing, acknowledged, resolved)
  2. User can filter alerts by severity and see filtered results update
  3. User can search alerts by title or label and see matching results
  4. Alert list updates automatically within 30 seconds when new alert arrives (polling)
  5. User can click alert row to navigate to detail page
  6. Alert detail page shows full context (source, labels, payload, matched policy, current on-call)
  7. Alert detail shows timeline of events in chronological order (fired, notifications, acknowledged, resolved)
  8. User can acknowledge alert from detail page and see status update immediately (optimistic update)
  9. User can resolve alert from detail page and see status update immediately
**Plans**: 4 plans (3 original + 1 gap closure)

Plans:
- [x] 08-01-PLAN.md — Alert list page with filters, search, polling, and row navigation
- [x] 08-02-PLAN.md — Alert detail page with timeline and acknowledge/resolve actions
- [x] 08-03-PLAN.md — Human verification of all success criteria
- [x] 08-04-PLAN.md — [GAP CLOSURE] Add matched policy and current on-call to alert detail

### Phase 9: Settings Hub
**Goal**: Users can configure preferences, integrations, and organization settings through the UI
**Depends on**: Phase 6 (establishes base patterns for forms and validation)
**Requirements**: PREF-01, PREF-02, PREF-03, PREF-04, PREF-05, PREF-06, INTEG-01, INTEG-02, INTEG-03, INTEG-04, INTEG-05, INTEG-06, INTEG-07, SETTINGS-01, SETTINGS-02, SETTINGS-03, SETTINGS-04, SETTINGS-05, SETTINGS-06, SETTINGS-07
**Success Criteria** (what must be TRUE):
  1. User can view their notification preferences showing configured channels per tier
  2. User can select notification channel (push, WhatsApp) for each escalation tier
  3. User can configure WhatsApp number and verify it using code sent via WhatsApp
  4. User can view list of webhook integrations with webhook URLs and activity stats
  5. User can copy webhook URL to clipboard with one click
  6. User can create new integration and see generated webhook URL
  7. User can view organization details and subscription status
  8. User can access Stripe billing portal from settings page
  9. User can view organization members
  10. User can invite new members to organization
  11. User can remove members from organization
**Plans**: 5 plans

Plans:
- [x] 09-01-PLAN.md — Settings shell with vertical tabs navigation
- [x] 09-02-PLAN.md — Notification preferences page with tier cards and WhatsApp verification
- [x] 09-03-PLAN.md — Integrations page with card grid, activity stats, and CRUD operations
- [x] 09-04-PLAN.md — Organization page with inline edit and billing portal
- [x] 09-05-PLAN.md — Organization member management (view, invite, remove)

</details>

<details>
<summary>v1.2 Marketing Site & Public Presence (Phases 10-17) - SHIPPED 2026-02-07</summary>

**Milestone Goal:** Create a full marketing website to attract and convert users, with SEO optimization, documentation, and a clear value proposition as the simpler PagerDuty alternative.

- [x] **Phase 10: Route Structure Foundation** - Parallel route groups for marketing and authenticated areas
- [x] **Phase 11: Marketing Layout** - Header, footer, and responsive marketing shell
- [x] **Phase 12: SEO Foundation** - Metadata, sitemap, robots, structured data, OG images
- [x] **Phase 13: Marketing Pages** - Home, Features, Pricing, Why NearIRM, Contact
- [x] **Phase 14: Documentation** - Fumadocs framework with getting started and feature docs
- [x] **Phase 15: Blog** - MDX blog with categories, RSS, and author attribution
- [x] **Phase 16: Polar Payment Integration** - Replace Stripe with Polar.sh for BetterAuth compatibility
- [x] **Phase 17: Organisation Billing & Plan Management** - Billing per organisation with plan selection and switching

### Phase 10: Route Structure Foundation
**Goal**: Marketing pages live at root (`/`), dashboard moves to `/dashboard`, parallel route groups enable distinct layouts
**Depends on**: Phase 9 (existing authenticated routes need restructuring)
**Requirements**: ROUTE-01, ROUTE-02, ROUTE-03, ROUTE-04, ROUTE-05
**Success Criteria** (what must be TRUE):
  1. Visitor sees marketing home page at root URL (`/`)
  2. Authenticated user accesses dashboard at `/dashboard`
  3. Login/signup redirects land on `/dashboard` after authentication
  4. Marketing pages share a common layout with marketing header and footer
  5. Authenticated pages retain existing sidebar layout
**Plans**: 3 plans (2 original + 1 gap closure)

Plans:
- [x] 10-01-PLAN.md — Create route groups, proxy.ts, login/signup pages, placeholder marketing home
- [x] 10-02-PLAN.md — Move authenticated pages to /dashboard/*, update all hrefs, cleanup
- [x] 10-03-PLAN.md — [GAP CLOSURE] Fix breadcrumb URLs missed in route migration

### Phase 11: Marketing Layout
**Goal**: Marketing pages have consistent header, footer, and responsive layout that works on mobile
**Depends on**: Phase 10 (route groups must exist before layout can be applied)
**Requirements**: LAYOUT-01, LAYOUT-02, LAYOUT-03, LAYOUT-04
**Success Criteria** (what must be TRUE):
  1. Marketing header displays logo and navigation links (Home, Features, Pricing, Docs, Blog)
  2. Marketing footer displays links, legal info, and social links
  3. Marketing pages render correctly on mobile (375px minimum width)
  4. Header CTA buttons navigate to signup/login pages
**Plans**: 2 plans

Plans:
- [x] 11-01-PLAN.md — Marketing header with scroll behavior and mobile navigation drawer
- [x] 11-02-PLAN.md — Marketing footer and layout integration with purple theme

### Phase 12: SEO Foundation
**Goal**: All marketing pages have proper SEO infrastructure for search engine visibility and social sharing
**Depends on**: Phase 11 (layout provides structure for meta tags)
**Requirements**: SEO-01, SEO-02, SEO-03, SEO-04, SEO-05, SEO-06
**Success Criteria** (what must be TRUE):
  1. Every marketing page has unique title and description meta tags
  2. Social sharing (Twitter, LinkedIn, Facebook) shows correct title, description, and image
  3. `/sitemap.xml` returns valid sitemap including all marketing pages, docs, and blog posts
  4. `/robots.txt` allows search engine crawling of marketing content
  5. Key pages (home, pricing, features) include JSON-LD structured data
  6. Blog posts and documentation pages generate dynamic OG images
**Plans**: 3 plans

Plans:
- [x] 12-01-PLAN.md — Install SEO packages, configure metadataBase in root layout
- [x] 12-02-PLAN.md — Create sitemap.ts, robots.ts, and Takumi OG image route
- [x] 12-03-PLAN.md — Add page metadata with canonical URLs and JSON-LD structured data

### Phase 13: Marketing Pages
**Goal**: Visitors can explore product value, pricing, and competitor comparison before signing up
**Depends on**: Phase 12 (SEO patterns must exist before creating content pages)
**Requirements**: HOME-01, HOME-02, HOME-03, HOME-04, HOME-05, FEAT-01, FEAT-02, FEAT-03, FEAT-04, PRICE-01, PRICE-02, PRICE-03, PRICE-04, PRICE-05, COMPARE-01, COMPARE-02, COMPARE-03, CONTACT-01, CONTACT-02, CONTACT-03
**Success Criteria** (what must be TRUE):
  1. Home page displays animated mockup showing alert notification flow (15-second loop)
  2. Home page clearly states value proposition as simpler PagerDuty alternative
  3. Features page shows capability grid with icons and integration logos
  4. Pricing page displays single tier with monthly/annual toggle and FAQ
  5. "Why NearIRM" page explains pain points with enterprise tools and shows comparison table
  6. Contact page has working form that delivers submissions via email
**Plans**: 6 plans

Plans:
- [x] 13-01-PLAN.md — Home page with animated hero, value proposition, and CTAs
- [x] 13-02-PLAN.md — Features page with capability grid and comparison table
- [x] 13-03-PLAN.md — Pricing page with toggle, FAQ, and cost comparison
- [x] 13-04-PLAN.md — Why NearIRM page with pain points narrative
- [x] 13-05-PLAN.md — Contact page with Turnstile form and email delivery
- [x] 13-06-PLAN.md — Sitemap update and visual verification checkpoint

### Phase 14: Documentation
**Goal**: Users can find getting started guides, feature documentation, and API reference
**Depends on**: Phase 11 (documentation uses marketing layout for consistency)
**Requirements**: DOCS-01, DOCS-02, DOCS-03, DOCS-04, DOCS-05, DOCS-06
**Success Criteria** (what must be TRUE):
  1. Documentation site at `/docs` has sidebar navigation for browsing sections
  2. User can search documentation and find relevant pages
  3. Getting started guide walks new users through initial setup
  4. Feature documentation covers policies, schedules, integrations, and alerts
  5. API reference documents webhook formats with examples
  6. Migration from PagerDuty guide helps users switch from competitor
**Plans**: 5 plans

Plans:
- [x] 14-01-PLAN.md — Fumadocs infrastructure with sidebar and Orama search
- [x] 14-02-PLAN.md — Getting Started guide (overview, installation, quick start)
- [x] 14-03-PLAN.md — Feature documentation (policies, schedules, integrations, alerts)
- [x] 14-04-PLAN.md — API reference and migration guides (PagerDuty, Opsgenie)
- [x] 14-05-PLAN.md — Sitemap update and verification checkpoint

### Phase 15: Blog
**Goal**: Marketing team can publish SEO-optimized blog posts to drive organic traffic
**Depends on**: Phase 12 (blog posts need SEO infrastructure for meta tags and OG images)
**Requirements**: BLOG-01, BLOG-02, BLOG-03, BLOG-04, BLOG-05
**Success Criteria** (what must be TRUE):
  1. Blog index at `/blog` lists posts with category filtering
  2. Individual blog posts render MDX content with proper styling
  3. RSS feed at `/blog/rss.xml` or `/feed.xml` is valid and includes all posts
  4. Blog posts display author name and avatar
  5. Blog posts are stored as MDX files in the repository (not database)
**Plans**: 4 plans

Plans:
- [x] 15-01-PLAN.md — Blog infrastructure with Content Collections schema and configs
- [x] 15-02-PLAN.md — Blog index page with magazine layout and category filtering
- [x] 15-03-PLAN.md — Individual blog post pages with TOC and related posts
- [x] 15-04-PLAN.md — RSS feed, sitemap integration, and verification

### Phase 16: Polar Payment Integration
**Goal**: Polar.sh replaces Stripe as the payment provider, fully integrated with BetterAuth for seamless subscription management
**Depends on**: Phase 15 (all marketing and core features complete before payment migration)
**Requirements**: POLAR-01, POLAR-02, POLAR-03, POLAR-04, POLAR-05
**Success Criteria** (what must be TRUE):
  1. Polar.sh SDK installed and configured with BetterAuth integration
  2. Subscription checkout flow works end-to-end (user can subscribe)
  3. Billing portal accessible from settings page (replaces Stripe portal)
  4. Webhook handlers process Polar events (subscription created, cancelled, updated)
  5. Existing Stripe code and references fully removed from codebase
  6. Production environment configured with Polar credentials
**Plans**: 4 plans

Plans:
- [x] 16-01-PLAN.md — Swap Stripe packages for Polar, update env vars, deprecate DB columns
- [x] 16-02-PLAN.md — Replace BetterAuth Stripe plugin with Polar plugin, create webhook handler
- [x] 16-03-PLAN.md — Update billing UI for Polar checkout/portal, create Welcome to Pro page
- [x] 16-04-PLAN.md — Pricing page checkout, enhanced billing details, Stripe code cleanup

### Phase 17: Organisation Billing & Plan Management
**Goal**: Billing is scoped to organisations (not individual users), with the ability to select and change subscription plans per organisation
**Depends on**: Phase 16 (Polar payment integration must be in place)
**Requirements**: [To be defined]
**Success Criteria** (what must be TRUE):
  1. Subscription is tied to organisation, not individual user
  2. Organisation admin can select a plan (monthly/yearly) for their organisation
  3. Organisation admin can change/upgrade/downgrade the plan
  4. All organisation members inherit the subscription status from their organisation
  5. Billing portal and subscription management are organisation-scoped
**Plans**: 3 plans

Plans:
- [x] 17-01-PLAN.md — Backend foundation: trial auto-start, owner guard, billing router
- [x] 17-02-PLAN.md — Global subscription banner, plan selection UI, role-aware org settings
- [x] 17-03-PLAN.md — Plan change and cancellation confirmation dialogs

</details>

<details>
<summary>v1.3 End-to-End Test Suite (Phases 18-24) - SHIPPED 2026-02-09</summary>

**Milestone Goal:** Comprehensive E2E test suite covering every user flow -- authentication, marketing pages, dashboard CRUD, billing, and webhook ingestion -- running against production builds in CI with reliable fixtures, external service mocking, and cross-tenant security validation.

- [x] **Phase 18: Test Infrastructure Foundation** - Production build testing, DB cleanup, hydration helpers, CI pipeline
- [x] **Phase 19: Test Data & Fixtures** - Authenticated user and org-scoped Playwright fixtures
- [x] **Phase 20: External Service Mocking** - HTTP mock servers for Polar/WAHA, BullMQ job verification
- [x] **Phase 21: Auth & Marketing Tests** - All auth flows and marketing page smoke tests (shipped 2026-02-08)
- [x] **Phase 22: Dashboard CRUD Tests** - Every dashboard CRUD operation with page object models
- [x] **Phase 23: Billing Flow Tests** - Complete billing lifecycle with mocked Polar (shipped 2026-02-09)
- [x] **Phase 24: Integration & Advanced Tests** - Webhook ingestion, cross-tenant security, escalation timing (shipped 2026-02-09)

### Phase 18: Test Infrastructure Foundation
**Goal**: E2E tests run against production builds with reliable database cleanup, hydration-aware helpers, and a green CI pipeline
**Depends on**: Phase 17 (all application features complete)
**Requirements**: INFRA-01, INFRA-02, INFRA-03, INFRA-04, INFRA-05, INFRA-06, INFRA-07
**Success Criteria** (what must be TRUE):
  1. Running `pnpm test:e2e` executes tests against a production build (`next build` + `next start`), not the dev server
  2. After a test completes, all test-created data is removed from the database including BetterAuth sessions, accounts, org memberships, and all domain tables (verified by row count query)
  3. Tests that click buttons on Server Components do not suffer "click had no effect" failures due to hydration timing (hydration-aware wait strategy in place)
  4. GitHub Actions CI workflow runs the full E2E suite with MySQL and Redis service containers and reports pass/fail status on PRs
  5. Global teardown terminates all child processes (Next.js server, mock servers) within 10 seconds with no zombie processes remaining
**Plans**: 4 plans

Plans:
- [x] 18-01-PLAN.md — Playwright upgrade, webServer production builds, process cleanup
- [x] 18-02-PLAN.md — FK-aware database cleanup utility and base fixture
- [x] 18-03-PLAN.md — Hydration-aware test helpers and HydrationMarker component
- [x] 18-04-PLAN.md — GitHub Actions CI with Redis service container, env config

### Phase 19: Test Data & Fixtures
**Goal**: Reusable Playwright fixtures provide authenticated user and org-scoped contexts so tests can focus on behavior, not setup boilerplate
**Depends on**: Phase 18 (infrastructure must be reliable before building fixtures on top)
**Requirements**: FIX-01, FIX-02, FIX-03, FIX-04, FIX-05
**Success Criteria** (what must be TRUE):
  1. A test using the `authenticated` fixture starts with a logged-in user session without any manual login steps in the test body
  2. A test using the `orgContext` fixture starts with a user who belongs to an organization with at least one team, ready for dashboard operations
  3. Two tests running in parallel on different workers create data with distinct prefixes and never collide (verified by running suite with `--workers=4`)
  4. After database seeding in a fixture, navigating to a dashboard page shows the seeded data without stale tRPC cache responses
**Plans**: 2 plans

Plans:
- [x] 19-01-PLAN.md — Install faker.js, create test data factories and cache invalidation helpers
- [x] 19-02-PLAN.md — Create authenticated and org-context Playwright fixtures

### Phase 20: External Service Mocking
**Goal**: External services (Polar, WAHA) are mocked via HTTP servers so tests never hit real APIs, and BullMQ job results are verifiable through database polling
**Depends on**: Phase 18 (CI must be running before adding mock server lifecycle)
**Requirements**: MOCK-01, MOCK-02, MOCK-03, MOCK-04, MOCK-05
**Success Criteria** (what must be TRUE):
  1. A test that triggers a Polar checkout receives a mock response from localhost:3001 instead of the real Polar API (verified by mock server request log)
  2. A test that triggers a WhatsApp notification receives a mock response from localhost:3002 instead of the real WAHA API
  3. A test can call `waitForJobCompletion()` and reliably detect when a BullMQ job has finished processing by polling the database for expected state changes
  4. A test can use `page.route()` to intercept browser-side API calls and return controlled responses without starting additional servers
  5. A test can replay a Polar webhook event (subscription created, cancelled) and verify the application processes it correctly
**Plans**: 2 plans

Plans:
- [x] 20-01-PLAN.md -- Polar and WAHA HTTP mock servers with global setup/teardown lifecycle
- [x] 20-02-PLAN.md -- Job polling utilities, webhook replay, and page.route() helper patterns

### Phase 21: Auth & Marketing Tests
**Goal**: All authentication flows and every marketing page have E2E test coverage confirming they load correctly and function as expected
**Depends on**: Phase 19 (fixtures needed for authenticated flows), Phase 20 (mock servers for email-dependent auth flows)
**Requirements**: AUTH-01, AUTH-02, AUTH-03, AUTH-04, AUTH-05, AUTH-06, AUTH-07, MKT-01, MKT-02, MKT-03, MKT-04, MKT-05, MKT-06, MKT-07, MKT-08, MKT-09
**Success Criteria** (what must be TRUE):
  1. A new user can sign up with email and password, land on the dashboard, and their session persists across page navigations
  2. An existing user can sign in, and an unauthenticated visitor is redirected to login when accessing a protected route
  3. Magic link login, password reset, and email verification flows complete end-to-end (email extracted from test infrastructure, link clicked, session established)
  4. Every marketing page (home, features, pricing, why-nearirm, contact) loads without errors and displays its primary content
  5. Documentation pages render with sidebar navigation and search returns results, blog index lists posts with category filtering, and individual blog posts render correctly
**Plans**: 3 plans

Plans:
- [x] 21-01-PLAN.md -- Protected route redirect and session persistence tests (AUTH-06, AUTH-07)
- [x] 21-02-PLAN.md -- Marketing page content tests: home, features, pricing, why-nearirm, contact, navigation (MKT-01 through MKT-06)
- [x] 21-03-PLAN.md -- Documentation navigation/search and blog index/post tests (MKT-07, MKT-08, MKT-09)

### Phase 22: Dashboard CRUD Tests
**Goal**: Every dashboard CRUD operation has E2E test coverage confirming create, read, update, and delete work through the UI
**Depends on**: Phase 19 (org-scoped fixtures required for all dashboard tests)
**Requirements**: CRUD-01, CRUD-02, CRUD-03, CRUD-04, CRUD-05, CRUD-06, CRUD-07, CRUD-08, CRUD-09, CRUD-10, CRUD-11, CRUD-12, CRUD-13, CRUD-14
**Success Criteria** (what must be TRUE):
  1. User can create, view, edit, and delete a team, and add/remove team members -- all changes reflected in the UI immediately
  2. User can create a notification policy with matching rules, add escalation steps with timeouts, reorder policies by priority, and create suppression windows
  3. User can create an on-call schedule with weekly rotation, view the calendar showing team assignments, and create shift overrides that appear on the calendar
  4. Alert list displays with status filtering, and alert detail page shows timeline with working acknowledge and resolve actions
  5. User can create and manage webhook integrations, update notification preferences per tier, and view organization settings with member list
**Plans**: 5 plans
  - [x] 22-01-PLAN.md -- Teams CRUD and member management tests (CRUD-01, CRUD-02)
  - [x] 22-02-PLAN.md -- Alert list and detail tests with factory (CRUD-10, CRUD-11)
  - [x] 22-03-PLAN.md -- Policy CRUD and suppression window tests (CRUD-03, CRUD-04, CRUD-05, CRUD-06)
  - [x] 22-04-PLAN.md -- Schedule CRUD, calendar, and shift override tests (CRUD-07, CRUD-08, CRUD-09)
  - [x] 22-05-PLAN.md -- Integrations, notification preferences, and org settings tests (CRUD-12, CRUD-13, CRUD-14)

### Phase 23: Billing Flow Tests
**Goal**: The complete billing lifecycle is tested end-to-end with mocked Polar, from trial start through checkout, plan changes, and cancellation
**Depends on**: Phase 20 (Polar mock server required), Phase 19 (org fixtures for billing context)
**Requirements**: BILL-01, BILL-02, BILL-03, BILL-04, BILL-05, BILL-06, BILL-07
**Success Criteria** (what must be TRUE):
  1. A newly created organization starts with a 14-day trial automatically, and the subscription banner reflects trial status on dashboard pages
  2. An organization owner can initiate checkout via mocked Polar and see the subscription status update after webhook confirmation
  3. Plan selection UI displays monthly and yearly options with correct pricing, and an owner can change plans (upgrade/downgrade) through the mocked flow
  4. An organization owner can cancel their subscription with confirmation dialog, and the cancellation is reflected in the UI
  5. A non-owner member sees read-only billing information with no management actions available
**Plans**: 6 plans (4 original + 2 gap closure)
  - [x] 23-01-PLAN.md -- Trial flow and subscription banner tests (BILL-01, BILL-07)
  - [x] 23-02-PLAN.md -- Plan selection UI and checkout flow tests (BILL-02, BILL-03)
  - [x] 23-03-PLAN.md -- Plan change, cancellation, and role-based access tests (BILL-04, BILL-05, BILL-06)
  - [x] 23-04-PLAN.md -- Gap closure: webhook confirmation for checkout and plan change flows (BILL-02, BILL-04)
  - [x] 23-05-PLAN.md -- [GAP CLOSURE] Fix tRPC mixed-batch JSONL streaming and BetterAuth mock URL patterns
  - [x] 23-06-PLAN.md -- [GAP CLOSURE] Fix periodEnd prop and verify all 24 billing tests pass

### Phase 24: Integration & Advanced Tests
**Goal**: Webhook ingestion, cross-tenant data isolation, and escalation timing are validated end-to-end
**Depends on**: Phase 20 (mock servers for webhook simulation), Phase 22 (CRUD tests establish base patterns and page objects)
**Requirements**: ADV-01, ADV-02, ADV-03, ADV-04, ADV-05
**Success Criteria** (what must be TRUE):
  1. A Grafana Alert Manager webhook payload sent to the integration endpoint results in an alert appearing in the alert list UI
  2. A generic webhook payload sent to the integration endpoint results in an alert appearing in the alert list UI
  3. An organization's data (teams, policies, alerts, schedules) is not visible to a user authenticated in a different organization
  4. Escalation steps fire in sequence after configured timeouts (simulated via clock advancement or accelerated timers)
  5. Acknowledging an alert stops the escalation chain -- no further escalation steps execute after acknowledgment
**Plans**: 3 plans

Plans:
- [x] 24-01-PLAN.md — Worker lifecycle, webhook helpers, and Grafana/generic webhook ingestion tests (ADV-01, ADV-02)
- [x] 24-02-PLAN.md — Multi-org fixture and cross-tenant data isolation tests (ADV-03)
- [x] 24-03-PLAN.md — Escalation timing progression and acknowledgment halt tests (ADV-04, ADV-05)

</details>

### v1.4 Drizzle to Prisma Migration (Shipped 2026-02-12)

**Milestone Goal:** Replace Drizzle ORM with Prisma across the entire codebase, cleaning up schema inconsistencies and leveraging Prisma's type-safe relation queries, generated Zod schemas, and built-in validation. This is a foundational data layer swap executed through an Expand-and-Contract pattern: introspect existing schema, run dual-ORM during transition, migrate incrementally, then remove Drizzle dependencies.

- [x] **Phase 25: Schema Foundation & Introspection** - Prisma schema from MySQL, enum consolidation, JSON type preservation
- [x] **Phase 26: Client Infrastructure & Dual-ORM Context** - Prisma Client singleton, connection pooling, tRPC dual-ORM bridge
- [x] **Phase 27: Router Migration** - All tRPC routers from Drizzle to Prisma with relation queries
- [x] **Phase 28: Worker Migration** - BullMQ workers using Prisma with ESM compatibility
- [x] **Phase 29: Auth Migration** - Better Auth Prisma adapter with schema regeneration
- [x] **Phase 30: Test Migration** - E2E fixtures and helpers using Prisma client
- [x] **Phase 31: Cleanup & Enhancements** - Drizzle removal, Zod auto-generation, nested writes

## Phase Details

### Phase 25: Schema Foundation & Introspection
**Goal**: Prisma schema matching existing MySQL database with consolidated enums, JSON type safety, and baseline migration
**Depends on**: Phase 24 (v1.3 complete, all E2E tests passing as baseline)
**Requirements**: SCHEMA-01, SCHEMA-02, SCHEMA-03, SCHEMA-04, SCHEMA-05, SCHEMA-06, SCHEMA-07
**Success Criteria** (what must be TRUE):
  1. Running `npx prisma generate` produces Prisma Client types matching all existing database tables
  2. All MySQL enums are consolidated into reusable Prisma enum declarations (no duplicate enum definitions like `alert_state` and `alert_audit_log_alert_state`)
  3. All JSON columns have TypeScript type annotations via prisma-json-types-generator (discriminated unions preserved for `TargetConfig`, `MatchingRules`, alert payloads)
  4. All relations have correct names and inverse sides matching Drizzle semantics (e.g., `acknowledgedByUser` not generic `user`)
  5. Baseline migration created and marked as applied without executing DDL (existing data preserved, `_prisma_migrations` table initialized)
  6. Dead tables and columns identified in migration notes (cleanup deferred to Phase 31)
  7. Prisma schema follows consistent naming conventions (camelCase fields, PascalCase models)
**Plans**: 3 plans

Plans:
- [x] 25-01-PLAN.md — Install Prisma, introspect MySQL, consolidate enums, apply naming conventions
- [x] 25-02-PLAN.md — Restore semantic relation names, add JSON type annotations, document dead columns
- [x] 25-03-PLAN.md — Generate Prisma Client, create baseline migration, mark as applied

### Phase 26: Client Infrastructure & Dual-ORM Context
**Goal**: Prisma Client singleton operational with connection pooling, and tRPC context exposes both Drizzle and Prisma for incremental migration
**Depends on**: Phase 25 (Prisma schema must exist before client instantiation)
**Requirements**: INFRA-01, INFRA-02, INFRA-03, INFRA-04
**Success Criteria** (what must be TRUE):
  1. Prisma Client singleton instantiated in `src/server/db.ts` with globalThis cache preventing multiple instances
  2. MySQL driver adapter configured with connection pooling (mariadb driver via @prisma/adapter-mariadb)
  3. tRPC context provides both `ctx.db` (Drizzle) and `ctx.prisma` (Prisma) simultaneously
  4. cuid2 ID generation works via prisma-extension-cuid2 for models with `@default(cuid2())` annotations
  5. Next.js dev server HMR does not exhaust connection pool (verified by repeated page refreshes)
  6. All existing tRPC procedures continue working with Drizzle (`ctx.db`) unchanged
**Plans**: 2 plans

Plans:
- [x] 26-01-PLAN.md — Install deps, create Prisma Client singleton with mariadb adapter and cuid2 extension
- [x] 26-02-PLAN.md — Add Prisma to tRPC context, verify full application build

### Phase 27: Router Migration
**Goal**: All tRPC routers migrated from Drizzle queries to Prisma client with type-safe relation loading and transaction support
**Depends on**: Phase 26 (dual-ORM context must exist before router migration)
**Requirements**: ROUTER-01, ROUTER-02, ROUTER-03, ROUTER-04
**Success Criteria** (what must be TRUE):
  1. All 10+ tRPC routers (alert, billing, delivery, integrations, policies, preferences, schedules, target, teams) use Prisma client exclusively (no `ctx.db` references)
  2. All relation queries use Prisma `include` or `select` with correct TypeScript inference (no manual type assertions needed)
  3. All transaction patterns work identically with Prisma `$transaction` (atomic operations preserved)
  4. All conditional/idempotent updates use Prisma `updateMany` with complex `where` clauses (e.g., acknowledge only if not already acknowledged)
  5. All existing E2E dashboard CRUD tests pass without modification (Phase 22 tests validate router behavior)
  6. tRPC context no longer references `ctx.db` (Drizzle client removed from context)
**Plans**: 4 plans

Plans:
- [x] 27-01-PLAN.md — Migrate delivery.ts, target.ts, integrations.ts to Prisma (simple routers + SQL aggregation)
- [x] 27-02-PLAN.md — Migrate preferences.ts, teams.ts to Prisma (upsert patterns + transactions + audit helper)
- [x] 27-03-PLAN.md — Migrate schedules.ts, policies.ts to Prisma (nested includes + transactions + target validation)
- [x] 27-04-PLAN.md — Migrate alert.ts, org-guard.ts, subscription-helpers.ts to Prisma (deep relations + middleware)

### Phase 28: Worker Migration
**Goal**: All BullMQ workers migrated to Prisma with alert processing pipeline working end-to-end and ESM compatibility verified
**Depends on**: Phase 27 (routers must be stable before workers, as workers may call router logic)
**Requirements**: WORKER-01, WORKER-02, WORKER-03
**Success Criteria** (what must be TRUE):
  1. All BullMQ workers (alert ingestion, notification delivery, escalation, resolution) use Prisma queries exclusively
  2. Alert processing pipeline works end-to-end: webhook ingestion → normalization → policy matching → escalation → notification delivery
  3. Prisma 7 ESM compatibility verified for all worker entry points (workers start without module resolution errors)
  4. Worker job retry behavior works correctly with Prisma transactions (failed jobs can retry without state corruption)
  5. All existing E2E integration tests pass (Phase 24 webhook ingestion and escalation timing tests validate worker behavior)
**Plans**: 3 plans

Plans:
- [x] 28-01-PLAN.md — Migrate leaf helpers (audit, tokens, auth, preferences/resolve, schedules/resolve, suppression, send) to Prisma
- [x] 28-02-PLAN.md — Migrate core pipeline (acknowledge, resolve, match, escalation) to Prisma with transactions
- [x] 28-03-PLAN.md — Migrate worker entry points (worker.ts, notification.ts, resolution.ts) to Prisma and verify ESM

### Phase 29: Auth Migration
**Goal**: Better Auth configured with Prisma adapter, auth schema regenerated, and all authentication flows verified
**Depends on**: Phase 28 (critical path workers proven stable before touching auth)
**Requirements**: AUTH-01, AUTH-02, AUTH-03
**Success Criteria** (what must be TRUE):
  1. Better Auth configured with `prismaAdapter(prisma)` replacing `drizzleAdapter(db, { schema })`
  2. Auth schema regenerated for Prisma (all Better Auth tables defined in `prisma/schema/better-auth.prisma`)
  3. All auth flows verified: login, signup, magic link, password reset, email verification, org membership
  4. All existing E2E auth tests pass (Phase 21 auth flow tests validate Better Auth integration)
  5. Session persistence works across page navigations (verified by E2E tests)
**Plans**: 2 plans

Plans:
- [x] 29-01-PLAN.md — Swap Better Auth adapter from Drizzle to Prisma, migrate inline queries, update auth:generate script
- [x] 29-02-PLAN.md — Migrate E2E auth helpers (auth-helpers.ts, db-helpers.ts) from Drizzle to Prisma

### Phase 30: Test Migration
**Goal**: E2E test helpers, fixtures, and cleanup utilities use Prisma client, and all existing E2E tests pass
**Depends on**: Phase 29 (application must be fully migrated before test infrastructure)
**Requirements**: TEST-01, TEST-02, TEST-03, TEST-04
**Success Criteria** (what must be TRUE):
  1. E2E test helpers and factories use Prisma client API for database operations (e.g., `prisma.alert.create()` instead of `db.insert()`)
  2. E2E cleanup utilities use FK-aware Prisma deletion patterns (cascade deletes, relation loading)
  3. All existing E2E tests pass against Prisma-backed data layer (all 60+ tests from v1.3 green)
  4. CI pipeline runs `prisma generate` and `prisma migrate deploy` in build step before tests
  5. Global setup uses Prisma for data seeding and cleanup (no Drizzle references in `e2e/setup/`)
**Plans**: 3 plans

Plans:
- [x] 30-01-PLAN.md — Cleanup utility, global setup, and CI pipeline migration to Prisma
- [x] 30-02-PLAN.md — Fixtures (org-context, multi-org) and seeders (alert-factory, webhook-helpers) migration
- [x] 30-03-PLAN.md — Remaining utilities (escalation, job helpers), cross-tenant spec, and final Drizzle audit

### Phase 31: Cleanup & Enhancements
**Goal**: Drizzle fully removed, Zod schemas auto-generated from Prisma models, and nested writes refactored where beneficial
**Depends on**: Phase 30 (all code paths verified with Prisma before Drizzle removal)
**Requirements**: CLEAN-01, CLEAN-02, CLEAN-03, CLEAN-04, ENHANCE-01, ENHANCE-02, ENHANCE-03
**Success Criteria** (what must be TRUE):
  1. All Drizzle dependencies removed from `package.json` (`drizzle-orm`, `drizzle-zod`, `drizzle-kit`)
  2. All Drizzle schema files, config, and migration directory deleted (`src/server/db/schema/`, `drizzle.config.ts`, `drizzle/`)
  3. Dual-ORM context code removed from tRPC (only `ctx.prisma` remains, renamed to `ctx.db` for consistency)
  4. CLAUDE.md and project documentation updated for Prisma (database commands, schema patterns)
  5. Zod schemas auto-generated from Prisma models via prisma-zod-generator (replaces manual `src/lib/schemas/`)
  6. Manual Zod schema files replaced with generated schema imports (validation uses generated types)
  7. Alert creation refactored to use Prisma nested writes where it simplifies code (e.g., `create({ data: { escalations: { create: {...} } } })`)
**Plans**: 3 plans

Plans:
- [x] 31-01-PLAN.md — Migrate last Drizzle code (shift-swap, resolve test, db-helpers) and rename ctx.prisma to ctx.db
- [x] 31-02-PLAN.md — Remove Drizzle dependencies/files/config and install prisma-zod-generator
- [x] 31-03-PLAN.md — Replace manual schemas with generated imports, nested writes, and CLAUDE.md update

## Progress

**Execution Order:**
- v1.0 Backend: Phases 1 → 2 → 3 → 4 → 5 (Complete)
- v1.1 Frontend UI: Phases 6 → 7 → 8 → 9 (Complete)
- v1.2 Marketing Site: Phases 10 → 11 → 12 → 13 → 14 → 15 → 16 → 17 (Complete)
- v1.3 E2E Test Suite: Phases 18 → 19 → 20 → 21 → 22 → 23 → 24 (Complete)
- v1.4 Prisma Migration: Phases 25 → 26 → 27 → 28 → 29 → 30 → 31

| Phase | Milestone | Plans Complete | Status | Completed |
|-------|-----------|----------------|--------|-----------|
| 1. Infrastructure & Teams | v1.0 | 4/4 | Complete | 2026-01-24 |
| 2. Alert Ingestion | v1.0 | 6/6 | Complete | 2026-01-27 |
| 3. Schedules & User Preferences | v1.0 | 10/10 | Complete | 2026-01-29 |
| 4. Notification Policies | v1.0 | 5/5 | Complete | 2026-01-29 |
| 5. Alert Lifecycle & Escalation | v1.0 | 7/7 | Complete | 2026-01-29 |
| 6. Foundation Pages | v1.1 | 4/4 | Complete | 2026-01-31 |
| 7. Complex Configuration | v1.1 | 6/6 | Complete | 2026-01-31 |
| 8. Alert Management | v1.1 | 4/4 | Complete | 2026-01-31 |
| 9. Settings Hub | v1.1 | 5/5 | Complete | 2026-01-31 |
| 10. Route Structure Foundation | v1.2 | 3/3 | Complete | 2026-01-31 |
| 11. Marketing Layout | v1.2 | 2/2 | Complete | 2026-02-01 |
| 12. SEO Foundation | v1.2 | 3/3 | Complete | 2026-02-01 |
| 13. Marketing Pages | v1.2 | 6/6 | Complete | 2026-02-01 |
| 14. Documentation | v1.2 | 5/5 | Complete | 2026-02-01 |
| 15. Blog | v1.2 | 4/4 | Complete | 2026-02-02 |
| 16. Polar Payment Integration | v1.2 | 4/4 | Complete | 2026-02-05 |
| 17. Organisation Billing & Plan Management | v1.2 | 3/3 | Complete | 2026-02-07 |
| 18. Test Infrastructure Foundation | v1.3 | 4/4 | Complete | 2026-02-08 |
| 19. Test Data & Fixtures | v1.3 | 2/2 | Complete | 2026-02-08 |
| 20. External Service Mocking | v1.3 | 2/2 | Complete | 2026-02-08 |
| 21. Auth & Marketing Tests | v1.3 | 3/3 | Complete | 2026-02-08 |
| 22. Dashboard CRUD Tests | v1.3 | 5/5 | Complete | 2026-02-09 |
| 23. Billing Flow Tests | v1.3 | 6/6 | Complete | 2026-02-09 |
| 24. Integration & Advanced Tests | v1.3 | 3/3 | Complete | 2026-02-09 |
| 25. Schema Foundation & Introspection | v1.4 | 3/3 | Complete | 2026-02-11 |
| 26. Client Infrastructure & Dual-ORM Context | v1.4 | 2/2 | Complete | 2026-02-11 |
| 27. Router Migration | v1.4 | 4/4 | Complete | 2026-02-11 |
| 28. Worker Migration | v1.4 | 3/3 | Complete | 2026-02-12 |
| 29. Auth Migration | v1.4 | 2/2 | Complete | 2026-02-12 |
| 30. Test Migration | v1.4 | 3/3 | Complete | 2026-02-12 |
| 31. Cleanup & Enhancements | v1.4 | 3/3 | Complete | 2026-02-12 |
