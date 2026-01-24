# Feature Research: On-Call Alerting & IRM

**Domain:** On-call alerting and incident response management (alerting loop only)
**Researched:** 2026-01-24
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Multi-channel alert delivery | Every platform has phone, SMS, email, push notifications | MEDIUM | Already have email/push/Slack/webhooks. Need phone/SMS for completeness |
| Escalation policies | Core IRM concept - alerts must escalate if unacknowledged | MEDIUM | Multi-tier with timeouts. PagerDuty requires min 1-3 min timeouts. Need repeat cycles (up to 9x) |
| On-call schedules | Users expect managed rotations, not manual assignment | MEDIUM | Daily/weekly/custom rotations. Hand-off times. Calendar export highly valued |
| Alert acknowledgment | Must track who responded and when | LOW | Multi-channel ack (web, mobile, SMS, chat). Multiple people can ack same incident |
| Alert deduplication | Prevents spam from same incident | MEDIUM | Group alerts by incident key. Critical for noise reduction |
| Severity/priority levels | Routing requires categorization (P1-P5, SEV1-SEV5) | LOW | Typically 3-5 levels. Affects notification channels and escalation behavior |
| Integration breadth | Must ingest from monitoring tools (Grafana, Prometheus, etc.) | MEDIUM | Webhook-based ingestion is standard. Grafana Alertmanager integration explicitly requested |
| Mobile app | On-call engineers need mobile ack/response | HIGH | Modern expectation. Considered critical for 2026 |
| Alert history/audit log | Track all state changes for postmortem | LOW | Who acked, when escalated, resolution timeline |
| Notification rules | Route based on severity, source, content | MEDIUM | "Standard vs important" tiers explicitly requested. Filter by alert attributes |

### Differentiators (Competitive Advantage)

Features that set product apart. Not expected, but valued.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Simple pricing model | Main complaint about PagerDuty is cost | LOW | "Cheaper alternative" is core positioning. Unlimited SMS/calls vs per-use pricing |
| Streamlined UX | Alternatives prioritize simplicity over feature bloat | MEDIUM | "Teams find PagerDuty complex/steep learning curve." Focus on 80% use case |
| One-click shift swaps | Reduces friction for distributed teams | MEDIUM | Better Stack and modern tools emphasize this. PTO handling is pain point |
| Smart alert grouping | AI/ML-based grouping of related incidents | HIGH | PagerDuty charges extra for event intelligence. Could be table stakes by 2027 |
| Transparent escalation visibility | Show full escalation chain in alert | LOW | Reduces MTTA - responders see who's next without checking policies |
| Waiting rooms/delay gates | Hold alerts for auto-resolving issues | MEDIUM | "Triage state" to reduce noise. 5-60 min delay before escalation |
| Round-robin distribution | Fair load balancing across team | LOW | Alternative to always-notify-first-person. Reduces burnout |
| Alert suppression rules | Manual time-based muting for maintenance | MEDIUM | Different from deduplication. For planned work windows |
| Integrated status pages | Reduce support load during incidents | MEDIUM | Better Stack bundles this. Not core IRM but valued |
| Calendar sync | Export schedules to Google/Outlook | LOW | High value, low effort. Helps with personal planning |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| Complex routing logic | "Power users want flexibility" | Creates maintenance burden, hard to debug | Limit to 2-3 routing dimensions (severity, source, schedule). Force simplicity |
| Real-time incident chat | "Like Slack for incidents" | Scope creep into full incident management | Integrate with existing Slack/Teams. Don't build chat |
| Advanced analytics/BI | "We want reports on everything" | Database complexity, slow queries, maintenance | Provide basic metrics (MTTA, MTTR, volume). Export raw data for custom analysis |
| Infinite escalation chains | "What if everyone's unavailable?" | Obscures real problem (inadequate coverage) | Cap at 3-4 levels. Force teams to solve coverage gaps |
| Per-user custom notification preferences | "Everyone wants different channels" | Makes routing unpredictable, hard to test | Enforce team-level policies. Individual overrides only for contact methods |
| Automatic incident creation from any event | "Don't make me configure filters" | Creates alert fatigue, defeats purpose | Require explicit routing rules. Force users to think about what's actionable |
| Postmortem/RCA tools | "Full incident lifecycle" | Out of scope for alerting product | Focus on alerting loop. Export data for external tools |
| Advanced scheduling (follow-the-sun, overlaps) | "We have complex global coverage" | Increases complexity exponentially | Support simple weekly rotations. Teams can layer schedules if needed |

## Feature Dependencies

```
[Multi-channel delivery]
    └──requires──> [Notification rules] (how to choose channels)

[Escalation policies]
    └──requires──> [On-call schedules] (who to notify)
    └──requires──> [Alert acknowledgment] (when to stop escalating)
    └──requires──> [Severity levels] (different policies per severity)

[Alert deduplication]
    └──requires──> [External alert ingestion] (source of alerts)
    └──enhances──> [Alert grouping] (grouping builds on dedup)

[Notification rules]
    └──requires──> [Severity levels] (primary routing dimension)

[Waiting rooms/delay gates]
    └──conflicts──> [High-urgency escalation] (can't delay critical alerts)

[Round-robin distribution]
    └──requires──> [On-call schedules] (pool to distribute across)
```

