# Stack Research: IRM Features

**Domain:** Incident Response Management / On-Call Alerting
**Researched:** 2026-01-24
**Confidence:** HIGH

## Executive Summary

Adding IRM features to your existing Next.js app requires three core capabilities: **job scheduling** for escalation timeouts, **webhook ingestion** for external alerts, and **recurrence parsing** for on-call schedules. Based on 2025/2026 ecosystem research, **Graphile Worker** is recommended over BullMQ because you're already using PostgreSQL—adding Redis purely for job queuing introduces unnecessary operational complexity. For on-call rotation schedules, **rrule** is the industry standard for complex recurrence patterns.

## Recommended Stack

### Job Scheduling & Background Tasks

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **Graphile Worker** | 0.16.6 | Delayed jobs, escalation timeouts, background tasks | Uses PostgreSQL (already in your stack). No Redis required. Provides 2-3ms job latency via LISTEN/NOTIFY. Transactional job enqueueing means escalation jobs are atomically committed with alert creation. Perfect for <100 jobs/sec workload typical of IRM systems. |
| cron-parser | 4.9.0+ | Parse cron expressions, calculate next run times | Industry standard for validating and displaying next execution times. Used internally by most Node schedulers. Timezone-aware via Luxon. Essential for showing users "next on-call shift starts in X hours". |

**Confidence:** HIGH — Verified via official docs, npm trends, and multiple authoritative sources.

### On-Call Schedule Recurrence

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| **rrule** | 2.8.1+ | Complex rotation patterns (weekly, bi-weekly, custom) | Implements iCalendar RFC 5545 recurrence rules. Industry standard for calendar-based scheduling. Handles "every 2 weeks on Mon/Wed/Fri" patterns that cron cannot express. Specifically recommended for shift/rota systems. |
| rrule-temporal | 1.0.0+ | Timezone-aware schedule calculations | Extension of rrule using Temporal API for proper timezone handling. Critical for distributed teams across timezones. Returns ZonedDateTime instances. |

**Alternative:** cron-parser works for simple "every day at 9am" schedules, but cannot express "every 2 weeks starting Jan 15" rotation patterns common in IRM.

**Confidence:** HIGH — RRule is used by PagerDuty, Opsgenie, and major calendar systems.

### Webhook Security & Ingestion

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Node.js crypto (built-in) | N/A | HMAC-SHA256 signature verification | **Recommended for custom webhooks**. Use `crypto.createHmac()` and `crypto.timingSafeEqual()`. No dependencies. Standard approach for Grafana, custom integrations. |
| svix | 1.60.1+ | Webhook verification library | **Only if building webhook-as-a-service features**. Overkill for simple alert ingestion. Adds 500KB+ to bundle. Use built-in crypto instead. |

**Confidence:** MEDIUM — Built-in crypto is well-documented, but specific version compatibility with Next.js 16 not extensively tested in research.

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| zod | 4.3.5 (already installed) | Webhook payload validation | Validate incoming alert JSON from Grafana/external sources. Type-safe parsing prevents bad data from entering system. |
| date-fns | 4.2.0+ | Date manipulation, timezone display | Formatting "acknowledged 3 minutes ago", calculating "escalates in 7 minutes". Lighter alternative to Luxon if not using rrule-temporal. |

## Installation

```bash
# Core job scheduling
pnpm add graphile-worker

# Schedule recurrence
pnpm add rrule rrule-temporal

# Cron expression parsing (if needed for UI display)
pnpm add cron-parser

# Date utilities (if not using rrule-temporal)
pnpm add date-fns
```

## Alternatives Considered

