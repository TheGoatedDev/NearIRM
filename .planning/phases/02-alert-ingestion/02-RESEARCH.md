# Phase 2: Alert Ingestion - Research

**Researched:** 2026-01-27
**Domain:** Webhook Ingestion, Alert Deduplication, and Normalization
**Confidence:** HIGH

## Summary

Phase 2 implements reliable webhook ingestion from Grafana Alertmanager and custom sources, using the queue-first async pattern established in Phase 1. The research confirms that the existing BullMQ + Redis infrastructure provides the foundation for fast webhook acceptance (return 202 immediately, process async), while Zod handles payload validation and hash-wasm (already in project) enables efficient incident key computation.

**Key findings:**
1. Grafana Alertmanager sends a well-documented JSON payload with `fingerprint` field, labels, annotations, and state information - this maps cleanly to our internal alert model
2. API key authentication via `X-API-Key` header is the standard pattern for webhook receivers - one key per integration enables independent revocation
3. Incident key computation should use xxHash64 (via hash-wasm) for speed, hashing canonical JSON of `alertname + labels`
4. Deduplication time window of 24 hours is industry standard (PagerDuty uses similar approach) - after window, same alert creates new incident

**Primary recommendation:** Use Next.js App Router API routes for webhook endpoints (not tRPC), validate with Zod, immediately enqueue to BullMQ, and process alerts asynchronously in workers.

## Standard Stack

The established libraries/tools for webhook ingestion and alert processing:

### Core (Already in Project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| BullMQ | 5.67.0 | Async job processing | Phase 1 established, queue-first pattern for webhook ingestion |
| Zod | 4.3.5 | Payload validation | Type-safe schema validation, already used throughout codebase |
| hash-wasm | 4.12.0 | Fast hashing | Already in project, provides xxHash64 for incident key computation |
| Drizzle ORM | 0.45.1 | Database operations | Existing stack, transactions for atomic alert + audit operations |

### Supporting (No New Dependencies Needed)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @paralleldrive/cuid2 | 3.0.6 | ID generation | Already in project, use for alert and integration IDs |
| crypto (Node built-in) | - | API key generation | Generate secure random API keys for integrations |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| xxHash64 | SHA-256 | SHA-256 is cryptographic (unnecessary), xxHash64 is 15x faster for fingerprinting |
| Next.js API Routes | tRPC | Webhooks are external HTTP, not internal RPC - use plain routes |
| Per-alert dedup | Global dedup | Per-integration deduplication prevents cross-contamination |

**Installation:**
```bash
# No new dependencies - all libraries already in project
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/
│   └── api/
│       └── webhooks/
│           ├── grafana/
│           │   └── [integrationId]/
│           │       └── route.ts     # POST /api/webhooks/grafana/[integrationId]
│           └── generic/
│               └── [integrationId]/
│                   └── route.ts     # POST /api/webhooks/generic/[integrationId]
├── server/
│   ├── db/
│   │   └── schema/
│   │       ├── alerts.ts            # MODIFY: Alert table with new fields
│   │       └── integrations.ts      # NEW: Integration + API key tables
│   ├── queue/
│   │   ├── queues.ts                # MODIFY: Add alertIngestion queue
│   │   └── jobs/
│   │       └── process-alert.ts     # NEW: Alert processing worker
│   └── alerts/
│       ├── schemas.ts               # NEW: Zod schemas for payloads
│       ├── fingerprint.ts           # NEW: Incident key computation
│       └── normalize.ts             # NEW: Payload normalization
```

### Pattern 1: Queue-First Webhook Ingestion
**What:** Accept webhook, validate minimally, enqueue immediately, return 202
**When to use:** All webhook endpoints - ensures fast response and reliable processing
**Example:**
```typescript
// app/api/webhooks/grafana/[integrationId]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { alertIngestionQueue } from '@/server/queue/queues';
import { grafanaWebhookSchema } from '@/server/alerts/schemas';
import { verifyApiKey } from '@/server/alerts/auth';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ integrationId: string }> }
) {
  const { integrationId } = await params;

  // 1. Authenticate
  const apiKey = request.headers.get('X-API-Key');
  const integration = await verifyApiKey(integrationId, apiKey);
  if (!integration) {
    // Log failed auth attempt to audit
    await logFailedAuth(integrationId, request);
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // 2. Parse and minimally validate
  const body = await request.json();
  const parsed = grafanaWebhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  // 3. Enqueue immediately
  await alertIngestionQueue.add('grafana-alert', {
    integrationId,
    source: 'grafana',
    payload: parsed.data,
    receivedAt: new Date().toISOString(),
  });

  // 4. Return 202 Accepted
  return NextResponse.json({ status: 'accepted' }, { status: 202 });
}
```

