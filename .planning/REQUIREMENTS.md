# Requirements: NIR-IRM v1.1

**Defined:** 2026-01-30
**Core Value:** Alerts reach the right person, reliably, every time.
**Milestone Focus:** Frontend UI integration — expose all v1.0 backend functionality through the user interface.

## v1.1 Requirements

Requirements for this milestone. Each maps to roadmap phases.

### Alert Management UI

- [x] **ALERT-01**: User can view list of alerts with status filters (firing, acknowledged, resolved)
- [x] **ALERT-02**: User can filter alerts by severity (critical, high, medium, low, info)
- [x] **ALERT-03**: User can search alerts by title, description, or labels
- [x] **ALERT-04**: Alert list updates in real-time without manual refresh (polling)
- [x] **ALERT-05**: User can view alert detail page with full context (source, labels, payload)
- [x] **ALERT-06**: Alert detail shows timeline of events (created, notifications sent, acknowledged, resolved)
- [x] **ALERT-07**: User can acknowledge alert from detail page (stops escalation)
- [x] **ALERT-08**: User can resolve alert from detail page with optional comment
- [x] **ALERT-09**: Alert list row click navigates to detail page

### Notification Policies UI

- [ ] **POLICY-01**: User can view list of notification policies with status and priority
- [ ] **POLICY-02**: User can create notification policy with name and matching rules
- [ ] **POLICY-03**: User can configure matching rules (severity, source, label conditions)
- [ ] **POLICY-04**: User can add escalation steps to policy (target, timeout, tier)
- [ ] **POLICY-05**: User can edit escalation steps with visual step builder
- [ ] **POLICY-06**: User can reorder policies by priority (drag or position input)
- [ ] **POLICY-07**: User can activate/deactivate policies
- [ ] **POLICY-08**: User can create suppression windows for maintenance periods
- [ ] **POLICY-09**: User can view and manage existing suppression windows
- [ ] **POLICY-10**: Policy step can target team, schedule, or specific user

### Schedules UI

- [ ] **SCHED-01**: User can view list of schedules with current on-call indicator
- [ ] **SCHED-02**: User can create schedule with name and timezone
- [ ] **SCHED-03**: User can configure weekly team rotation (add teams to rotation order)
- [ ] **SCHED-04**: User can view schedule in calendar format (week view)
- [ ] **SCHED-05**: "Who's on-call now" widget visible from dashboard
- [ ] **SCHED-06**: User can initiate shift swap request
- [ ] **SCHED-07**: User can view and manage schedule overrides
- [ ] **SCHED-08**: Schedule calendar shows overrides with visual distinction

### Teams UI

- [ ] **TEAM-01**: User can view list of teams in organization
- [ ] **TEAM-02**: User can create new team with name
- [ ] **TEAM-03**: User can view team detail with member list
- [ ] **TEAM-04**: User can add members to team
- [ ] **TEAM-05**: User can remove members from team
- [ ] **TEAM-06**: User can assign roles to team members (admin, member)
- [ ] **TEAM-07**: User can delete team (with confirmation)

### Integrations UI

- [ ] **INTEG-01**: User can view list of webhook integrations
- [ ] **INTEG-02**: User can create new integration (Grafana or generic webhook)
- [ ] **INTEG-03**: Integration shows webhook URL with copy button
- [ ] **INTEG-04**: User can test integration (send test webhook)
- [ ] **INTEG-05**: Integration shows recent alerts received
- [ ] **INTEG-06**: User can regenerate API key for integration
- [ ] **INTEG-07**: User can delete integration (with confirmation)

### User Preferences UI

- [ ] **PREF-01**: User can view their notification preferences
- [ ] **PREF-02**: User can configure notification channel for standard alerts
- [ ] **PREF-03**: User can configure notification channel for important alerts
- [ ] **PREF-04**: User can configure notification channel for critical escalations
- [ ] **PREF-05**: User can test notification delivery (send test notification)
- [ ] **PREF-06**: User can configure WhatsApp number with verification flow

### Settings & Organization UI

- [ ] **SETTINGS-01**: User can view organization details
- [ ] **SETTINGS-02**: User can edit organization name
- [ ] **SETTINGS-03**: User can view subscription status (trial/active/cancelled)
- [ ] **SETTINGS-04**: User can access billing portal (Stripe customer portal)
- [ ] **SETTINGS-05**: User can view organization members
- [ ] **SETTINGS-06**: User can invite new members to organization
- [ ] **SETTINGS-07**: User can remove members from organization

### Navigation & Layout

- [ ] **NAV-01**: Sidebar navigation uses real routes (not anchor links)
- [ ] **NAV-02**: All feature pages share dashboard layout with sidebar
- [ ] **NAV-03**: Mobile-responsive layout works on tablet and phone
- [ ] **NAV-04**: Current page highlighted in sidebar navigation

## Future Requirements

Deferred to v1.2 or later. Tracked but not in current roadmap.

