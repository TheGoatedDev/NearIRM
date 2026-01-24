# Project Research Summary

**Project:** near-irm (Incident Response Management)
**Domain:** On-Call Alerting & Incident Response Management
**Researched:** 2026-01-24
**Confidence:** HIGH

## Executive Summary

This project is an on-call alerting and incident response management system designed as a simpler, more affordable alternative to PagerDuty. Based on comprehensive research, the recommended approach follows industry-standard patterns used by Grafana OnCall, PagerDuty, and modern IRM platforms: a queue-first ingestion architecture for webhook reliability, tree-based policy matching for flexible alert routing, and state machine-based incident tracking for audit and reliability.

The core technical stack should include **Graphile Worker** for job scheduling (leveraging existing PostgreSQL), **rrule** for complex on-call schedule recurrence patterns, and native Node.js crypto for webhook signature verification. However, there's a critical infrastructure decision: the project currently uses MySQL, but Graphile Worker requires PostgreSQL. This must be resolved before implementation begins—either migrate to PostgreSQL (recommended for modern stack alignment) or use BullMQ with Redis if staying on MySQL.

Key risks center on webhook reliability and multi-tenant data isolation. Silent webhook failures are the number one cause of lost alerts in production IRM systems—prevention requires queue-first architecture with Dead Letter Queue monitoring from day one. Multi-tenant data leakage is a Code Red security risk that destroys trust immediately—defense-in-depth with organization_id in every table, every query, and every index is non-negotiable. Additional pitfalls include escalation race conditions (duplicate notifications), DST schedule gaps, and alert fatigue from poor grouping—all preventable with proper architecture patterns established in early phases.

## Key Findings

### Recommended Stack

The research identified three core technical capabilities needed for IRM: **job scheduling** for escalation timeouts, **webhook ingestion** for external alerts, and **recurrence parsing** for on-call schedules. Graphile Worker is strongly recommended over BullMQ because the project uses PostgreSQL (pending migration decision)—adding Redis purely for job queuing introduces unnecessary operational complexity. Graphile Worker provides 2-3ms job latency via PostgreSQL LISTEN/NOTIFY, transactional job enqueueing (critical for atomically committing escalation jobs with alert creation), and more than sufficient throughput (~12,000 jobs/sec) for typical IRM workloads (<100 jobs/sec).

**Core technologies:**
- **Graphile Worker (0.16.6)**: Job scheduling and background tasks — uses PostgreSQL (already in stack), provides transactional job enqueueing, 2-3ms latency via LISTEN/NOTIFY, perfect for escalation timeouts
- **rrule (2.8.1+)**: Complex rotation patterns — industry standard (used by PagerDuty, Opsgenie), handles "every 2 weeks" patterns that cron cannot express, implements iCalendar RFC 5545
- **Node.js crypto (built-in)**: HMAC-SHA256 webhook verification — no dependencies, standard approach for Grafana and custom integrations, timing-safe comparison prevents attacks
- **cron-parser (4.9.0+)**: Cron expression parsing and next run calculation — industry standard, timezone-aware via Luxon, essential for showing users "next shift starts in X hours"
- **date-fns (4.2.0+)**: Date manipulation and timezone display — lighter alternative to Luxon for formatting "acknowledged 3 minutes ago", calculating "escalates in 7 minutes"

**CRITICAL DECISION REQUIRED:** Graphile Worker requires PostgreSQL. Current project uses MySQL. Options:
1. **Recommended:** Migrate to PostgreSQL (aligns with Drizzle ORM, Better Auth, and most modern stacks)
2. **Alternative:** Use BullMQ + Redis if staying on MySQL
3. **Not recommended:** Use pg-boss with separate PostgreSQL instance just for jobs (operational complexity)

### Expected Features

Based on analysis of PagerDuty, Opsgenie, Better Stack, and modern IRM platforms, the feature landscape divides into table stakes (expected), differentiators (competitive advantage), and anti-features (commonly requested but problematic).