### Pattern 2: Incident Key Computation with xxHash64
**What:** Generate deterministic incident key from alertname + sorted labels
**When to use:** All alert processing to enable deduplication
**Example:**
```typescript
// src/server/alerts/fingerprint.ts
import { xxhash64 } from 'hash-wasm';

interface AlertIdentity {
  alertname: string;
  labels: Record<string, string>;
}

export async function computeIncidentKey(identity: AlertIdentity): Promise<string> {
  // Sort labels for deterministic hashing
  const sortedLabels = Object.keys(identity.labels)
    .sort()
    .reduce((acc, key) => {
      acc[key] = identity.labels[key];
      return acc;
    }, {} as Record<string, string>);

  // Create canonical string representation
  const canonical = JSON.stringify({
    alertname: identity.alertname,
    labels: sortedLabels,
  });

  // xxHash64 is ~15x faster than SHA-256 for non-crypto use
  return xxhash64(canonical);
}
```

### Pattern 3: Time-Bounded Deduplication
**What:** Check for existing alert with same incident key within time window
**When to use:** Alert processing worker before creating new alerts
**Example:**
```typescript
// src/server/queue/jobs/process-alert.ts
const DEDUP_WINDOW_HOURS = 24; // Configurable per integration if needed

async function processAlert(job: Job<AlertJobData>) {
  const { integrationId, payload } = job.data;

  // Compute incident key
  const incidentKey = await computeIncidentKey({
    alertname: payload.alertname,
    labels: payload.labels,
  });

  // Check for existing alert within dedup window
  const cutoff = new Date();
  cutoff.setHours(cutoff.getHours() - DEDUP_WINDOW_HOURS);

  const existingAlert = await db.query.alerts.findFirst({
    where: and(
      eq(alerts.incidentKey, incidentKey),
      eq(alerts.integrationId, integrationId),
      gt(alerts.lastSeenAt, cutoff),
    ),
  });

  if (existingAlert) {
    // Duplicate - update lastSeenAt only
    await db.transaction(async (tx) => {
      await tx.update(alerts)
        .set({ lastSeenAt: new Date() })
        .where(eq(alerts.id, existingAlert.id));

      await createAlertAuditEntry(tx, existingAlert.id, 'alert_deduplicated', {
        count: existingAlert.occurrenceCount + 1,
      });
    });
    return { deduplicated: true, alertId: existingAlert.id };
  }

  // New alert - create with normalized data
  // ... (see Pattern 4)
}
```

### Pattern 4: Severity Normalization with Configurable Mapping
**What:** Map source severity to internal scale using per-integration rules
**When to use:** Alert normalization step
**Example:**
```typescript
// src/server/alerts/normalize.ts
export const INTERNAL_SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'] as const;
export type InternalSeverity = typeof INTERNAL_SEVERITIES[number];

// Default Grafana severity mapping
const DEFAULT_GRAFANA_MAPPING: Record<string, InternalSeverity> = {
  'critical': 'critical',
  'error': 'high',
  'warning': 'medium',
  'info': 'info',
};

export function normalizeSeverity(
  sourceSeverity: string | undefined,
  mapping: Record<string, InternalSeverity> = DEFAULT_GRAFANA_MAPPING,
  defaultSeverity: InternalSeverity = 'medium'
): InternalSeverity {
  if (!sourceSeverity) return defaultSeverity;

  const normalized = sourceSeverity.toLowerCase();
  return mapping[normalized] ?? defaultSeverity;
}
```

