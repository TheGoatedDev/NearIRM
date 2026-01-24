# Architecture Research

**Domain:** Incident Response Management (IRM) / On-Call Alerting
**Researched:** 2026-01-24
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                      External Alert Sources                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ Grafana  │  │ Monitor  │  │ Security │  │ Custom   │            │
│  │ Alertmgr │  │ Tools    │  │ Tools    │  │ Webhooks │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
└───────┼─────────────┼─────────────┼─────────────┼──────────────────┘
        │             │             │             │
        ↓             ↓             ↓             ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      Ingestion Layer                                 │
├─────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────────┐        │
│  │           Webhook Receiver (HTTP Endpoint)              │        │
│  │  • Parse incoming alert payload                         │        │
│  │  • Idempotency check (deduplication)                    │        │
│  │  • Queue for async processing                           │        │
│  │  • Fast 202 Accepted response                           │        │
│  └─────────────────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────────────────┘
        │
        ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      Processing Layer                                │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐              │
│  │ Alert        │  │ Policy       │  │ Schedule     │              │
│  │ Normalizer   │→│ Matcher      │→│ Resolver     │              │
│  └──────────────┘  └──────────────┘  └──────────────┘              │
│       │                  │                  │                       │
│       ↓                  ↓                  ↓                       │
│  [Create/Update]    [Find Policy]    [Get On-call]                 │
└─────────────────────────────────────────────────────────────────────┘
        │
        ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      State Management                                │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐           │
│  │           Incident State Machine                     │           │
│  │  FIRING → ACKNOWLEDGED → RESOLVED                    │           │
│  │     ↓           ↓                                     │           │
│  │  [Escalate] [Re-escalate]                            │           │
│  └──────────────────────────────────────────────────────┘           │
│  ┌──────────────────────────────────────────────────────┐           │
│  │           Escalation Orchestrator                    │           │
│  │  • Track acknowledgment timeouts                     │           │
│  │  • Schedule delayed escalation jobs                  │           │
│  │  • Handle re-escalation on timeout                   │           │
│  └──────────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────────┘
        │
        ↓
┌─────────────────────────────────────────────────────────────────────┐
│                      Notification Layer                              │
├─────────────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │  Email   │  │ Web Push │  │  Slack   │  │ Generic  │            │
│  │ Sender   │  │  Sender  │  │  Sender  │  │ Webhook  │            │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘            │
│       │             │             │             │                   │
│  [Track delivery status for all channels]                           │
└───────┼─────────────┼─────────────┼─────────────┼──────────────────┘
        ↓             ↓             ↓             ↓
┌─────────────────────────────────────────────────────────────────────┐
│                         End Users                                    │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ On-call  │  │ On-call  │  │ On-call  │  │ On-call  │            │
│  │ User 1   │  │ User 2   │  │ Team A   │  │ Team B   │            │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘            │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| Webhook Receiver | Accept external alerts, validate signature, deduplicate, enqueue | HTTP POST endpoint with fast 202 response |
| Alert Normalizer | Parse vendor-specific payloads, extract common fields (severity, labels, source) | Parser per webhook format (Grafana, generic) |
| Policy Matcher | Find notification policy based on alert metadata (severity, labels, source) | Tree-based label matching (root → children) |
| Schedule Resolver | Determine current on-call user/team for a policy step | Time-based rotation algorithm with weekly periods |
| Incident State Machine | Track alert lifecycle (firing → ack → resolved) | State transitions with event sourcing |
| Escalation Orchestrator | Schedule delayed jobs for timeouts, trigger next escalation step | Job queue with delayed execution |
| Notification Senders | Deliver notifications via channels, track delivery status | Channel-specific API clients (SMTP, VAPID, HTTP) |

## Recommended Project Structure