**Must have (table stakes):**
- Multi-channel alert delivery (email, push, Slack, webhooks) — already have most, need phone/SMS for completeness
- Escalation policies (multi-tier with timeouts) — core IRM concept, minimum 1-3 minute timeouts, up to 9 repeat cycles
- On-call schedules (weekly/custom rotations) — users expect managed rotations, not manual assignment
- Alert acknowledgment (multi-channel) — track who responded and when, stop escalation chain
- Alert deduplication by incident key — prevents spam from same incident, critical for noise reduction
- Severity/priority levels (P1-P5) — routing requires categorization, affects notification channels
- Grafana Alertmanager integration — webhook-based ingestion explicitly requested
- Alert history/audit log — track all state changes for postmortem analysis
- Notification rules (route by severity, source) — "standard vs important" tiers explicitly requested

**Should have (competitive differentiators):**
- Simple pricing model — main complaint about PagerDuty is cost, "unlimited SMS/calls" vs per-use pricing
- Streamlined UX — alternatives prioritize simplicity over feature bloat, focus on 80% use case
- One-click shift swaps — reduces friction for distributed teams, PTO handling is common pain point
- Transparent escalation visibility — show full chain in alert, reduces MTTA without checking policies
- Waiting rooms/delay gates — hold alerts for auto-resolving issues (5-60 min delay before escalation)
- Round-robin distribution — fair load balancing across team, reduces burnout
- Calendar sync (Google/Outlook) — high value, low effort, helps with personal planning

**Defer (v2+):**
- Mobile app (iOS/Android) — table stakes but HIGH complexity, defer until user base > 100
- Phone/SMS delivery — when revenue justifies Twilio costs
- Smart alert grouping (AI/ML-based) — PagerDuty charges extra for event intelligence, could be table stakes by 2027
- Advanced scheduling (daily, follow-the-sun) — start with weekly only, add complexity later
- Team hierarchies and permissions — single team initially
- Status page integration — outside core value proposition
- Advanced analytics dashboard — export CSV for now

### Architecture Approach

The standard architecture for IRM systems follows a five-layer pattern: **Ingestion Layer** (webhook receivers with fast 202 responses), **Processing Layer** (alert normalization, policy matching, schedule resolution), **State Management** (incident state machine, escalation orchestrator), **Notification Layer** (multi-channel senders with delivery tracking), and **End Users** (on-call engineers across channels). This architecture prioritizes webhook reliability (queue-first pattern), flexible routing (tree-based policies), and audit trail (event sourcing for state transitions).

**Major components:**
1. **Webhook Receiver** — accept external alerts, validate HMAC signature, deduplicate via externalId, enqueue for async processing, return 202 within 2 seconds
2. **Alert Normalizer & Policy Matcher** — parse vendor-specific payloads (Grafana format), extract common fields (severity, labels), find notification policy via tree-based label matching
3. **Schedule Resolver & Escalation Orchestrator** — determine current on-call user from time-based rotation, schedule delayed jobs for timeouts, track acknowledgment and trigger next escalation step
4. **Incident State Machine** — track lifecycle (FIRING → ACKNOWLEDGED → RESOLVED), validate transitions with guards, enable audit log, prevent invalid states
5. **Notification Senders** — deliver via channels (email, push, Slack, webhook), track delivery status, implement fallback channels on primary failure

**Key architectural patterns:**
- **Queue-First Ingestion:** Webhook immediately enqueues alert, returns 202 fast (<50ms), processes async — ensures reliability and prevents timeout issues
- **Tree-Based Policy Matching:** Policies organized as tree with root policy as default, child policies for specific conditions — allows flexible matching and inheritance
- **State Machine for Incidents:** Explicit state transitions with guards and side effects — prevents invalid states, enables audit trail, clear business logic
- **Delayed Job Scheduling:** Use job queue with delay for escalation timeouts — reliable, persistent, survives restarts, centralized timing logic

### Critical Pitfalls

Research identified eight critical pitfalls that destroy IRM system reliability in production. Top five by severity:

1. **Silent Webhook Failures** — webhook receivers process alerts synchronously before responding, processing failures occur after 200 OK sent, monitoring tools don't retry, alerts lost forever. **Prevention:** Implement "verify → enqueue → ACK" pattern with Dead Letter Queue monitoring from day one. This is a Phase 1 non-negotiable architecture decision that cannot be retrofitted.