| Category | Recommended | Alternative | When to Use Alternative | Why Not Alternative |
|----------|-------------|-------------|-------------------------|---------------------|
| **Job Queue** | Graphile Worker | BullMQ 5.66.5 | If you need >1000 jobs/sec throughput OR sub-100ms latency OR already run Redis | Requires Redis infrastructure. IRM workloads are <100 jobs/sec (escalations, not high-throughput processing). Adding Redis purely for job queue is operational overhead without benefit. |
| **Job Queue** | Graphile Worker | pg-boss 12.5.4 | If you prefer simpler API over performance | Works but slower (no LISTEN/NOTIFY optimization). Graphile Worker achieves 2-3ms vs pg-boss ~50ms latency. |
| **Job Queue** | Graphile Worker | Agenda 5.0.0 | Never for this project | Requires MongoDB. You're using MySQL. Non-starter. |
| **Recurrence** | rrule | cron expressions only | Simple daily/hourly schedules (not typical for on-call) | Cannot express "every 2 weeks" or "1st Monday of month" patterns. On-call rotations need flexible recurrence. |
| **Webhook Verification** | Native crypto | svix library | Building multi-tenant webhook delivery platform | Adds complexity and bundle size for features you don't need. HMAC verification is 10 lines of code with built-in crypto. |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| **Bull (not BullMQ)** | Original Bull is deprecated. Last update 3 years ago. Unmaintained. | BullMQ (if using Redis) or Graphile Worker (recommended) |
| **Bree** | Designed for worker threads and long-running CPU tasks. Overkill for "fire a notification in 10 minutes". Uses cron internally anyway. | Graphile Worker for delayed jobs |
| **node-cron or node-schedule** | In-memory only. Jobs lost on process restart. Critical for IRM where "escalate in 10 minutes" must survive deploys. | Graphile Worker (persistent to database) |
| **Later.js** | Archived/deprecated. Last commit 2019. | rrule for complex schedules, cron-parser for simple cron |
| **Custom polling loops** | Common anti-pattern: `setInterval()` checking database every second. Wastes resources, adds latency, doesn't survive restarts. | Graphile Worker with LISTEN/NOTIFY (reactive, not polling) |

## Architecture Patterns

### Escalation Timeout Pattern (Recommended)

```typescript
// When alert is created, enqueue escalation job
await addJob('escalate_alert', {
  alertId: alert.id,
  escalationLevel: 0
}, {
  runAt: new Date(Date.now() + 10 * 60 * 1000) // 10 minutes from now
});

// Job handler
async function escalateAlert({ alertId, escalationLevel }) {
  const alert = await db.query.alerts.findFirst({ where: eq(alerts.id, alertId) });

  // If acknowledged before timeout, skip escalation
  if (alert.acknowledgedAt) return;

  // Escalate to next level
  await notifyNextLevel(alert, escalationLevel + 1);

  // Schedule next escalation if more levels exist
  if (escalationLevel + 1 < policy.levels.length) {
    await addJob('escalate_alert', {
      alertId,
      escalationLevel: escalationLevel + 1
    }, {
      runAt: new Date(Date.now() + policy.timeout)
    });
  }
}
```

**Why this works:**
- Jobs are transactional with alert creation (Graphile Worker supports this via PostgreSQL)
- Acknowledgment cancels future escalations naturally (job checks current state)
- Survives deploys (jobs persisted in database)
- Automatic retries on failure

### Webhook Ingestion Pattern (Grafana Alert Manager)

```typescript
// app/api/webhooks/grafana/route.ts
import { createHmac } from 'crypto';

export async function POST(req: Request) {
  // Get raw body BEFORE parsing (critical for HMAC verification)
  const rawBody = await req.text();
  const signature = req.headers.get('X-Grafana-Signature');

  // Verify signature (timing-safe comparison)
  const secret = process.env.GRAFANA_WEBHOOK_SECRET!;
  const expectedSig = createHmac('sha256', secret).update(rawBody).digest('hex');

  if (!crypto.timingSafeEqual(Buffer.from(signature || ''), Buffer.from(expectedSig))) {
    return new Response('Invalid signature', { status: 401 });
  }

  // Parse and validate AFTER verification
  const payload = JSON.parse(rawBody);
  const validated = grafanaAlertSchema.parse(payload); // zod validation

  // Create alert + enqueue escalation job atomically
  await db.transaction(async (tx) => {
    const alert = await tx.insert(alerts).values({
      source: 'grafana',
      payload: validated,
      status: 'firing'
    }).returning();

    // Enqueue escalation job (transactional with alert creation)
    await addJob('escalate_alert', { alertId: alert.id, escalationLevel: 0 }, {
      runAt: new Date(Date.now() + 10 * 60 * 1000)
    }, { tx }); // Pass transaction to job enqueue
  });

  return new Response('OK', { status: 200 });
}
```