### Pattern 5: Alert Audit Log (Follows Phase 1 Pattern)
**What:** Record all alert state changes with who/what/when
**When to use:** All alert mutations - create, deduplicate, acknowledge, resolve
**Example:**
```typescript
// src/server/alerts/audit.ts
// Follows the createAuditEntry pattern from teams.ts

export async function createAlertAuditEntry(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  alertId: string,
  action: string,
  metadata?: Record<string, unknown>,
  actorId?: string, // Optional - system actions have no actor
) {
  await tx.insert(alertAuditLog).values({
    id: createId(),
    alertId,
    action,
    actorId,
    metadata: metadata ? JSON.stringify(metadata) : null,
  });
}

// Actions: alert_created, alert_deduplicated, alert_acknowledged,
// alert_resolved, alert_state_changed, alert_severity_changed
```

### Anti-Patterns to Avoid
- **Don't process webhooks synchronously:** Always enqueue and return 202 - never do database work in the request path
- **Don't use tRPC for webhooks:** Webhooks are external HTTP calls, not internal RPC - use plain Next.js API routes
- **Don't include timestamps in incident key:** Same alert firing at different times should deduplicate
- **Don't store raw password/secrets in integration table:** Hash API keys for storage, compare with constant-time function
- **Don't skip audit log on deduplication:** Dedup events are important for debugging "why didn't this alert fire?"

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Webhook retry/backoff | Custom retry loop | Grafana's built-in retry | Grafana handles retries - focus on being a reliable receiver |
| JSON parsing | Custom parser | `request.json()` + Zod | Native JSON parsing is optimized, Zod validates |
| API key generation | `Math.random()` | `crypto.randomBytes(32).toString('hex')` | Cryptographically secure random, standard 64-char hex key |
| Hash comparison | `===` | `crypto.timingSafeEqual()` | Prevents timing attacks on API key verification |
| Async processing | setTimeout/setInterval | BullMQ | Job persistence, retry, monitoring - already set up in Phase 1 |

**Key insight:** Webhook ingestion requires high reliability and security. Use Node.js crypto for key operations, established queue patterns for processing, and let the sender (Grafana) handle delivery retries.

## Common Pitfalls

### Pitfall 1: Slow Webhook Response Causing Timeouts
**What goes wrong:** Grafana marks webhook as failed, retries excessively, or gives up
**Why it happens:** Doing database work before returning response
**How to avoid:** Enqueue immediately, return 202 before any database operations
**Warning signs:** Grafana logs showing webhook timeouts, duplicate alerts from retries

### Pitfall 2: Non-Deterministic Incident Key
**What goes wrong:** Same alert gets different incident keys, deduplication fails
**Why it happens:** Object property order varies, timestamps included in hash
**How to avoid:** Sort object keys before JSON.stringify, exclude volatile fields (time, value)
**Warning signs:** Duplicate alert records with identical labels but different incident keys

### Pitfall 3: API Key Timing Attacks
**What goes wrong:** Attacker can guess valid API keys character by character
**Why it happens:** Using `===` for string comparison exits on first mismatch
**How to avoid:** Use `crypto.timingSafeEqual()` with fixed-length buffers
**Warning signs:** Security audit findings, unusual auth log patterns

### Pitfall 4: Missing Audit Trail for System Actions
**What goes wrong:** Cannot debug "why did this alert auto-resolve?" or track dedup counts
**Why it happens:** Only logging user-initiated actions, not system/worker actions
**How to avoid:** Audit all state changes, use `actorId: null` for system actions
**Warning signs:** Audit log gaps when investigating alert lifecycle issues

### Pitfall 5: Hardcoded Severity Mapping
**What goes wrong:** Different Grafana instances use different severity labels
**Why it happens:** Assuming all sources use same severity vocabulary
**How to avoid:** Store severity mapping per integration, allow customization
**Warning signs:** Alerts coming in as "medium" when they should be "critical"

### Pitfall 6: No Rate Limiting on Webhook Endpoints
**What goes wrong:** Runaway monitoring system floods database, exhausts resources
**Why it happens:** Trusting all authenticated webhook sources to behave
**How to avoid:** BullMQ rate limiting on alert queue, per-integration limits
**Warning signs:** Redis memory spikes, worker backlog, slow processing

