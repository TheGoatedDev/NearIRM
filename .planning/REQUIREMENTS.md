# Requirements: NIR-IRM

**Defined:** 2026-01-24
**Core Value:** Alerts reach the right person, reliably, every time.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Infrastructure

- [ ] **INFRA-01**: Redis configured for caching and pub/sub
- [ ] **INFRA-02**: BullMQ configured for reliable job queue (escalation timeouts, delayed jobs)

### Teams

- [ ] **TEAM-01**: User can create teams within an organization
- [ ] **TEAM-02**: User can add/remove members from teams
- [ ] **TEAM-03**: User can belong to multiple teams within an organization

### Alert Ingestion

- [ ] **INGEST-01**: System receives alerts from Grafana Alertmanager webhook
- [ ] **INGEST-02**: System receives alerts from generic webhook (custom sources)
- [ ] **INGEST-03**: System deduplicates alerts by incident key (same alert doesn't create duplicates)
- [ ] **INGEST-04**: System parses and normalizes alert data (extracts severity, labels, source)
- [ ] **INGEST-05**: Alerts have severity levels (P1-P5 or equivalent)
- [ ] **INGEST-06**: System maintains audit log of all alert state changes

### Notification Policies

- [ ] **POLICY-01**: User can create notification policies with matching rules (severity, labels, source)
- [ ] **POLICY-02**: User can define policy steps with escalation (step 1 → wait → step 2 → wait → step 3)
- [ ] **POLICY-03**: Policy steps can target teams directly or reference schedules
- [ ] **POLICY-04**: User can configure timeout duration between escalation steps
- [ ] **POLICY-05**: Policy classifies notifications as standard or important
- [ ] **POLICY-06**: User can create suppression rules to mute alerts during maintenance windows

### Schedules

- [ ] **SCHED-01**: User can create weekly team rotation schedules (Team A this week, Team B next week)
- [ ] **SCHED-02**: User can assign schedules to policy steps
- [ ] **SCHED-03**: System resolves current on-call team from schedule at notification time
- [ ] **SCHED-04**: User can swap shifts with one click (shift swap feature)

### Alert Lifecycle

- [ ] **LIFE-01**: User can acknowledge an alert (stops escalation)
- [ ] **LIFE-02**: System auto-resolves alerts after timeout if no new firing events
- [ ] **LIFE-03**: System resolves alerts when external source sends resolved event
- [ ] **LIFE-04**: Alert status displays current state (firing → acknowledged → resolved)

### User Preferences

- [ ] **PREF-01**: User can configure notification preferences (which channel for standard vs important)
- [ ] **PREF-02**: System sends WhatsApp messages for important notifications
- [ ] **PREF-03**: System makes WhatsApp calls for critical escalations

### Notification Delivery

- [ ] **NOTIF-01**: System re-notifies/escalates if acknowledgment timeout exceeded
- [ ] **NOTIF-02**: System tracks delivery confirmation for each notification attempt

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Enhanced Features

- **GROUP-01**: System intelligently groups related alerts (smart grouping)
- **CAL-01**: User can export on-call schedule to Google/Outlook calendar
- **SCHED-05**: User can create daily rotation schedules
- **SCHED-06**: User can create custom hand-off times
- **STATUS-01**: Organization can publish status page during incidents

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Native mobile app | PWA provides push notifications, WhatsApp handles calls/SMS |
| Real-time incident chat | Integrate with existing Slack/Teams, don't build chat |
| Postmortem/RCA tools | Focus on alerting loop, not incident management |
| Complex routing logic | Limit to 2-3 dimensions (severity, source, schedule) to stay simple |
| Advanced analytics/BI | Export raw data for custom analysis |
| SMS/Phone via Twilio | Using WhatsApp API instead for cost and international reach |
| Follow-the-sun scheduling | Simple weekly rotations sufficient for v1 |
| OAuth/SSO login | Email/password and magic links sufficient |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INFRA-01 | Phase 1 | Complete |
| INFRA-02 | Phase 1 | Complete |
| TEAM-01 | Phase 1 | Complete |
| TEAM-02 | Phase 1 | Complete |
| TEAM-03 | Phase 1 | Complete |
| INGEST-01 | Phase 2 | Complete |
| INGEST-02 | Phase 2 | Complete |
| INGEST-03 | Phase 2 | Complete |
| INGEST-04 | Phase 2 | Complete |
| INGEST-05 | Phase 2 | Complete |
| INGEST-06 | Phase 2 | Complete |
| POLICY-01 | Phase 4 | Complete |
| POLICY-02 | Phase 4 | Complete |
| POLICY-03 | Phase 4 | Complete |
| POLICY-04 | Phase 4 | Complete |
| POLICY-05 | Phase 4 | Complete |
| POLICY-06 | Phase 4 | Complete |
| SCHED-01 | Phase 3 | Complete |
| SCHED-02 | Phase 3 | Complete |
| SCHED-03 | Phase 3 | Complete |
| SCHED-04 | Phase 3 | Complete |
| LIFE-01 | Phase 5 | Complete |
| LIFE-02 | Phase 5 | Complete |
| LIFE-03 | Phase 5 | Complete |
| LIFE-04 | Phase 5 | Complete |
| PREF-01 | Phase 3 | Complete |
| PREF-02 | Phase 3 | Complete |
| PREF-03 | Phase 3 | Deferred |
| NOTIF-01 | Phase 5 | Complete |
| NOTIF-02 | Phase 5 | Complete |

**Coverage:**
- v1 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0

---
*Requirements defined: 2026-01-24*
*Last updated: 2026-01-29 after Phase 5 completion*