### Enhanced Alert Features
- **ALERT-10**: Bulk acknowledge multiple alerts
- **ALERT-11**: Bulk resolve multiple alerts
- **ALERT-12**: Notification delivery tracking in timeline
- **ALERT-13**: Alert grouping by service/source

### Analytics & Reporting
- **ANALYTICS-01**: Dashboard with MTTA/MTTR metrics
- **ANALYTICS-02**: Incident trends over time chart
- **ANALYTICS-03**: Team performance breakdown

### Advanced Features
- **ADV-01**: AI-powered alert summarization
- **ADV-02**: Post-mortem generation from timeline
- **ADV-03**: Google Calendar import for schedules
- **ADV-04**: Advanced Slack integration (bidirectional sync)

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Mobile native app | PWA with responsive design sufficient for v1.1 |
| Real-time WebSocket | Polling (5-10s) sufficient for v1.1; WebSocket adds complexity |
| Advanced rule builder with nested conditions | Simple AND/OR conditions sufficient |
| YAML/JSON config import/export | Visual UI only for v1.1 |
| Custom dashboard widgets | Fixed dashboard layout for v1.1 |
| Dark/light mode toggle | Dark mode enforced (current behavior) |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| TEAM-01 | Phase 6 | Complete |
| TEAM-02 | Phase 6 | Complete |
| TEAM-03 | Phase 6 | Complete |
| TEAM-04 | Phase 6 | Complete |
| TEAM-05 | Phase 6 | Complete |
| TEAM-06 | Phase 6 | Complete |
| TEAM-07 | Phase 6 | Complete |
| NAV-01 | Phase 6 | Complete |
| NAV-02 | Phase 6 | Complete |
| NAV-03 | Phase 6 | Complete |
| NAV-04 | Phase 6 | Complete |
| POLICY-01 | Phase 7 | Complete |
| POLICY-02 | Phase 7 | Complete |
| POLICY-03 | Phase 7 | Complete |
| POLICY-04 | Phase 7 | Complete |
| POLICY-05 | Phase 7 | Complete |
| POLICY-06 | Phase 7 | Complete |
| POLICY-07 | Phase 7 | Complete |
| POLICY-08 | Phase 7 | Complete |
| POLICY-09 | Phase 7 | Complete |
| POLICY-10 | Phase 7 | Complete |
| SCHED-01 | Phase 7 | Complete |
| SCHED-02 | Phase 7 | Complete |
| SCHED-03 | Phase 7 | Complete |
| SCHED-04 | Phase 7 | Complete |
| SCHED-05 | Phase 7 | Complete |
| SCHED-06 | Phase 7 | Complete |
| SCHED-07 | Phase 7 | Complete |
| SCHED-08 | Phase 7 | Complete |
| ALERT-01 | Phase 8 | Complete |
| ALERT-02 | Phase 8 | Complete |
| ALERT-03 | Phase 8 | Complete |
| ALERT-04 | Phase 8 | Complete |
| ALERT-05 | Phase 8 | Complete |
| ALERT-06 | Phase 8 | Complete |
| ALERT-07 | Phase 8 | Complete |
| ALERT-08 | Phase 8 | Complete |
| ALERT-09 | Phase 8 | Complete |
| PREF-01 | Phase 9 | Complete |
| PREF-02 | Phase 9 | Complete |
| PREF-03 | Phase 9 | Complete |
| PREF-04 | Phase 9 | Complete |
| PREF-05 | Phase 9 | Complete |
| PREF-06 | Phase 9 | Complete |
| INTEG-01 | Phase 9 | Complete |
| INTEG-02 | Phase 9 | Complete |
| INTEG-03 | Phase 9 | Complete |
| INTEG-04 | Phase 9 | Complete |
| INTEG-05 | Phase 9 | Complete |
| INTEG-06 | Phase 9 | Complete |
| INTEG-07 | Phase 9 | Complete |
| SETTINGS-01 | Phase 9 | Complete |
| SETTINGS-02 | Phase 9 | Complete |
| SETTINGS-03 | Phase 9 | Complete |
| SETTINGS-04 | Phase 9 | Complete |
| SETTINGS-05 | Phase 9 | Complete |
| SETTINGS-06 | Phase 9 | Complete |
| SETTINGS-07 | Phase 9 | Complete |

**Coverage:**
- v1.1 requirements: 51 total
- Mapped to phases: 51 (100%)
- Unmapped: 0

**Phase breakdown:**
- Phase 6 (Foundation Pages): 11 requirements (TEAM 1-7, NAV 1-4)
- Phase 7 (Complex Configuration): 18 requirements (POLICY 1-10, SCHED 1-8)
- Phase 8 (Alert Management): 9 requirements (ALERT 1-9)
- Phase 9 (Settings Hub): 13 requirements (PREF 1-6, INTEG 1-7, SETTINGS 1-7)

---
*Requirements defined: 2026-01-30*
*Last updated: 2026-01-30 after roadmap creation*