```
src/
├── server/
│   ├── api/
│   │   ├── routers/
│   │   │   ├── alert.ts              # Alert CRUD (existing)
│   │   │   ├── target.ts             # Notification targets (existing)
│   │   │   ├── delivery.ts           # Delivery tracking (existing)
│   │   │   ├── team.ts               # NEW: Team management
│   │   │   ├── policy.ts             # NEW: Notification policy CRUD
│   │   │   ├── schedule.ts           # NEW: Schedule management
│   │   │   ├── incident.ts           # NEW: Incident lifecycle
│   │   │   └── webhook.ts            # NEW: Webhook ingestion endpoint
│   │   └── services/
│   │       ├── ingestion/
│   │       │   ├── parsers.ts        # Alert payload parsers
│   │       │   ├── deduplication.ts  # Idempotency checking
│   │       │   └── normalizer.ts     # Alert normalization
│   │       ├── routing/
│   │       │   ├── policy-matcher.ts # Policy matching logic
│   │       │   └── schedule-resolver.ts # On-call resolution
│   │       ├── escalation/
│   │       │   ├── state-machine.ts  # Incident state transitions
│   │       │   ├── orchestrator.ts   # Escalation timing and scheduling
│   │       │   └── jobs.ts           # Background job definitions
│   │       └── notifications/
│   │           └── senders.ts        # Multi-channel senders (existing)
│   ├── db/
│   │   └── schema/
│   │       ├── alerts.ts             # Alert table (existing)
│   │       ├── notifications.ts      # Targets, deliveries (existing)
│   │       ├── teams.ts              # NEW: Teams schema
│   │       ├── policies.ts           # NEW: Notification policies
│   │       ├── schedules.ts          # NEW: On-call schedules
│   │       ├── incidents.ts          # NEW: Incident tracking
│   │       └── escalations.ts        # NEW: Escalation steps/history
│   └── jobs/
│       ├── worker.ts                 # Job queue worker
│       └── definitions/
│           ├── escalation.ts         # Escalation timeout jobs
│           └── auto-resolve.ts       # Auto-resolve timeout jobs
├── app/
│   └── api/
│       ├── webhook/
│       │   ├── grafana/route.ts      # Grafana webhook receiver
│       │   └── generic/route.ts      # Generic webhook receiver
│       └── trpc/[trpc]/route.ts      # tRPC endpoint (existing)
```

### Structure Rationale

- **services/:** Domain logic separated from routers for testability and reuse across API and webhook endpoints
- **ingestion/:** Webhook-specific concerns (parsing, dedup, normalization) isolated from policy routing
- **routing/:** Policy matching and schedule resolution decoupled from notification delivery
- **escalation/:** State machine and orchestrator separate concerns (state vs timing)
- **jobs/:** Background work (delayed escalations, auto-resolve) isolated from synchronous API

## Architectural Patterns

### Pattern 1: Queue-First Ingestion

**What:** Webhook receiver immediately enqueues alert for async processing, returns 202 Accepted

**When to use:** Always for external webhook ingestion to ensure reliability and fast response

**Trade-offs:**
- **Pros:** Fast webhook response (<50ms), survives processing spikes, enables retry logic
- **Cons:** Adds latency (seconds) between ingestion and notification, requires job queue infrastructure

**Example:**
```typescript
// Webhook endpoint: /api/webhook/grafana/route.ts
export async function POST(request: Request) {
  const payload = await request.json();

  // Idempotency check
  const dedupKey = payload.externalId || hashPayload(payload);
  const exists = await checkDuplication(dedupKey);
  if (exists) return new Response(null, { status: 202 });

  // Enqueue for async processing
  await enqueueJob('alert.ingest', { payload, dedupKey });

  // Fast response
  return new Response(null, { status: 202 });
}

// Background worker processes from queue
async function processAlertIngestion(job: { payload, dedupKey }) {
  const alert = await normalizeAlert(job.payload);
  const policy = await matchPolicy(alert);
  const incident = await createOrUpdateIncident(alert, policy);
  await scheduleNotifications(incident);
}
```

### Pattern 2: Tree-Based Policy Matching

**What:** Notification policies organized as a tree, with root policy as default and child policies for specific conditions

**When to use:** When different alert types need different routing rules (e.g., critical → team A, warning → team B)

**Trade-offs:**
- **Pros:** Flexible matching, allows inheritance/fallback, mirrors industry standards (Grafana OnCall)
- **Cons:** More complex than flat list, need clear evaluation order