2. **Multi-Tenant Data Leakage** — queries filter by alert_id without verifying organization_id, users from Org A see Org B's alerts, Code Red security incident. **Prevention:** Defense-in-depth with organization_id in EVERY table, EVERY query, EVERY index. Add PostgreSQL Row-Level Security as backup. Multi-tenant integration tests for EVERY feature. This is Phase 0 foundation work.

3. **Deduplication Without State Recovery** — deduplication fingerprints stored in-memory (Redis), server restart loses state, duplicate alerts flood users. **Prevention:** Store deduplication state in primary database with timestamps (created_at, last_seen_at, resolved_at), explicit deduplication window (5 min typical), check WHERE resolved_at IS NULL AND last_seen_at > NOW() - window. Phase 1 architecture requirement.

4. **Escalation Without Idempotency** — escalation job sends notification, crashes before marking complete, retry sends duplicate notification, user receives triple pages at 2am. **Prevention:** Create escalation_attempts table with unique constraint on (alert_id, escalation_level, user_id), INSERT attempt with status='pending' BEFORE sending, prevents duplicates via database constraint. Phase 2 design requirement.

5. **Schedule Gaps During DST Transitions** — on-call schedules calculated with naive datetime math, DST transitions create 1-hour gaps (no one on-call) or overlaps (two people on-call). **Prevention:** Store schedules with timezone (not UTC offset), use date arithmetic not duration arithmetic ("tomorrow at 9am" not "now + 24 hours"), validate schedules before/after DST transitions for gaps. Phase 2 design requirement.

**Additional critical pitfalls:**
- **Notification Delivery Without Fallback** — primary channel fails (push notification, device token expired), no fallback to SMS, user never receives alert
- **Alert Fatigue From Poor Grouping** — 50 endpoints fail, 50 individual alerts sent, 50 push notifications in 30 seconds, user silences notifications
- **Acknowledgment Race Conditions** — two users acknowledge simultaneously, both succeed, neither handles incident (each assumes other is working on it)

## Implications for Roadmap

Based on research dependencies and pitfall analysis, the roadmap should follow a four-phase structure that prioritizes foundation and reliability over features. Each phase addresses specific architectural requirements and pitfall prevention identified in research.

### Phase 0: Database Migration & Multi-Tenant Foundation
**Rationale:** Research revealed PostgreSQL is required for Graphile Worker, and multi-tenant data isolation must be established before ANY features are built (cannot be retrofitted). This is not optional—it's foundation work.
**Delivers:** PostgreSQL migration complete, organization_id in every table with indexes, multi-tenant integration test framework
**Addresses:** Multi-tenant data leakage pitfall (Critical), enables Graphile Worker adoption
**Avoids:** Code Red security incident from cross-tenant data access

### Phase 1: Alert Ingestion & Deduplication
**Rationale:** Cannot route or notify until alerts can be reliably ingested. Webhook reliability and deduplication are architectural decisions that cannot be changed later. This phase establishes the foundation for all subsequent work.
**Delivers:** Grafana webhook receiver with HMAC verification, queue-first architecture, database-backed deduplication, alert grouping by service, Dead Letter Queue monitoring
**Addresses:**
- Table stakes: External alert ingestion, alert deduplication, severity levels
- Pitfalls: Silent webhook failures (Critical), deduplication state loss (Critical), alert grouping failures
**Uses:** Graphile Worker for job queue, Node.js crypto for HMAC, zod for payload validation
**Implements:** Webhook Receiver component, Alert Normalizer component, queue-first ingestion pattern

### Phase 2: Notification Policies & On-Call Schedules
**Rationale:** Must know who to notify before implementing escalation. Policy matching and schedule resolution are dependencies for escalation orchestrator. Timezone handling must be designed correctly from start (DST gaps are difficult to fix retroactively).
**Delivers:** Tree-based notification policy matching, weekly on-call schedules with timezone awareness, round-robin distribution option, notification routing by severity, calendar export (iCal)
**Addresses:**
- Table stakes: On-call schedules, notification rules, severity-based routing
- Differentiators: Round-robin distribution, calendar sync
- Pitfalls: DST schedule gaps (Critical), notification delivery failures
**Uses:** rrule for schedule recurrence, rrule-temporal for timezone-aware calculations, date-fns for display
**Implements:** Policy Matcher component, Schedule Resolver component, tree-based policy pattern

