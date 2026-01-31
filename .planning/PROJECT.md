# NIR-IRM

## What This Is

NIR-IRM is a SaaS alert notification system for incident response management. It ingests alerts from external sources (Grafana Alert Manager, webhooks), routes them through configurable notification policies, and delivers notifications to on-call team members via their preferred channels. Think PagerDuty, but focused on the 80% that matters without the feature bloat and inflated pricing.

## Core Value

Alerts reach the right person, reliably, every time. The notification routing and delivery loop must work flawlessly — everything else is secondary.

## Requirements

### Validated

<!-- Shipped and confirmed working in current codebase. -->

**Foundation (pre-v1.0):**
- ✓ User authentication (email/password, magic links, sessions)
- ✓ Email verification and password reset flows
- ✓ Multi-tenant organization support with membership
- ✓ Stripe subscription billing with trial support
- ✓ Email notifications via SMTP/Nodemailer
- ✓ Web push notifications
- ✓ Slack webhook notifications
- ✓ Generic webhook notifications
- ✓ Basic alert CRUD within organizations
- ✓ Notification target management
- ✓ Delivery tracking and history
- ✓ PWA with service worker support

**v1.0 Backend — Complete:**
- ✓ Teams within organizations (create, manage members) — Phase 1
- ✓ Users can belong to multiple teams — Phase 1
- ✓ User notification preferences (standard vs important channels) — Phase 3
- ✓ Grafana Alert Manager webhook receiver — Phase 2
- ✓ Generic webhook receiver for other sources — Phase 2
- ✓ Alert deduplication by incident key — Phase 2
- ✓ Alert parsing and normalization (severity, labels) — Phase 2
- ✓ Notification policies with matching rules — Phase 4
- ✓ Policy steps with escalation and timeouts — Phase 4
- ✓ Steps target teams directly or reference schedules — Phase 4
- ✓ Standard vs important notification tiers — Phase 4
- ✓ Suppression rules for maintenance windows — Phase 4
- ✓ Weekly team rotation schedules — Phase 3
- ✓ Schedule resolution (who's on-call now) — Phase 3
- ✓ Shift swap functionality — Phase 3
- ✓ WhatsApp messaging via WAHA — Phase 3
- ✓ Alert acknowledgment flow — Phase 5
- ✓ Auto-resolve after timeout — Phase 5
- ✓ External resolution via webhook — Phase 5
- ✓ Alert lifecycle tracking (firing → acknowledged → resolved) — Phase 5
- ✓ Re-escalation on acknowledgment timeout — Phase 5
- ✓ Delivery confirmation tracking — Phase 5

**v1.1 Frontend UI — Complete:**
- ✓ Teams management page (create teams, manage members) — Phase 6
- ✓ Alert list with filtering and search — Phase 8
- ✓ Alert detail page with lifecycle actions (acknowledge, resolve) — Phase 8
- ✓ Notification policies page (create, edit, steps, ordering, suppression) — Phase 7
- ✓ Schedules page (rotations, calendar view, shift swaps) — Phase 7
- ✓ Integrations page (webhook configuration for Grafana, generic) — Phase 9
- ✓ User preferences page (notification channel settings) — Phase 9
- ✓ Organization settings (billing, org details, members) — Phase 9
- ✓ Dashboard with on-call widget — Phase 7
- ✓ Sidebar navigation with real routes — Phase 6

### Active

<!-- Current scope. Building toward these for v1.2. -->

## Current Milestone: v1.2 Marketing Site & Public Presence

**Goal:** Create a full marketing website to attract and convert users, with SEO optimization, documentation, and a clear value proposition as the simpler PagerDuty alternative.

**Target features:**
- Landing page with animated mockup hero showing alert flow
- Features page showcasing NearIRM capabilities
- Pricing page (14-day trial → paid subscription)
- Full knowledge base documentation (dedicated docs framework)
- Static MDX blog with SEO optimization
- "Why NearIRM" page positioning against competitors
- Contact page with form
- Technical SEO (structured data, sitemap, meta tags, Open Graph)
- Content SEO (high-value keywords, competitor keyword targeting)
- Trial expiry handling (read-only mode after 14 days)

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- Complex schedule layers (day/night/weekend shifts) — simple rotations sufficient for v1
- Mobile native app — PWA provides push notifications, native app is future
- Real-time chat/collaboration — not core to alert routing
- Incident timeline/postmortems — focus on alerting, not incident management
- SMS notifications — requires carrier integration, start with email/push/Slack/webhooks
- OAuth/SSO login — email/password and magic links sufficient for v1
- On-call calendar integrations (Google Calendar, etc.) — v2 feature
- CMS-managed blog — static MDX is sufficient, keeps deployment simple
- Multi-language support — English only for v1.2
- Video content/tutorials — focus on written docs first

## Context

**Technical environment:**
- Next.js 16 + React 19 frontend with App Router
- tRPC API layer with React Query
- MySQL database with Drizzle ORM
- Better Auth for authentication/authorization
- Four notification channels (email, push, Slack, WhatsApp)
- PWA with Serwist service workers
- shadcn/ui component library with Tailwind CSS v4

**Prior work:**
- v1.0 backend complete: full alerting loop (ingest → route → notify → escalate → acknowledge)
- v1.1 frontend complete: all management UIs (teams, policies, schedules, alerts, settings)
- Dashboard with on-call widget, alert filtering, timeline views
- Stripe billing integration with trial support

**Key gaps to address (v1.2):**
- No public-facing marketing presence (root page is auth redirect)
- No documentation for users or API
- No SEO infrastructure
- Trial expiry doesn't enforce read-only mode
- Product positioning not communicated to visitors

## Constraints

- **Tech stack**: Continue with Next.js/tRPC/Drizzle/MySQL — don't introduce new frameworks
- **Multi-tenancy**: All new features must be organization-scoped
- **Subscription**: Write operations should respect existing subscription guard pattern
- **Notification channels**: Build on existing sender implementations, don't replace
- **Compatibility**: External webhook format should follow Grafana Alert Manager conventions where possible

## Key Decisions

<!-- Decisions that constrain future work. Add throughout project lifecycle. -->

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Simple weekly rotations only | Reduces schedule complexity, covers 80% use case | ✓ Good |
| Standard vs Important notification tiers | User controls urgency without per-alert configuration | ✓ Good |
| Policy-based routing over direct assignment | Enables automation and reduces manual intervention | ✓ Good |
| No SMS in v1 | Carrier integration complexity, other channels sufficient | ✓ Good |
| Keep existing dashboard layout | User likes current sidebar structure | — Pending |
| shadcn/ui component library | Already established, consistent with existing UI | — Pending |

---
*Last updated: 2026-01-31 after v1.2 milestone start*