**Example:**
```typescript
// Policy tree evaluation
async function matchPolicy(alert: Alert, orgId: string) {
  // Start with root policy
  let policy = await getRootPolicy(orgId);

  // Traverse tree depth-first
  const children = await getPolicyChildren(policy.id);

  for (const child of children) {
    if (matchesAllConditions(alert, child.matchers)) {
      policy = child;
      // Continue checking grandchildren
      const grandchildren = await getPolicyChildren(child.id);
      if (grandchildren.length > 0) {
        return matchPolicy(alert, grandchildren);
      }
    }
  }

  return policy;
}

// Matcher example
interface PolicyMatcher {
  field: 'severity' | 'label' | 'source';
  operator: 'equals' | 'contains' | 'regex';
  value: string;
}
```

### Pattern 3: State Machine for Incident Lifecycle

**What:** Explicit state transitions (FIRING → ACKNOWLEDGED → RESOLVED) with guards and side effects

**When to use:** Always for incident tracking to ensure valid state transitions and enable event sourcing

**Trade-offs:**
- **Pros:** Prevents invalid states, enables audit log, clear business logic
- **Cons:** More code than boolean flags, requires understanding of state machines

**Example:**
```typescript
// State machine definition
type IncidentState = 'firing' | 'acknowledged' | 'resolved';

const transitions = {
  firing: ['acknowledged', 'resolved'],
  acknowledged: ['firing', 'resolved'], // Can re-fire if new alert
  resolved: [], // Terminal state
};

async function transitionIncident(
  incidentId: string,
  newState: IncidentState,
  userId?: string
) {
  const incident = await getIncident(incidentId);

  // Validate transition
  if (!transitions[incident.state].includes(newState)) {
    throw new Error(`Cannot transition from ${incident.state} to ${newState}`);
  }

  // Side effects based on transition
  if (newState === 'acknowledged') {
    await cancelEscalationJobs(incidentId);
    await recordAcknowledgment(incidentId, userId);
  } else if (newState === 'resolved') {
    await cancelAllJobs(incidentId);
    await recordResolution(incidentId, userId);
  } else if (newState === 'firing' && incident.state === 'acknowledged') {
    // Re-escalation: new alert came in
    await scheduleEscalation(incidentId);
  }

  // Persist state change
  await updateIncidentState(incidentId, newState);
}
```

### Pattern 4: Delayed Job Scheduling for Escalation

**What:** Use job queue with delay to schedule escalation timeouts (e.g., escalate after 5 minutes if no ack)

**When to use:** For any time-based triggering (escalation timeouts, auto-resolve, re-notification)

**Trade-offs:**
- **Pros:** Reliable, persistent, survives restarts, centralized timing logic
- **Cons:** Requires job queue infrastructure (BullMQ, pg-boss, or database polling)

**Example:**
```typescript
// Schedule escalation chain
async function scheduleEscalation(incident: Incident, policy: Policy) {
  for (let i = 0; i < policy.steps.length; i++) {
    const step = policy.steps[i];
    const delay = i === 0 ? 0 : step.timeoutMinutes * 60 * 1000;

    await enqueueJob('escalation.notify', {
      incidentId: incident.id,
      stepIndex: i,
      attemptNumber: 1,
    }, { delay });
  }
}

// Escalation job handler
async function handleEscalationJob(job: {
  incidentId: string;
  stepIndex: number;
  attemptNumber: number;
}) {
  const incident = await getIncident(job.incidentId);

  // Check if already acknowledged or resolved
  if (incident.state !== 'firing') {
    console.log('Incident already handled, skipping escalation');
    return;
  }

  // Send notifications for this step
  const policy = await getPolicy(incident.policyId);
  const step = policy.steps[job.stepIndex];
  await notifyStep(incident, step);

  // Record escalation attempt
  await recordEscalation(job.incidentId, job.stepIndex, job.attemptNumber);
}

// Cancel escalation on acknowledgment
async function onAcknowledge(incidentId: string) {
  // Remove all pending escalation jobs for this incident
  await cancelJobsForIncident(incidentId);
}
```

## Data Flow

### Alert Ingestion Flow