### Dependency Notes

- **Escalation requires schedules**: Can't escalate to "next person" without defined rotation
- **Deduplication before grouping**: Must dedupe identical alerts before intelligent grouping
- **Acknowledgment stops escalation**: Core state machine dependency
- **Severity drives routing**: All routing logic depends on categorization
- **Waiting rooms conflict with urgency**: Critical alerts must bypass delay gates

## MVP Definition

### Launch With (v1)

Minimum viable product - what's needed to validate "better PagerDuty alternative."

- [x] Multi-channel delivery (email, push, Slack) - Already have
- [x] Basic alert CRUD - Already have
- [x] External alert ingestion (Grafana Alertmanager webhook) - Needed
- [x] Notification policies with severity-based routing - Needed
- [x] Escalation policies (multi-tier with timeouts) - Needed
- [x] Simple weekly on-call schedules - Needed
- [x] Alert acknowledgment flow (web + API) - Needed
- [x] Alert deduplication by incident key - Needed
- [x] Alert history/audit log - Needed

**Rationale**: This is minimum feature set to replace PagerDuty for basic use case. Focuses on core alerting loop: ingest → route → notify → escalate → acknowledge.

### Add After Validation (v1.x)

Features to add once core is working and validated with users.

- [ ] Phone/SMS delivery - When revenue justifies Twilio costs
- [ ] Mobile app (iOS/Android) - When user base > 100
- [ ] One-click shift swaps - When scheduling friction emerges
- [ ] Alert grouping (smart/ML-based) - When noise reduction proves valuable
- [ ] Waiting rooms/delay gates - When auto-resolve patterns identified
- [ ] Round-robin distribution - When load balancing requested
- [ ] Calendar sync (Google/Outlook export) - High value, defer for velocity
- [ ] Alert suppression rules (maintenance windows) - When planned downtime common

### Future Consideration (v2+)

Features to defer until product-market fit is established.

- [ ] Advanced scheduling (daily rotations, custom hand-offs) - Start with weekly only
- [ ] Team hierarchies and permissions - Single team initially
- [ ] Status page integration - Outside core value prop
- [ ] Advanced analytics dashboard - Export CSV for now
- [ ] Webhook-based automation (auto-remediation) - Complex, niche
- [ ] Multi-schedule layering - Only needed for global teams

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Escalation policies | HIGH | MEDIUM | P1 |
| Weekly on-call schedules | HIGH | MEDIUM | P1 |
| Grafana Alertmanager ingestion | HIGH | LOW | P1 |
| Notification policies (severity routing) | HIGH | MEDIUM | P1 |
| Alert deduplication | HIGH | MEDIUM | P1 |
| Alert acknowledgment | HIGH | LOW | P1 |
| Alert history/audit log | HIGH | LOW | P1 |
| Phone/SMS delivery | MEDIUM | MEDIUM | P2 |
| Mobile app | HIGH | HIGH | P2 |
| One-click shift swaps | MEDIUM | MEDIUM | P2 |
| Smart alert grouping | MEDIUM | HIGH | P2 |
| Calendar sync | MEDIUM | LOW | P2 |
| Waiting rooms/delay gates | MEDIUM | MEDIUM | P2 |
| Round-robin distribution | LOW | LOW | P2 |
| Alert suppression rules | MEDIUM | MEDIUM | P2 |
| Advanced scheduling patterns | LOW | HIGH | P3 |
| Status pages | LOW | HIGH | P3 |
| Analytics dashboard | MEDIUM | HIGH | P3 |
| Team hierarchies | LOW | MEDIUM | P3 |

**Priority key:**
- P1: Must have for launch (competitive parity with PagerDuty basics)
- P2: Should have, add when feasible (improves DX or reduces costs)
- P3: Nice to have, future consideration (low ROI or out of scope)

## Competitor Feature Analysis

| Feature | PagerDuty | Opsgenie (sunset 2027) | Better Stack | Spike | Our Approach |
|---------|-----------|------------------------|--------------|-------|--------------|
| Escalation policies | Multi-tier, repeat cycles, snapshots | Multi-tier, team-based | Simplified policies | Basic escalation | Match PagerDuty flexibility, simpler UI |
| On-call schedules | Daily/weekly/custom, layers | Daily/weekly/follow-sun | Weekly, easy swaps | Basic rotations | Start weekly only, add daily later |
| Phone/SMS | Paid tiers, per-use cost | Unlimited on paid plans | Unlimited all plans | Included | Unlimited on paid (differentiator) |
| Alert deduplication | Automatic by key | Automatic | Automatic | Automatic | Table stakes, include |
| Alert grouping | event intelligence (extra cost) | Service-aware | Built-in | Basic | Defer to v2, too complex |
| Mobile app | Full-featured | Full-featured | Modern UX | Modern UX | P2 - defer for velocity |
| Integrations | 700+ | 200+ | 100+ | 50+ | Focus on top 10 monitoring tools |
| Pricing model | $21/user/month base | $11/user/month | Transparent | Simple | Match Spike/Better Stack simplicity |
| Learning curve | Steep, complex | Moderate | Easy | Easy | Prioritize simplicity |
| Notification rules | Complex, powerful | Flexible | Streamlined | Basic | Balance power and simplicity |