### Phase 3: Escalation Policies & State Management
**Rationale:** Most complex phase, depends on all prior phases. State machine and idempotent escalation must be designed correctly to avoid duplicate notifications and enable audit trail. Acknowledgment must be atomic to prevent race conditions.
**Delivers:** Multi-tier escalation with timeouts, incident state machine (FIRING → ACKNOWLEDGED → RESOLVED), atomic acknowledgment with ownership claim, escalation history audit log, waiting rooms/delay gates
**Addresses:**
- Table stakes: Escalation policies, alert acknowledgment, alert history
- Differentiators: Transparent escalation visibility, waiting rooms
- Pitfalls: Escalation duplicates (Critical), acknowledgment race conditions
**Uses:** Graphile Worker for delayed jobs, state machine pattern for incident lifecycle
**Implements:** Escalation Orchestrator component, Incident State Machine component, delayed job scheduling pattern

### Phase 4: Mobile & Advanced Features
**Rationale:** Core alerting loop functional from Phases 1-3. Mobile app and phone/SMS are table stakes but HIGH complexity—defer until core is validated and user base justifies investment.
**Delivers:** Mobile app (iOS/Android) with push notifications and acknowledgment, phone/SMS delivery via Twilio, one-click shift swaps, smart alert grouping (ML-based)
**Addresses:**
- Table stakes deferred: Mobile app, phone/SMS delivery
- Differentiators: One-click shift swaps, smart alert grouping
- Pitfalls: Notification delivery without fallback (phone/SMS provides tertiary fallback)
**Uses:** FCM/APNs for push notifications, Twilio for phone/SMS
**Implements:** Multi-channel fallback pattern

### Phase Ordering Rationale

- **Database migration first** because Graphile Worker requires PostgreSQL and multi-tenant isolation cannot be retrofitted
- **Ingestion before routing** because cannot route alerts that aren't reliably ingested; webhook reliability is foundational architecture
- **Policies and schedules before escalation** because escalation orchestrator depends on knowing who to notify
- **Mobile and advanced features last** because core alerting loop (ingest → route → notify → escalate → acknowledge) must work first
- **This order prevents pitfalls** by addressing Critical pitfalls in early phases (webhook failures in P1, escalation duplicates in P3, DST gaps in P2)

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 0 (Database Migration):** Need migration strategy research for MySQL → PostgreSQL (data migration, zero-downtime approach, Drizzle schema conversion)
- **Phase 4 (Mobile App):** Mobile push notification architecture needs research (FCM/APNs setup, device token management, background notification handling)

Phases with standard patterns (skip research-phase):
- **Phase 1 (Alert Ingestion):** Well-documented patterns in webhook reliability sources, Grafana webhook format is documented
- **Phase 2 (Policies & Schedules):** Tree-based policy matching is standard (Grafana OnCall), rrule documentation is comprehensive
- **Phase 3 (Escalation):** State machine pattern is well-established, delayed job scheduling with Graphile Worker is documented

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Graphile Worker, rrule, and webhook patterns verified via official docs and multiple authoritative sources. Only gap: PostgreSQL vs MySQL decision needs resolution. |
| Features | HIGH | Feature analysis based on PagerDuty, Opsgenie, Better Stack official docs plus 2026 comparison articles. MVP definition aligns with industry table stakes. |
| Architecture | HIGH | Patterns verified across Microsoft Azure, IBM Cloud, AWS Well-Architected, Grafana OnCall, and PagerDuty documentation. Queue-first and state machine patterns are industry standard. |
| Pitfalls | HIGH | Critical pitfalls sourced from Google SRE, incident management research, webhook reliability guides, and multi-tenant security patterns. All eight pitfalls have documented prevention strategies. |

**Overall confidence:** HIGH