```
External Source (Grafana)
    ↓ [POST /api/webhook/grafana]
Webhook Receiver
    ↓ [Validate signature, extract externalId]
Deduplication Check
    ↓ [Check if externalId exists in incidents table]
    ├─ Exists → Update incident, return 202
    └─ New → Continue
Enqueue Job ('alert.ingest')
    ↓ [Return 202 to webhook source]
─────────────── [Async boundary] ───────────────
Job Worker picks up 'alert.ingest'
    ↓
Parse Alert (Grafana format → normalized)
    ↓
Policy Matcher (find notification policy)
    ↓
Schedule Resolver (get on-call user/team)
    ↓
Create/Update Incident (firing state)
    ↓
Schedule Escalation Jobs (step 0 at 0s, step 1 at +5min, step 2 at +10min)
    ↓
─────────────── [Return job success] ───────────────
```

### Notification & Escalation Flow

```
Escalation Job fires (delay elapsed)
    ↓
Load Incident and Policy
    ↓
Check incident state
    ├─ ACKNOWLEDGED or RESOLVED → Skip (job cancelled)
    └─ FIRING → Continue
    ↓
Load Policy Step (team or schedule reference)
    ↓
Resolve Target Users
    ├─ Step target = Team → All team members
    └─ Step target = Schedule → Current on-call user(s)
    ↓
Load User Notification Preferences
    ├─ Policy importance = STANDARD → Use standard channel
    └─ Policy importance = IMPORTANT → Use important channel
    ↓
Send Notifications (email, push, Slack, webhook)
    ↓
Record Deliveries (alertDeliveries table)
    ↓
Record Escalation Attempt (escalationHistory table)
```

### Acknowledgment Flow

```
User clicks "Acknowledge" button
    ↓ [tRPC: api.incident.acknowledge]
Load Incident
    ↓
Validate state (must be FIRING or ACKNOWLEDGED)
    ↓
Transition to ACKNOWLEDGED
    ↓
Cancel all pending escalation jobs
    ↓
Record acknowledgment (who, when)
    ↓
Return success → UI updates
```

### Resolution Flow

```
External webhook sends "resolved" event
    ↓ [POST /api/webhook/grafana with status=resolved]
Load Incident by externalId
    ↓
Transition to RESOLVED
    ↓
Cancel all pending jobs (escalation, auto-resolve)
    ↓
Record resolution (source: webhook, when)
    ↓
Return 202
```

OR

```
Auto-resolve timeout job fires (e.g., 30 minutes no new firing)
    ↓
Load Incident
    ↓
Check if new firing events received since timeout started
    ├─ New firing → Cancel job, keep incident open
    └─ No new firing → Continue
    ↓
Transition to RESOLVED
    ↓
Record resolution (source: timeout, when)
```

### Key Data Flows

1. **Webhook → Incident:** External alert creates or updates incident, always idempotent via externalId
2. **Incident → Escalation Jobs:** Each incident spawns N delayed jobs (one per policy step)
3. **Job → Notifications:** Each job resolves targets, sends to users, records delivery
4. **Acknowledgment → Job Cancellation:** User action stops escalation chain
5. **Resolution → Cleanup:** All jobs cancelled, incident marked terminal

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| 0-100 alerts/day | Single Next.js server, in-process job queue (pg-boss or database polling), MySQL primary |
| 100-10k alerts/day | Separate job worker process, Redis-based queue (BullMQ), read replica for dashboards |
| 10k+ alerts/day | Horizontal job workers, queue partitioning by org, caching layer for schedule resolution |

### Scaling Priorities

1. **First bottleneck:** Job queue throughput (escalation delays pile up)
   - **Fix:** Move from database polling to Redis-based queue (BullMQ)
   - **When:** When average job delay exceeds policy timeout (e.g., 5min escalation delayed by 6min)

2. **Second bottleneck:** Webhook ingestion latency (slow dedup checks)
   - **Fix:** Cache recent externalIds in Redis, add database index on incidents.externalId
   - **When:** Webhook response time >200ms consistently

3. **Third bottleneck:** Schedule resolution (DB queries for every notification)
   - **Fix:** Cache current on-call user per schedule with TTL = rotation period / 2
   - **When:** Notification sending delayed by >1s due to schedule lookups

## Anti-Patterns

### Anti-Pattern 1: Synchronous Notification in Webhook Handler

**What people do:** Receive webhook → create incident → send notifications → return 200

