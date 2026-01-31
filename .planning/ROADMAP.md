# Roadmap: NIR-IRM

## Overview

This roadmap delivers a complete incident response management system from infrastructure foundation through alert ingestion, policy-based routing, schedule management, and lifecycle tracking. The journey progresses from setting up the queueing infrastructure and team structure, through reliable webhook ingestion and policy-based routing, to complete escalation and acknowledgment flows that close the alerting loop. v1.1 extends this foundation with complete frontend UI integration, exposing all backend functionality through user-facing pages for configuration, monitoring, and incident response.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

**v1.0 Backend (Complete):**
- [x] **Phase 1: Infrastructure & Teams** - Redis/BullMQ foundation and team management
- [x] **Phase 2: Alert Ingestion** - Webhook receivers and alert normalization
- [x] **Phase 3: Schedules & User Preferences** - On-call rotations and notification preferences
- [x] **Phase 4: Notification Policies** - Policy-based alert routing and escalation rules
- [x] **Phase 5: Alert Lifecycle & Escalation** - Acknowledgment, auto-resolution, and escalation loop

**v1.1 Frontend UI (In Progress):**
- [x] **Phase 6: Foundation Pages** - Teams and Navigation
- [x] **Phase 7: Complex Configuration** - Policies and Schedules with nested forms
- [x] **Phase 8: Alert Management** - Alert list, detail, and actions
- [ ] **Phase 9: Settings Hub** - Preferences, Integrations, Organization

## Phase Details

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
- [ ] 09-01-PLAN.md — Settings shell with vertical tabs navigation
- [ ] 09-02-PLAN.md — Notification preferences page with tier cards and WhatsApp verification
- [ ] 09-03-PLAN.md — Integrations page with card grid, activity stats, and CRUD operations
- [ ] 09-04-PLAN.md — Organization page with inline edit and billing portal
- [ ] 09-05-PLAN.md — Organization member management (view, invite, remove)

## Progress

**Execution Order:**
- v1.0 Backend: Phases 1 → 2 → 3 → 4 → 5 (Complete)
- v1.1 Frontend UI: Phases 6 → 7 → 8 → 9 (In Progress)

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Infrastructure & Teams | 4/4 | ✓ Complete | 2026-01-24 |
| 2. Alert Ingestion | 6/6 | ✓ Complete | 2026-01-27 |
| 3. Schedules & User Preferences | 10/10 | ✓ Complete | 2026-01-29 |
| 4. Notification Policies | 5/5 | ✓ Complete | 2026-01-29 |
| 5. Alert Lifecycle & Escalation | 7/7 | ✓ Complete | 2026-01-29 |
| 6. Foundation Pages | 4/4 | ✓ Complete | 2026-01-31 |
| 7. Complex Configuration | 6/6 | ✓ Complete | 2026-01-31 |
| 8. Alert Management | 4/4 | ✓ Complete | 2026-01-31 |
| 9. Settings Hub | 0/5 | Planning Complete | — |
