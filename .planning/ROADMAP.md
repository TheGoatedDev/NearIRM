# Roadmap: NIR-IRM

## Overview

This roadmap delivers a complete incident response management system from infrastructure foundation through alert ingestion, policy-based routing, schedule management, and lifecycle tracking. The journey progresses from setting up the queueing infrastructure and team structure, through reliable webhook ingestion and policy-based routing, to complete escalation and acknowledgment flows that close the alerting loop.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Infrastructure & Teams** - Redis/BullMQ foundation and team management
- [x] **Phase 2: Alert Ingestion** - Webhook receivers and alert normalization
- [x] **Phase 3: Schedules & User Preferences** - On-call rotations and notification preferences
- [x] **Phase 4: Notification Policies** - Policy-based alert routing and escalation rules
- [ ] **Phase 5: Alert Lifecycle & Escalation** - Acknowledgment, auto-resolution, and escalation loop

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
**Goal**: Alerts can be acknowledged (stops escalation), auto-resolve, and maintain complete audit trail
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
- [ ] 05-01-PLAN.md — Database schema (acknowledgment tokens, notification delivery, policy extensions)
- [ ] 05-02-PLAN.md — Acknowledgment flow (token generation, validation, escalation cancellation)
- [ ] 05-03-PLAN.md — Resolution logic (auto-resolve, manual, external)
- [ ] 05-04-PLAN.md — Notification delivery worker with channel dispatch
- [ ] 05-05-PLAN.md — API endpoints (tRPC acknowledge/resolve, token deep link)
- [ ] 05-06-PLAN.md — Re-escalation logic (timeout handling, re-fire behavior)
- [ ] 05-07-PLAN.md — Phase verification

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Infrastructure & Teams | 4/4 | ✓ Complete | 2026-01-24 |
| 2. Alert Ingestion | 6/6 | ✓ Complete | 2026-01-27 |
| 3. Schedules & User Preferences | 10/10 | ✓ Complete | 2026-01-29 |
| 4. Notification Policies | 5/5 | ✓ Complete | 2026-01-29 |
| 5. Alert Lifecycle & Escalation | 0/7 | Not started | - |