**Why it's wrong:**
- Webhook times out if notification sending is slow (SMTP can take 5s+)
- Retries from source create duplicate incidents
- Can't handle notification bursts

**Do this instead:** Queue-first pattern (pattern 1 above) — always enqueue, always return 202 fast

### Anti-Pattern 2: Boolean Flags Instead of State Machine

**What people do:** `acknowledged: boolean, resolved: boolean` flags on incident

**Why it's wrong:**
- Invalid states possible (both true, both false)
- Can't track transitions or sequence
- No audit trail of who changed what when
- Hard to add new states (e.g., "snoozed")

**Do this instead:** Use explicit `state: 'firing' | 'acknowledged' | 'resolved'` enum with state machine transitions

### Anti-Pattern 3: Schedule Calculation on Every Notification

**What people do:** Recalculate current on-call from schedule definition every time notification sent

**Why it's wrong:**
- Expensive (date math, timezone conversion, rotation logic)
- Inconsistent (time passes between policy steps)
- Hard to debug ("who was on-call when alert fired?")

**Do this instead:** Resolve schedule once when incident created, cache result, reuse for all escalation steps

### Anti-Pattern 4: Hard-Coded Timeout Values

**What people do:** `setTimeout(escalate, 5 * 60 * 1000)` in application code

**Why it's wrong:**
- Lost on server restart
- Can't cancel or modify timeout
- No persistence or audit
- Can't handle long delays (hours/days)

**Do this instead:** Use job queue with delayed jobs (pattern 4 above) — persistent, cancellable, restartable

### Anti-Pattern 5: Direct Team Assignment Without Policies

**What people do:** Alert has `teamId` column, notifications sent directly to team members