### Gaps to Address

Research was comprehensive but identified areas needing validation during implementation:

- **PostgreSQL migration strategy:** Research confirmed Graphile Worker requires PostgreSQL, but didn't cover MySQL → PostgreSQL migration approach. Need to determine: zero-downtime migration path, Drizzle schema conversion process, data migration verification. **Handle in Phase 0 planning.**

- **Grafana webhook payload edge cases:** Research covered standard Grafana Alertmanager webhook format, but not all edge cases (partial alerts, resolved without firing, custom label formats). **Validate during Phase 1 with test Grafana instance.**

- **Mobile push notification delivery confirmation:** Research noted FCM/APNs return 200 for "submitted" not "delivered", and actual delivery confirmations are async. Delivery webhook handling needs validation. **Research during Phase 4 planning with `/gsd:research-phase`.**

- **Cost model for phone/SMS:** Twilio pricing known, but optimal escalation strategy to minimize costs while maintaining reliability not researched. **Validate during Phase 4 planning when revenue justifies feature.**

- **Alert grouping algorithm:** Basic grouping by service/cluster recommended, but ML-based grouping deferred to v2. Gap: what heuristics work best for grouping without ML? **Validate during Phase 1 implementation with real alert data.**

## Sources

### Primary (HIGH confidence)
- [Graphile Worker Official Documentation](https://github.com/graphile/worker) — Job queue architecture, performance characteristics, PostgreSQL LISTEN/NOTIFY
- [RRule NPM Package](https://www.npmjs.com/package/rrule) — Recurrence rule implementation, iCalendar RFC 5545 compliance
- [PagerDuty Documentation](https://support.pagerduty.com/main/docs/) — Escalation policies, notification policies, state machine patterns
- [Grafana Alerting Documentation](https://grafana.com/docs/grafana/latest/alerting/) — Webhook payload format, notification policies, alert routing
- [Grafana OnCall System Architecture](https://deepwiki.com/grafana/oncall/1.1-system-architecture) — IRM architecture patterns, policy matching, schedule resolution
- [Microsoft Azure Well-Architected: Incident Response](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/incident-response) — Architecture strategies, reliability patterns
- [IBM Cloud: Incident Management Reference Architecture](https://www.ibm.com/cloud/architecture/architectures/incidentManagementDomain/reference-architecture/) — Component boundaries, data flow patterns

### Secondary (MEDIUM confidence)
- [BullMQ vs Graphile Worker Comparison](https://medium.com/startup-nextjs/top-6-queue-management-solutions-for-your-next-js-app-2025-68d774c0624e) — 2025 job queue comparison
- [Better Stack On-Call Management Comparison](https://betterstack.com/community/comparisons/oncall-management-alternative/) — 2026 feature analysis, competitor positioning
- [PagerDuty Review for Alerting 2026](https://spike.sh/blog/pagerduty-review-for-alerting-2026/) — User complaints, pricing concerns, UX issues
- [Webhook Reliability Best Practices](https://hookdeck.com/webhooks/guides/taking-control-of-your-webhook-reliability) — Queue-first pattern, idempotency, Dead Letter Queue
- [Multi-Tenant Data Isolation Patterns](https://medium.com/@justhamade/architecting-secure-multi-tenant-data-isolation-d8f36cb0d25e) — Defense-in-depth approach, RLS patterns
- [Building On-call: Time, timezones, and scheduling](https://incident.io/blog/2026-buyers-guide-top-on-call-scheduling-tools-every-team-needs) — DST handling, timezone-aware calculations

### Tertiary (LOW confidence, needs validation)
- [System Design - Incident Response Platform like PagerDuty](https://archit2693-aj.medium.com/system-design-incident-response-platform-like-pagerduty-bfe369a0dd6) — High-level architecture ideas
- [RRule vs CRON Expression](https://medium.com/@jakpren3/rrule-vs-cron-expression-which-one-should-you-use-and-when-2084c4176548) — Use case comparison for scheduling

---
*Research completed: 2026-01-24*
*Ready for roadmap: yes*
*Critical decision pending: MySQL → PostgreSQL migration*