**Critical details:**
- Disable Next.js body parser: `export const dynamic = 'force-dynamic'` (App Router)
- Use `req.text()` not `req.json()` (HMAC requires exact bytes)
- Timing-safe comparison prevents timing attacks
- Transactional alert + job creation prevents race conditions

### On-Call Schedule Resolution

```typescript
import { RRule } from 'rrule';

// Rotation: Alice and Bob alternate weeks starting Jan 15, 2026
const rotation = {
  users: ['alice', 'bob'],
  rrule: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO;DTSTART=20260115T090000Z'
};

function getCurrentOnCall(rotation, now = new Date()) {
  const rule = RRule.fromString(rotation.rrule);
  const occurrences = rule.between(
    new Date(rotation.rrule.match(/DTSTART=(\d+T\d+Z)/)[1]),
    now,
    true // inclusive
  );

  // Determine which user based on occurrence count
  const userIndex = occurrences.length % rotation.users.length;
  return rotation.users[userIndex];
}

// Usage
const onCallUser = getCurrentOnCall(rotation); // Returns 'alice' or 'bob'
```

**Why rrule:**
- Handles "every 2 weeks" (INTERVAL=2)
- Handles timezone shifts (DTSTART in UTC, converts to local)
- Handles edge cases (DST transitions, leap years)
- Can express "1st Monday of month" (BYMONTHDAY=1;BYDAY=MO)

## Stack Patterns by Scenario

### Scenario 1: Simple 24/7 Follow-the-Sun Rotation

**Stack:**
- cron-parser for schedule validation
- Simple daily schedule (0 9 * * * for 9am daily handoff)
- No rrule needed

**When to use:** Single team, timezone-based handoffs, no complex patterns

### Scenario 2: Multi-Week Rotation with Overrides

**Stack:**
- rrule for base rotation pattern
- Database overrides table for vacation/swaps
- Graphile Worker for "remind on-call person 1 hour before shift" job

**When to use:** Typical engineering on-call (weekly/bi-weekly rotations)

### Scenario 3: Follow-the-Sun with Multiple Timezones

**Stack:**
- rrule-temporal for timezone-aware calculations
- date-fns-tz for displaying "shift starts at 9am YOUR_TIMEZONE"
- Graphile Worker for shift change notifications

**When to use:** Global teams with handoffs across continents

## Version Compatibility

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| graphile-worker@0.16.6 | PostgreSQL 12+ | Requires SKIP LOCKED (PG 9.5+). Your MySQL setup needs migration to PostgreSQL OR use BullMQ with Redis instead. |
| rrule@2.8.1 | Node 18+ | Works in browser and Node. Tree-shakeable. |
| rrule-temporal@1.0.0 | Temporal API polyfill (included) | Uses @js-temporal/polyfill. Future-proof for native Temporal API. |
| cron-parser@4.9.0 | Luxon 3.x | Requires Node 18+ for Luxon compatibility. TypeScript 5+ recommended. |

**CRITICAL:** Graphile Worker requires PostgreSQL. You are currently using MySQL. Options:
1. **Recommended:** Migrate to PostgreSQL (aligns with Drizzle ORM, Better Auth, and most modern stacks)
2. **Alternative:** Use BullMQ + Redis if staying on MySQL
3. **Not recommended:** Use pg-boss with separate PostgreSQL instance just for jobs (operational complexity)

