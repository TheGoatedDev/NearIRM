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

### Active

<!-- Current scope. Building toward these for v1.1. -->

## Current Milestone: v1.1 Frontend UI Integration

**Goal:** Connect the existing frontend interface with all v1.0 backend functionality, providing a complete user experience for managing the alerting loop.

**Target features:**
- Teams management page (create teams, manage members)
- Alert detail page with lifecycle actions (acknowledge, resolve)
- Notification policies page (create, edit, steps, ordering, suppression)
- Schedules page (rotations, layers, shift swaps)
- Integrations page (webhook configuration for Grafana, generic)
- User preferences page (notification channel settings)
- Organization settings (billing, org details)
- Improved alert list with filtering and search

### Out of Scope

<!-- Explicit boundaries. Includes reasoning to prevent re-adding. -->

- Complex schedule layers (day/night/weekend shifts) — simple rotations sufficient for v1
- Schedule overrides and handoffs — manual schedule changes can wait for v2
- Mobile native app — PWA provides push notifications, native app is future
- Real-time chat/collaboration — not core to alert routing
- Incident timeline/postmortems — focus on alerting, not incident management
- SMS notifications — requires carrier integration, start with email/push/Slack/webhooks
- OAuth/SSO login — email/password and magic links sufficient for v1
- On-call calendar integrations (Google Calendar, etc.) — v2 feature

## Context

**Technical environment:**
- Next.js 16 + React 19 frontend with App Router
- tRPC API layer with React Query
- MySQL database with Drizzle ORM
- Better Auth for authentication/authorization
- Four notification channels already implemented
- PWA with Serwist service workers

**Prior work:**
- v1.0 backend complete: full alerting loop (ingest → route → notify → escalate → acknowledge)
- All tRPC routers implemented: teams, alerts, policies, schedules, integrations, preferences
- Dashboard layout with collapsible sidebar established
- Basic auth and org switching UI working

**Key gaps to address (v1.1):**
- Frontend pages for all v1.0 backend features
- Proper routing instead of anchor links
- Feature-specific forms and management UIs
- Alert filtering and search capabilities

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
*Last updated: 2026-01-30 after v1.1 milestone start*