### Pitfall 7: JSON Column Query Performance
**What goes wrong:** Queries filtering by label values become slow at scale
**Why it happens:** MySQL JSON columns aren't indexed by default
**How to avoid:** Use generated columns + indexes for frequently-queried label paths
**Warning signs:** Slow alert list queries, full table scans in EXPLAIN

## Code Examples

Verified patterns from official sources and project conventions:

### Grafana Alertmanager Webhook Payload Schema
```typescript
// src/server/alerts/schemas.ts
// Source: https://grafana.com/docs/grafana/latest/alerting/configure-notifications/manage-contact-points/integrations/webhook-notifier/
import { z } from 'zod';

const grafanaAlertSchema = z.object({
  status: z.enum(['firing', 'resolved']),
  labels: z.record(z.string()),
  annotations: z.record(z.string()).optional(),
  startsAt: z.string(),
  endsAt: z.string().optional(),
  generatorURL: z.string().optional(),
  fingerprint: z.string(),
  silenceURL: z.string().optional(),
  dashboardURL: z.string().optional(),
  panelURL: z.string().optional(),
  values: z.record(z.union([z.number(), z.string()])).optional(),
});

export const grafanaWebhookSchema = z.object({
  receiver: z.string(),
  status: z.enum(['firing', 'resolved']),
  orgId: z.number().optional(),
  alerts: z.array(grafanaAlertSchema),
  groupLabels: z.record(z.string()).optional(),
  commonLabels: z.record(z.string()).optional(),
  commonAnnotations: z.record(z.string()).optional(),
  externalURL: z.string().optional(),
  version: z.string().optional(),
  groupKey: z.string().optional(),
  truncatedAlerts: z.number().optional(),
  title: z.string().optional(),
  message: z.string().optional(),
});

export type GrafanaWebhookPayload = z.infer<typeof grafanaWebhookSchema>;
```

### Generic Webhook Payload Schema
```typescript
// src/server/alerts/schemas.ts
export const genericWebhookSchema = z.object({
  alertname: z.string(),
  status: z.enum(['firing', 'resolved']).optional().default('firing'),
  severity: z.string().optional(),
  labels: z.record(z.string()).optional().default({}),
  annotations: z.record(z.string()).optional(),
  timestamp: z.string().optional(),
  // Preserve any extra fields
}).passthrough();

export type GenericWebhookPayload = z.infer<typeof genericWebhookSchema>;
```

### API Key Verification with Timing-Safe Comparison
```typescript
// src/server/alerts/auth.ts
import { createHmac, timingSafeEqual } from 'crypto';

// Hash API key for storage (one-way)
export function hashApiKey(apiKey: string): string {
  return createHmac('sha256', process.env.API_KEY_SECRET!)
    .update(apiKey)
    .digest('hex');
}

// Verify API key with timing-safe comparison
export async function verifyApiKey(
  integrationId: string,
  providedKey: string | null
): Promise<Integration | null> {
  if (!providedKey) return null;

  const integration = await db.query.integrations.findFirst({
    where: eq(integrations.id, integrationId),
  });

  if (!integration || !integration.apiKeyHash) return null;

  const providedHash = hashApiKey(providedKey);
  const storedHash = integration.apiKeyHash;

  // Timing-safe comparison
  const providedBuffer = Buffer.from(providedHash, 'hex');
  const storedBuffer = Buffer.from(storedHash, 'hex');

  if (providedBuffer.length !== storedBuffer.length) return null;
  if (!timingSafeEqual(providedBuffer, storedBuffer)) return null;

  return integration;
}

// Generate new API key
export function generateApiKey(): string {
  return crypto.randomBytes(32).toString('hex');
}
```

### Alert Queue Definition
```typescript
// src/server/queue/queues.ts (add to existing file)
export const alertIngestionQueue = new Queue('alert-ingestion', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000, // 1s, 2s, 4s - faster retry for alert processing
    },
    removeOnComplete: {
      age: 3600, // Keep 1 hour
      count: 1000,
    },
    removeOnFail: false, // Keep for debugging
  },
});

alertIngestionQueue.on('error', (err) => {
  console.error('Alert ingestion queue error:', err);
});
```