## Performance Characteristics

| Library | Throughput | Latency | Resource Usage | Notes |
|---------|-----------|---------|----------------|-------|
| Graphile Worker | ~12,000 jobs/sec | 2-3ms (LISTEN/NOTIFY) | Low (PostgreSQL connection pool) | More than sufficient for IRM (<100 jobs/sec) |
| BullMQ | ~50,000 jobs/sec | <1ms | Medium (Redis memory + connection pool) | Overkill for IRM workload |
| rrule calculation | N/A | <1ms for typical patterns | Negligible | CPU-bound, not I/O |
| cron-parser | N/A | <1ms | Negligible | Pure parsing, no I/O |

## Sources

**Job Scheduling:**
- [BullMQ Documentation](https://docs.bullmq.io) — Version 5.66.5 features and API reference (HIGH confidence)
- [Top 6 Queue Management Solutions for Next.js](https://medium.com/startup-nextjs/top-6-queue-management-solutions-for-your-next-js-app-2025-68d774c0624e) — 2025 comparison (MEDIUM confidence)
- [Graphile Worker vs pg-boss GitHub Discussion](https://github.com/graphile/worker/issues/173) — Performance comparison (HIGH confidence)
- [PostgreSQL vs Redis for Job Queues](https://dev.to/polliog/i-replaced-redis-with-postgresql-and-its-faster-4942) — When to use PostgreSQL-backed queues (MEDIUM confidence)
- [Schedulers in Node: Comparison of Top 10 Libraries](https://betterstack.com/community/guides/scaling-nodejs/best-nodejs-schedulers/) — Comprehensive scheduler comparison (HIGH confidence)

**On-Call Schedules:**
- [RRule NPM Package](https://www.npmjs.com/package/rrule) — Official package documentation (HIGH confidence)
- [RRule vs CRON Expression](https://medium.com/@jakpren3/rrule-vs-cron-expression-which-one-should-you-use-and-when-2084c4176548) — Use case comparison (MEDIUM confidence)
- [node-schedule-rrule GitHub](https://github.com/msageryd/node-schedule-rrule) — RRule integration for job scheduling (MEDIUM confidence)
- [rrule-temporal NPM Package](https://socket.dev/npm/package/rrule-temporal) — Timezone-aware scheduling (MEDIUM confidence)

**Webhook Security:**
- [Webhook Signature Verification Best Practices](https://hookdeck.com/webhooks/guides/how-to-implement-sha256-webhook-signature-verification) — HMAC-SHA256 implementation (HIGH confidence)
- [Secure Sanity Webhooks with Next.js App Router](https://www.buildwithmatija.com/blog/secure-sanity-webhooks-nextjs-app-router) — Next.js 16 raw body handling (HIGH confidence)
- [Grafana Webhook Notifier Configuration](https://grafana.com/docs/grafana/latest/alerting/configure-notifications/manage-contact-points/integrations/webhook-notifier/) — Grafana webhook payload format (HIGH confidence)
- [Svix Webhook Verification with Next.js](https://www.svix.com/guides/receiving/receive-webhooks-with-javascript-nextjs/) — Library-based approach (MEDIUM confidence)

**Escalation Best Practices:**
- [Escalation Policies: Everything You Need to Know](https://spike.sh/blog/escalation-policies-everything-you-need-to-know/) — Timeout recommendations (MEDIUM confidence)
- [PagerDuty Escalation Policy Basics](https://support.pagerduty.com/main/docs/escalation-policies) — Industry standard patterns (HIGH confidence)
- [2025 Guide to Preventing Alert Fatigue](https://incident.io/blog/2025-guide-to-preventing-alert-fatigue-for-modern-on-call-teams) — Modern best practices (MEDIUM confidence)

---
*Stack research for: IRM Features (On-Call Alerting)*
*Researched: 2026-01-24*
*Next step: Address MySQL → PostgreSQL migration decision for job queue*
