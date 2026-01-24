# NIR-IRM

## What This Is

NIR-IRM is a SaaS alert notification system for incident response management. It ingests alerts from external sources (Grafana Alert Manager, webhooks), routes them through configurable notification policies, and delivers notifications to on-call team members via their preferred channels. Think PagerDuty, but focused on the 80% that matters without the feature bloat and inflated pricing.

## Core Value

Alerts reach the right person, reliably, every time. The notification routing and delivery loop must work flawlessly — everything else is secondary.

## Requirements

### Validated

<!-- Shipped and confirmed working in current codebase. -->

- ✓ User authentication (email/password, magic links, sessions) — existing
- ✓ Email verification and password reset flows — existing
- ✓ Multi-tenant organization support with membership — existing
- ✓ Stripe subscription billing with trial support — existing
- ✓ Email notifications via SMTP/Nodemailer — existing
- ✓ Web push notifications — existing
- ✓ Slack webhook notifications — existing
- ✓ Generic webhook notifications — existing
- ✓ Basic alert CRUD within organizations — existing
- ✓ Notification target management — existing
- ✓ Delivery tracking and history — existing
- ✓ PWA with service worker support — existing

### Active

<!-- Current scope. Building toward these for v1. -->

**Teams & Users:**
- [ ] Teams within organizations (create, manage members)
- [ ] Users can belong to multiple teams
- [ ] User notification preferences (standard vs important channels)

**Alert Ingestion:**
- [ ] Grafana Alert Manager webhook receiver
- [ ] Generic webhook receiver for other sources
- [ ] Alert deduplication (same alert doesn't create duplicates)
- [ ] Alert parsing and normalization (extract severity, labels, etc.)

**Notification Policies:**
- [ ] Create policies with matching rules (filter by severity, labels, source)
- [ ] Policy steps with escalation (step 1 → wait → step 2 → wait → step 3)
- [ ] Steps can target teams directly or reference schedules
- [ ] Configurable timeouts between escalation steps
- [ ] Standard vs important notification classification per policy

**Schedules:**
- [ ] Simple weekly team rotations (Team A this week, Team B next week)
- [ ] Schedule assignment to policy steps
- [ ] Current on-call resolution (who's on-call right now?)

**Alert Lifecycle:**
- [ ] Acknowledgment flow (user acknowledges alert)
- [ ] Auto-resolve after timeout if no new firing events
- [ ] Resolve when external source sends resolved event
- [ ] Alert status tracking (firing → acknowledged → resolved)

**Notification Delivery:**
- [ ] Route notifications through user's preferred channel based on importance
- [ ] Re-notify/escalate if acknowledgment timeout exceeded
- [ ] Delivery confirmation tracking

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
- Existing codebase has solid auth, billing, and notification delivery
- Alert/target/delivery models exist but lack policy-based routing
- Multi-tenant org structure in place, need to add teams layer

**Key gaps to address:**
- No notification policy system (the routing brain)
- No schedule management (who's on-call when)
- No external alert ingestion (currently manual alert creation only)
- No acknowledgment/lifecycle tracking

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
| Simple weekly rotations only | Reduces schedule complexity, covers 80% use case | — Pending |
| Standard vs Important notification tiers | User controls urgency without per-alert configuration | — Pending |
| Policy-based routing over direct assignment | Enables automation and reduces manual intervention | — Pending |
| No SMS in v1 | Carrier integration complexity, other channels sufficient | — Pending |

---
*Last updated: 2026-01-24 after initialization*