## Domain-Specific Insights

### Critical Timing Requirements

- **Acknowledgment timeout**: Minimum 1 minute for single target, 3 minutes for multiple (per PagerDuty docs)
- **Target MTTA**: 15 minutes for SEV 1-2 during business hours (industry benchmark)
- **Escalation repeat**: Up to 9 cycles is standard, prevents infinite loops
- **Waiting room range**: 5-60 minutes for auto-resolve detection

### State Machine Complexity

Alert lifecycle: **Triggered → Notified → [Acknowledged | Escalated] → Resolved**

Key states:
- Triggered alerts can be suppressed before incidents created
- Acknowledged alerts stop escalation
- Resolved alerts can't re-trigger (unless new event with different dedup key)
- Escalation policy "snapshots" when incident triggers (changes don't affect in-flight incidents)

### Notification Channel Selection

| Severity | Channel | Rationale |
|----------|---------|-----------|
| P5 (Info) | Email, dashboard | Non-actionable, historical |
| P4 (Warning) | Email, Slack | Actionable but not urgent |
| P3 (Error) | SMS, push, email | Requires response, not critical |
| P1-P2 (Critical) | Phone, SMS, push | Immediate attention, escalates |

**Anti-pattern**: Sending warnings via phone/SMS leads to alert fatigue and ignored pages.

### Common Failure Modes to Address

1. **Alert fatigue**: Too many low-severity alerts → Require severity filtering
2. **Missed escalations**: Incorrect timeout configuration → Validate minimums
3. **Coverage gaps**: No one on-call → Require complete schedule coverage
4. **Flapping alerts**: Rapid resolve/trigger cycles → Deduplication + waiting rooms
5. **Poor routing**: Alerts to wrong team → Force explicit routing rules, no defaults

## Sources

**Platform Documentation:**
- [PagerDuty Escalation Policies](https://support.pagerduty.com/main/docs/escalation-policies)
- [PagerDuty Alerts](https://support.pagerduty.com/main/docs/alerts)
- [PagerDuty Dynamic Notifications](https://support.pagerduty.com/main/docs/dynamic-notifications)
- [Grafana Webhook Notifier](https://grafana.com/docs/grafana/latest/alerting/configure-notifications/manage-contact-points/integrations/webhook-notifier/)
- [Grafana Alertmanager Integration](https://grafana.com/docs/oncall/latest/configure/integrations/references/alertmanager/)
- [Opsgenie Alert Priorities](https://support.atlassian.com/opsgenie/docs/what-are-alert-priorities/)
- [Atlassian Escalation Policies](https://www.atlassian.com/incident-management/on-call/escalation-policies)

**Analysis & Reviews (2026):**
- [PagerDuty Review for Alerting 2026](https://spike.sh/blog/pagerduty-review-for-alerting-2026/)
- [Best On-Call Management Tools 2026](https://betterstack.com/community/comparisons/oncall-management-alternative/)
- [PagerDuty Alternatives 2026](https://betterstack.com/community/comparisons/pagerduty-alternatives/)
- [On-Call Scheduling Tools Buyer's Guide 2026](https://incident.io/blog/2026-buyers-guide-top-on-call-scheduling-tools-every-team-needs)
- [IT Alerting Software 2026](https://www.signl4.com/blog/it-alerting-software-2026/)

**Best Practices:**
- [Escalation Policy Design](https://betterstack.com/community/guides/incident-management/escalation-policies/)
- [On-Call Schedules: Smart Rotation, Zero Burnout 2026](https://everhour.com/blog/oncall-schedules/)
- [Alert Severity Best Practices](https://drdroid.io/engineering-tools/best-practices-for-alerting-using-opsgenie)
- [IT Alerting Strategy Guide](https://www.siit.io/blog/it-alerting-strategy-on-call-workflows-guide)

**Anti-Patterns:**
- [Anti-patterns in Incident Response](https://www.squadcast.com/blog/anti-patterns-in-incident-response-that-you-should-unlearn)
- [Characterizing Alert Anti-patterns](https://arxiv.org/abs/2204.09670)
- [AWS Monitoring Anti-patterns](https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/anti-patterns-for-continuous-monitoring.html)
- [Grafana Alerting Best Practices](https://grafana.com/docs/grafana/latest/alerting/guides/best-practices/)

---
*Feature research for: On-call alerting and incident response management*
*Researched: 2026-01-24*
*Confidence: HIGH (official docs + multiple 2026 sources)*