### Integration Table Schema
```typescript
// src/server/db/schema/integrations.ts
import { createId } from '@paralleldrive/cuid2';
import {
  index,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
} from 'drizzle-orm/mysql-core';
import { organization } from './better-auth';

export const integrationType = mysqlEnum('integration_type', ['grafana', 'generic']);

export const integrations = mysqlTable('integration', {
  id: varchar('id', { length: 24 }).primaryKey().$defaultFn(() => createId()),
  organizationId: varchar('organization_id', { length: 36 })
    .notNull()
    .references(() => organization.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  type: integrationType.notNull(),
  apiKeyHash: varchar('api_key_hash', { length: 64 }).notNull(), // SHA-256 hex
  isEnabled: boolean('is_enabled').default(true).notNull(),
  severityMapping: json('severity_mapping').$type<Record<string, string>>(),
  dedupWindowHours: varchar('dedup_window_hours', { length: 10 }).default('24'),
  createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { fsp: 3 }).$onUpdate(() => new Date()),
}, (t) => [
  index('integration_org_idx').on(t.organizationId),
  index('integration_type_idx').on(t.type),
]);
```

### Updated Alert Table Schema
```typescript
// src/server/db/schema/alerts.ts (modifications to existing)
import { createId } from '@paralleldrive/cuid2';
import {
  index,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  int,
  varchar,
} from 'drizzle-orm/mysql-core';
import { organization } from './better-auth';
import { integrations } from './integrations';

export const alertSeverity = mysqlEnum('alert_severity', [
  'critical', 'high', 'medium', 'low', 'info'
]);

export const alertState = mysqlEnum('alert_state', [
  'firing', 'acknowledged', 'resolved'
]);

export const alerts = mysqlTable('alert', {
  id: varchar('id', { length: 24 }).primaryKey().$defaultFn(() => createId()),
  organizationId: varchar('organization_id', { length: 36 })
    .notNull()
    .references(() => organization.id, { onDelete: 'cascade' }),
  integrationId: varchar('integration_id', { length: 24 })
    .notNull()
    .references(() => integrations.id, { onDelete: 'cascade' }),
  incidentKey: varchar('incident_key', { length: 64 }).notNull(), // xxHash64 hex
  alertname: varchar('alertname', { length: 255 }).notNull(),
  severity: alertSeverity.notNull(),
  state: alertState.default('firing').notNull(),
  labels: json('labels').$type<Record<string, string>>().notNull(),
  annotations: json('annotations').$type<Record<string, string>>(),
  source: varchar('source', { length: 50 }).notNull(), // 'grafana' | 'generic'
  rawPayload: json('raw_payload').$type<Record<string, unknown>>(),
  occurrenceCount: int('occurrence_count').default(1).notNull(),
  firstSeenAt: timestamp('first_seen_at', { fsp: 3 }).defaultNow().notNull(),
  lastSeenAt: timestamp('last_seen_at', { fsp: 3 }).defaultNow().notNull(),
  acknowledgedAt: timestamp('acknowledged_at', { fsp: 3 }),
  acknowledgedBy: varchar('acknowledged_by', { length: 36 }),
  resolvedAt: timestamp('resolved_at', { fsp: 3 }),
  createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { fsp: 3 }).$onUpdate(() => new Date()),
}, (t) => [
  index('alert_org_idx').on(t.organizationId),
  index('alert_integration_idx').on(t.integrationId),
  index('alert_incident_key_idx').on(t.incidentKey),
  index('alert_state_idx').on(t.state),
  index('alert_severity_idx').on(t.severity),
  index('alert_last_seen_idx').on(t.lastSeenAt),
]);

export const alertAuditLog = mysqlTable('alert_audit_log', {
  id: varchar('id', { length: 24 }).primaryKey().$defaultFn(() => createId()),
  alertId: varchar('alert_id', { length: 24 })
    .notNull()
    .references(() => alerts.id, { onDelete: 'cascade' }),
  action: varchar('action', { length: 100 }).notNull(),
  actorId: varchar('actor_id', { length: 36 }), // Nullable for system actions
  metadata: text('metadata'), // JSON string
  createdAt: timestamp('created_at', { fsp: 3 }).defaultNow().notNull(),
}, (t) => [
  index('alert_audit_alert_idx').on(t.alertId),
  index('alert_audit_created_idx').on(t.createdAt),
]);
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Prometheus Alertmanager format only | Grafana Alertmanager (superset) | 2021+ | Grafana's format includes additional fields like dashboardURL, panelURL |
| Webhook signature verification | HMAC-SHA256 header signing | Stable | Standard security practice for webhook authenticity |
| MD5/SHA1 for fingerprinting | xxHash64/xxHash3 | 2019+ | Non-crypto hashing 15x faster, sufficient for deduplication |
| Synchronous webhook processing | Queue-first async | Stable | Industry standard for reliable webhook handling |
| Single global dedup | Per-integration dedup | Stable | Prevents cross-contamination between alert sources |

**Deprecated/outdated:**
- **Prometheus Alertmanager direct format:** While still valid, Grafana's wrapper format is more common in modern deployments
- **incident_key (v1):** PagerDuty v1 term - modern implementations use `dedup_key` or `fingerprint`
- **MD5 for fingerprinting:** While functional, xxHash64 is faster and equally suitable for non-crypto use

## Open Questions

Things that couldn't be fully resolved:

1. **Grafana HMAC Signature Verification**
   - What we know: Grafana supports signing webhooks with HMAC-SHA256 in X-Grafana-Alerting-Signature header
   - What's unclear: Whether to require this in addition to API key, or make it optional per-integration
   - Recommendation: Start with API key only, add optional HMAC verification as enhancement

2. **Deduplication Window Duration**
   - What we know: 24 hours is industry standard (PagerDuty-like behavior)
   - What's unclear: Whether some integrations need longer windows (e.g., weekly batch alerts)
   - Recommendation: Default 24 hours, store as configurable per-integration field

3. **Label Subset for Incident Key**
   - What we know: CONTEXT.md says "all labels" - matches PagerDuty approach
   - What's unclear: Whether high-cardinality labels (pod name, instance) cause too many unique alerts
   - Recommendation: Follow CONTEXT.md decision (all labels), document that users should configure Grafana to exclude volatile labels

4. **Rate Limiting Strategy**
   - What we know: BullMQ supports rate limiting at queue level
   - What's unclear: Appropriate limits per integration (10/second? 100/second?)
   - Recommendation: Start with queue concurrency limit (5 workers), add per-integration rate limits if needed

## Sources

### Primary (HIGH confidence)
- [Grafana Alertmanager Webhook Documentation](https://grafana.com/docs/grafana/latest/alerting/configure-notifications/manage-contact-points/integrations/webhook-notifier/) - Payload format, HMAC signing
- [PagerDuty Events API v2 Documentation](https://developer.pagerduty.com/docs/events-api-v2/overview/) - Deduplication key behavior, industry standard patterns
- [BullMQ Official Documentation](https://docs.bullmq.io) - Queue-first async processing pattern
- [hash-wasm GitHub](https://github.com/Daninet/hash-wasm) - xxHash64 implementation details

### Secondary (MEDIUM confidence)
- [Next.js API Routes Documentation](https://nextjs.org/docs/pages/building-your-application/routing/api-routes) - Webhook endpoint patterns
- [Webhook Authentication Strategies Guide](https://hookdeck.com/webhooks/guides/what-are-the-webhook-authentication-strategies) - API key vs signature patterns
- [MySQL JSON Indexing - PlanetScale](https://planetscale.com/blog/indexing-json-in-mysql) - JSON column query optimization
- [Zod Official Documentation](https://zod.dev/) - Schema validation patterns

### Tertiary (LOW confidence)
- [Incident.io Alert Deduplication](https://help.incident.io/articles/4201965005-what-is-alert-deduplication) - General deduplication concepts
- [Keep.dev Deduplication](https://docs.keephq.dev/overview/deduplication) - Partial vs full dedup modes

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in project, patterns established in Phase 1
- Architecture: HIGH - Queue-first pattern is industry standard, Grafana format well-documented
- Pitfalls: MEDIUM - Based on official docs and common patterns, not all tested in this specific stack
- Deduplication logic: HIGH - CONTEXT.md decisions are clear, implementation is straightforward

**Research date:** 2026-01-27
**Valid until:** ~60 days (Grafana alerting format is stable, webhook patterns are established)