**Why it's wrong:**
- No flexibility (can't route by severity, labels)
- No escalation chain (single team only)
- Manual assignment required for every alert
- Can't handle schedule rotation

**Do this instead:** Policy-based routing (pattern 2) — flexible matching, automatic assignment, supports schedules

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Grafana Alert Manager | Webhook POST to `/api/webhook/grafana` | Standard payload format, includes externalId, status, labels |
| Generic Monitoring | Webhook POST to `/api/webhook/generic` | Custom payload, requires mapping config |
| Stripe | Webhook for subscription events (existing) | Already integrated via Better Auth plugin |
| Email SMTP | Outbound SMTP via Nodemailer (existing) | Used for both auth emails and alert notifications |
| Web Push | VAPID protocol via web-push library (existing) | Requires service worker on client |
| Slack | Incoming webhook HTTP POST (existing) | Per-team webhook URL configuration |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Webhook Handler ↔ Job Queue | Async via enqueue/worker | Decouples ingestion from processing |
| Policy Matcher ↔ Schedule Resolver | Direct function call | Same transaction, ensures consistency |
| Escalation Orchestrator ↔ Notification Senders | Direct function call | Track delivery in same transaction |
| tRPC Router ↔ Services | Direct import and call | Routers are thin wrappers, logic in services |
| Job Worker ↔ Database | Direct via Drizzle ORM | Same DB connection pattern as API |

## Build Order Implications

Based on dependencies between components, suggested build sequence:

### Phase 1: Data Model & Core State
**Why first:** Foundation for everything else
- Teams table and router (extends existing org model)
- Incidents table with state machine
- Escalation history table
- Update alerts table to reference incidents

### Phase 2: Schedule & Policy
**Why second:** Needed before routing can work
- Schedules table and resolution algorithm
- Policies table with tree structure
- Policy matcher service
- Schedule resolver service

### Phase 3: Ingestion
**Why third:** Can create incidents manually for testing phases 1-2
- Webhook receiver endpoints
- Alert parser for Grafana format
- Deduplication logic
- Job queue infrastructure

### Phase 4: Escalation
**Why fourth:** Most complex, depends on all prior phases
- Escalation orchestrator
- Delayed job definitions
- State machine transitions
- Job cancellation logic

### Phase 5: UI & Refinements
**Why last:** Functional backend first, then polish
- Policy management UI
- Schedule management UI
- Incident dashboard
- Acknowledgment buttons

## Sources

**Architecture patterns:**
- [Microsoft Azure: Incident Management Architecture Strategies](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/incident-response)
- [IBM Cloud: Incident Management Reference Architecture](https://www.ibm.com/cloud/architecture/architectures/incidentManagementDomain/reference-architecture/)
- [AWS Well-Architected: Incident Response](https://docs.aws.amazon.com/wellarchitected/latest/framework/sec-incresp.html)

**On-call alerting systems:**
- [Grafana OnCall System Architecture](https://deepwiki.com/grafana/oncall/1.1-system-architecture)
- [Medium: Building Intelligent Incident Prioritization](https://medium.com/@nage2388/building-an-intelligent-incident-prioritization-and-alerting-system-for-modern-sre-and-devops-teams-e57e9d44bbbe)
- [Microsoft Azure: Monitoring and Alerting Strategy](https://learn.microsoft.com/en-us/azure/well-architected/reliability/monitoring-alerting-strategy)

**Event orchestration & escalation:**
- [PagerDuty: Event Orchestration](https://support.pagerduty.com/main/docs/event-orchestration)
- [PagerDuty: Escalation Policy Basics](https://support.pagerduty.com/main/docs/escalation-policies)
- [Medium: System Design - Incident Response Platform like PagerDuty](https://archit2693-aj.medium.com/system-design-incident-response-platform-like-pagerduty-bfe369a0dd6)

**Alert routing & notification policies:**
- [Grafana: Notification Policies](https://grafana.com/docs/grafana/latest/alerting/fundamentals/notifications/notification-policies/)
- [Grafana: Configure Notification Policies](https://grafana.com/docs/grafana/latest/alerting/configure-notifications/create-notification-policy/)
- [Grafana Blog: Simplified Routing in Grafana Alerting](https://grafana.com/blog/2024/04/02/simplified-routing-in-grafana-alerting-easy-secure-and-powerful/)

**Escalation implementation:**
- [PagerTree: Escalation Policies](https://pagertree.com/docs/escalation-policies)
- [ilert: Escalation Policies](https://docs.ilert.com/on-call-management-and-escalations/escalation-policies)
- [Better Stack: How to Design Escalation Policies](https://betterstack.com/community/guides/incident-management/escalation-policies/)
- [Atlassian: Escalation Policies for Incident Management](https://www.atlassian.com/incident-management/on-call/escalation-policies)

**Webhook reliability & deduplication:**
- [Hookdeck: Webhooks at Scale](https://hookdeck.com/blog/webhooks-at-scale)
- [DEV: Webhooks at Scale - Designing an Idempotent System](https://dev.to/art_light/webhooks-at-scale-designing-an-idempotent-replay-safe-and-observable-webhook-system-7lk)
- [Latenode: Webhook Deduplication Checklist](https://latenode.com/blog/webhook-deduplication-checklist-for-developers)
- [Medium: Top 7 Webhook Reliability Tricks for Idempotency](https://medium.com/@kaushalsinh73/top-7-webhook-reliability-tricks-for-idempotency-a098f3ef5809)
- [Integrate.io: Webhook Best Practices](https://www.integrate.io/blog/apply-webhook-best-practices/)

**Job queues & delayed scheduling:**
- [BullMQ: Delayed Jobs](https://docs.bullmq.io/guide/jobs/delayed)
- [Medium: Airbnb - Building Dynein Distributed Delayed Job Queue](https://medium.com/airbnb-engineering/dynein-building-a-distributed-delayed-job-queueing-system-93ab10f05f99)
- [Open Replay: Job Queues Explained - Workers, Retries, and Scheduling](https://blog.openreplay.com/job-queues-explained-workers-retries-scheduling/)

**On-call schedules:**
- [Grafana: On-Call Schedule Examples](https://grafana.com/docs/grafana-cloud/alerting-and-irm/irm/manage/on-call-schedules/examples/)
- [Atlassian: A Better Approach to On-Call Scheduling](https://www.atlassian.com/incident-management/on-call/on-call-schedules)
- [Everhour: On-Call Schedules - Smart Rotation, Zero Burnout](https://everhour.com/blog/oncall-schedules/)

---
*Architecture research for: Incident Response Management / On-Call Alerting*
*Researched: 2026-01-24*
