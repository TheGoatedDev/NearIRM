# Phase 5: Alert Lifecycle & Escalation - Research

**Researched:** 2026-01-29
**Domain:** Alert lifecycle state management, acknowledgment flows, auto-resolution, delivery tracking
**Confidence:** HIGH

## Summary

Phase 5 implements complete alert lifecycle management including acknowledgment (stops escalation), auto-resolution after timeouts, external resolution signals, and comprehensive delivery tracking. The phase builds on existing BullMQ infrastructure and extends the current alert state machine (firing → acknowledged → resolved) with acknowledgment tokens, escalation cancellation, and delivery confirmation tracking.

Key architectural patterns identified:
- **BullMQ job removal by jobId** for stopping escalation when alerts are acknowledged
- **Secure token generation** using Node.js crypto.randomBytes() for acknowledgment deep links
- **Exponential backoff with jitter** for notification delivery retries
- **Delivery status tracking** with channel-specific capabilities (sent/delivered/read)
- **State-based alert lifecycle** with audit logging for all transitions

The existing codebase already uses Node.js crypto module for API key generation and hash-wasm for fast non-cryptographic hashing, providing solid patterns to follow. BullMQ is configured with exponential backoff (2s base delay) and job deduplication via custom jobIds using pattern `{escalationId}_step_{stepNumber}`.

**Primary recommendation:** Use BullMQ's job removal by jobId for cancelling delayed escalation jobs, Node.js crypto.randomBytes() for generating 32-byte acknowledgment tokens stored with 24-hour expiry, and extend existing delivery tracking with channel-specific status fields (sent/delivered/read).

## Standard Stack

The established libraries/tools for this domain:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| BullMQ | 5.67.0 | Job queue with delayed jobs and job removal | Already in use, provides delayed job scheduling and removal by jobId for escalation cancellation |
| Node.js crypto | Built-in | Cryptographically secure token generation | Native module, no dependencies, provides randomBytes(), createHmac(), timingSafeEqual() |
| Drizzle ORM | 0.45.1 | Database schema and queries | Already in use, type-safe queries for state transitions and audit logs |
| MySQL | 3.16.1 | Relational database | Already in use, supports transactions for atomic state changes |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| hash-wasm | 4.12.0 | Fast non-cryptographic hashing | Already in use for incident keys, NOT for acknowledgment tokens (use crypto instead) |
| date-fns | 4.1.0 | Date manipulation for timeouts | Already in use, for calculating expiry timestamps and timeout delays |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| BullMQ job removal | Custom Redis keys for cancellation flags | BullMQ removal is cleaner and prevents job execution entirely vs checking flags |
| crypto.randomBytes() | secure-token npm package | Built-in crypto is sufficient, avoid extra dependency (secure-token just wraps crypto) |
| Database token storage | Redis for token storage | MySQL provides persistence and consistency with existing audit log patterns |

**Installation:**
```bash
# All dependencies already installed in package.json
# No new packages required for Phase 5
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── server/
│   ├── db/
│   │   └── schema/
│   │       ├── alerts.ts          # Add acknowledgedAt, acknowledgedBy to alerts table
│   │       ├── policies.ts        # Add re-ack behavior, auto-resolve timeout to policies
│   │       └── tokens.ts          # New: acknowledgment_tokens table
│   ├── queue/
│   │   ├── workers/
│   │   │   ├── escalation.ts     # Extend: check alert state before executing step
│   │   │   ├── notification.ts   # New: notification worker with delivery tracking
│   │   │   └── resolution.ts     # New: auto-resolution worker
│   │   └── queues.ts              # Add resolution queue for auto-resolve jobs
│   ├── alerts/
│   │   ├── acknowledge.ts         # New: acknowledgment logic with token validation
│   │   ├── resolve.ts             # New: resolution logic (auto, manual, external)
│   │   └── tokens.ts              # New: token generation and validation
│   └── api/
│       └── routers/
│           └── alert.ts           # Add acknowledge/resolve endpoints
└── lib/
    └── policies/
        └── escalation.ts          # Extend: stopEscalation() function
```

### Pattern 1: Acknowledgment Token Generation and Validation
**What:** Generate secure, time-limited tokens for acknowledgment deep links
**When to use:** When creating acknowledgment URLs for notifications
**Example:**
```typescript
// Source: Node.js crypto documentation + existing src/server/alerts/auth.ts pattern
import { randomBytes } from 'crypto';

interface AcknowledgmentToken {
  token: string;
  tokenHash: string;
  expiresAt: Date;
}

function generateAckToken(alertId: string): AcknowledgmentToken {
  // Generate 32 bytes = 64-character hex string
  const token = randomBytes(32).toString('hex');

  // Hash for storage (prevents token theft from database breach)
  const tokenHash = createHmac('sha256', env.BETTER_AUTH_SECRET)
    .update(token)
    .digest('hex');

  // 24-hour expiry per CONTEXT.md decision
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  return { token, tokenHash, expiresAt };
}

async function validateAckToken(
  alertId: string,
  providedToken: string
): Promise<boolean> {
  const record = await db.query.acknowledgmentTokens.findFirst({
    where: and(
      eq(acknowledgmentTokens.alertId, alertId),
      gt(acknowledgmentTokens.expiresAt, new Date())
    ),
  });

  if (!record) return false;

  // Timing-safe comparison (pattern from src/server/alerts/auth.ts)
  const providedHash = hashToken(providedToken);
  const providedBuffer = Buffer.from(providedHash, 'hex');
  const storedBuffer = Buffer.from(record.tokenHash, 'hex');

  return providedBuffer.length === storedBuffer.length &&
         timingSafeEqual(providedBuffer, storedBuffer);
}
```

### Pattern 2: BullMQ Job Removal for Escalation Cancellation
**What:** Stop escalation by removing delayed jobs from queue when alert is acknowledged
**When to use:** When alert is acknowledged or resolved before escalation completes
**Example:**
```typescript
// Source: BullMQ documentation - Job IDs and Removing Jobs
import { escalationQueue } from '@/server/queue/queues';

async function stopEscalation(escalationId: string): Promise<void> {
  // Get escalation record to find current step
  const escalation = await db.query.alertEscalations.findFirst({
    where: eq(alertEscalations.id, escalationId),
  });

  if (!escalation) return;

  // Remove all future step jobs
  // jobId pattern from 04-04 decision: {escalationId}_step_{stepNumber}
  const currentStep = escalation.currentStepNumber;
  const maxSteps = 10; // Reasonable upper bound

  for (let step = currentStep + 1; step <= maxSteps; step++) {
    const jobId = `${escalationId}_step_${step}`;
    const job = await escalationQueue.getJob(jobId);

    if (job) {
      await job.remove();
    } else {
      // No more jobs exist beyond this step
      break;
    }
  }

  // Update escalation status
  await db.update(alertEscalations)
    .set({ escalationStatus: 'acknowledged' })
    .where(eq(alertEscalations.id, escalationId));
}
```

### Pattern 3: Exponential Backoff with Jitter for Notification Retries
**What:** Retry failed notification delivery with exponential delays and randomization
**When to use:** When notification delivery fails (channel unavailable, rate limit, etc.)
**Example:**
```typescript
// Source: BullMQ documentation - Retrying failing jobs
// Already configured in src/server/queue/queues.ts

// Extend existing notificationQueue config with jitter
export const notificationQueue = new Queue("notifications", {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000, // 2s, 4s, 8s, 16s, 32s
      jitter: 0.5, // Add randomization: 50% jitter prevents thundering herd
    },
    removeOnComplete: {
      age: 3600,
      count: 100,
    },
    removeOnFail: false,
  },
});

// Notification worker tracks delivery status
interface NotificationJobData {
  userId: string;
  alertId: string;
  channel: string;
  destination: string;
  tier: string;
  attemptNumber?: number;
}

async function processNotification(job: Job<NotificationJobData>) {
  const { alertId, userId, channel, destination } = job.data;

  // Create delivery record on first attempt
  if (job.attemptsMade === 1) {
    await db.insert(notificationDeliveries).values({
      alertId,
      userId,
      channel,
      destination,
      status: 'sending',
      attemptNumber: 1,
    });
  }

  try {
    // Send notification via channel
    await sendViaChannel(channel, destination, alertPayload);

    // Update delivery status
    await db.update(notificationDeliveries)
      .set({
        status: 'sent',
        sentAt: new Date(),
        attemptNumber: job.attemptsMade,
      })
      .where(and(
        eq(notificationDeliveries.alertId, alertId),
        eq(notificationDeliveries.userId, userId)
      ));
  } catch (error) {
    // BullMQ will retry with exponential backoff
    await db.update(notificationDeliveries)
      .set({
        status: 'failed',
        error: error.message,
        attemptNumber: job.attemptsMade,
      })
      .where(and(
        eq(notificationDeliveries.alertId, alertId),
        eq(notificationDeliveries.userId, userId)
      ));

    throw error; // Trigger BullMQ retry
  }
}
```

### Pattern 4: Auto-Resolution with Scheduled Jobs
**What:** Automatically resolve alerts after timeout if no new firing events received
**When to use:** When alert has been acknowledged and auto-resolve timeout has passed
**Example:**
```typescript
// Source: BullMQ delayed jobs pattern
import { Queue } from 'bullmq';

export const resolutionQueue = new Queue('resolutions', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
  },
});

// Schedule auto-resolution when alert is acknowledged
async function scheduleAutoResolution(
  alertId: string,
  policyId: string
): Promise<void> {
  // Get policy's auto-resolve timeout (or org default)
  const policy = await db.query.notificationPolicies.findFirst({
    where: eq(notificationPolicies.id, policyId),
  });

  const timeoutMinutes = policy?.autoResolveTimeoutMinutes ?? 60; // 1 hour default
  const delayMs = timeoutMinutes * 60 * 1000;

  await resolutionQueue.add(
    'auto-resolve',
    { alertId },
    {
      delay: delayMs,
      jobId: `auto_resolve_${alertId}`, // Deduplication
    }
  );
}

// Resolution worker
async function processAutoResolution(alertId: string): Promise<void> {
  // Check alert hasn't already been resolved
  const alert = await db.query.alerts.findFirst({
    where: eq(alerts.id, alertId),
  });

  if (!alert || alert.state === 'resolved') {
    return; // Already resolved, skip
  }

  // Resolve alert
  await db.transaction(async (tx) => {
    // Update alert state
    await tx.update(alerts)
      .set({
        state: 'resolved',
        resolvedAt: new Date(),
      })
      .where(eq(alerts.id, alertId));

    // Audit log entry (null actorId = system action)
    await tx.insert(alertAuditLog).values({
      alertId,
      action: 'auto_resolved',
      actorId: null, // System action per 02-01 decision
      metadata: JSON.stringify({
        reason: 'Auto-resolved after timeout',
        timeoutMinutes: policy.autoResolveTimeoutMinutes,
      }),
    });
  });
}
```

### Pattern 5: Delivery Status Tracking by Channel
**What:** Track sent/delivered/read status based on channel capabilities
**When to use:** When recording notification delivery confirmations from providers
**Example:**
```typescript
// Source: Research on notification delivery tracking patterns
// Channel capabilities per research:
// - Email: sent, delivered (SMTP confirmation)
// - Push: sent, delivered (device receipt), read (not supported)
// - Slack: sent only
// - WhatsApp: sent, delivered, read (via webhooks)

interface DeliveryUpdate {
  alertId: string;
  userId: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  providerMessageId?: string;
  timestamp: Date;
}

// Webhook receiver for delivery confirmations
async function handleDeliveryWebhook(
  channel: string,
  payload: unknown
): Promise<void> {
  // Parse channel-specific payload
  const update = parseDeliveryStatus(channel, payload);

  // Find delivery record by provider message ID
  const delivery = await db.query.notificationDeliveries.findFirst({
    where: eq(notificationDeliveries.providerMessageId, update.providerMessageId),
  });

  if (!delivery) {
    console.warn('Delivery record not found for message', update.providerMessageId);
    return;
  }

  // Update delivery status (only if moving forward in lifecycle)
  const statusOrder = ['sent', 'delivered', 'read'];
  const currentIndex = statusOrder.indexOf(delivery.status);
  const newIndex = statusOrder.indexOf(update.status);

  if (newIndex > currentIndex) {
    await db.update(notificationDeliveries)
      .set({
        status: update.status,
        ...(update.status === 'delivered' && { deliveredAt: update.timestamp }),
        ...(update.status === 'read' && { readAt: update.timestamp }),
      })
      .where(eq(notificationDeliveries.id, delivery.id));

    // Audit log entry for tracking
    await db.insert(alertAuditLog).values({
      alertId: delivery.alertId,
      action: `notification_${update.status}`,
      actorId: delivery.userId,
      metadata: JSON.stringify({
        channel,
        providerMessageId: update.providerMessageId,
      }),
    });
  }
}
```

### Anti-Patterns to Avoid
- **Don't use Math.random() for tokens:** Use crypto.randomBytes() for cryptographically secure randomness
- **Don't store plaintext tokens:** Always hash tokens before storage (prevents theft from database breach)
- **Don't poll for job status:** Use BullMQ's event system (on('completed'), on('failed')) instead of polling
- **Don't skip timing-safe comparison:** Always use timingSafeEqual() when comparing tokens/hashes to prevent timing attacks
- **Don't ignore channel capabilities:** Track only statuses the channel supports (e.g., Slack doesn't provide 'delivered' confirmation)
- **Don't modify alert state without transaction:** Use database transactions for state changes + audit log to maintain consistency

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Job queue with delayed execution | Custom Redis pub/sub with setTimeout | BullMQ (already in use) | BullMQ handles persistence, retries, job removal, concurrency, and failure recovery |
| Token expiration cleanup | Manual cron job to delete expired tokens | Database TTL indexes or scheduled cleanup query | MySQL doesn't have TTL, but periodic cleanup with `DELETE WHERE expiresAt < NOW()` is simpler than custom cron |
| Cryptographic hashing | Custom hash implementation | Node.js crypto module (already in use) | Crypto provides battle-tested implementations, timing-safe comparisons, and FIPS compliance |
| Rate limiting retry logic | Custom backoff calculation | BullMQ exponential backoff with jitter | Already configured in queues.ts, handles edge cases and provides observability |
| State machine validation | Manual if/else chains for state transitions | Database constraints + transaction boundaries | MySQL ENUM constraints prevent invalid states, transactions ensure consistency |

**Key insight:** The existing codebase already uses BullMQ, Node.js crypto, and Drizzle transactions correctly. Phase 5 extends these patterns rather than introducing new infrastructure. Don't reinvent what's working—focus on business logic (acknowledgment flow, resolution triggers, delivery tracking).

## Common Pitfalls

### Pitfall 1: Race Condition Between Acknowledgment and Escalation
**What goes wrong:** User acknowledges alert at same moment escalation worker executes next step, resulting in notification being sent after acknowledgment
**Why it happens:** Distributed systems have inherent timing windows between job removal and job execution
**How to avoid:** Always check alert/escalation state at start of job processor before performing actions
**Warning signs:** Users report receiving notifications after acknowledging alerts
```typescript
// CORRECT: Check state before acting
export async function executeEscalationStep(data: EscalationJobData): Promise<void> {
  // FIRST: Check if escalation is still active
  const escalation = await db.query.alertEscalations.findFirst({
    where: eq(alertEscalations.id, data.escalationId),
  });

  if (!escalation || escalation.escalationStatus !== 'active') {
    // Alert was acknowledged/resolved - exit silently
    return;
  }

  // THEN: Proceed with notification
  // ... rest of logic
}
```

### Pitfall 2: Token Reuse Vulnerability
**What goes wrong:** Same acknowledgment token can be used multiple times, allowing replay attacks
**Why it happens:** Token validation doesn't mark token as consumed after use
**How to avoid:** Either delete token after successful use OR add `usedAt` timestamp and check it's null
**Warning signs:** Audit logs show same token used multiple times, potential for malicious acknowledgments
```typescript
// CORRECT: Mark token as consumed
async function consumeAckToken(alertId: string, token: string): Promise<boolean> {
  const record = await db.query.acknowledgmentTokens.findFirst({
    where: and(
      eq(acknowledgmentTokens.alertId, alertId),
      isNull(acknowledgmentTokens.usedAt), // Only unused tokens
      gt(acknowledgmentTokens.expiresAt, new Date())
    ),
  });

  if (!record || !validateTokenHash(token, record.tokenHash)) {
    return false;
  }

  // Mark as used (prevents reuse)
  await db.update(acknowledgmentTokens)
    .set({ usedAt: new Date() })
    .where(eq(acknowledgmentTokens.id, record.id));

  return true;
}
```

### Pitfall 3: Missing Transaction Boundaries for State Changes
**What goes wrong:** Alert state updated but audit log insert fails, resulting in state change without audit trail
**Why it happens:** Database operations not wrapped in transaction
**How to avoid:** Always use Drizzle transactions when updating alert state + creating audit log entry
**Warning signs:** Alert state doesn't match audit log, missing audit entries for state transitions
```typescript
// CORRECT: Use transaction for atomic updates
await db.transaction(async (tx) => {
  // Update alert state
  await tx.update(alerts)
    .set({
      state: 'acknowledged',
      acknowledgedAt: new Date(),
      acknowledgedBy: userId,
    })
    .where(eq(alerts.id, alertId));

  // Create audit log entry (02-01 decision: nullable actorId for system actions)
  await tx.insert(alertAuditLog).values({
    alertId,
    action: 'acknowledged',
    actorId: userId, // User action has actorId
    metadata: JSON.stringify({ method: 'deep_link' }),
  });

  // Update escalation status
  await tx.update(alertEscalations)
    .set({ escalationStatus: 'acknowledged' })
    .where(eq(alertEscalations.alertId, alertId));
});
// If any operation fails, entire transaction rolls back
```

### Pitfall 4: Exponential Backoff Without Jitter (Thundering Herd)
**What goes wrong:** Multiple notification failures happen simultaneously, all retry at exact same time, overloading provider
**Why it happens:** Default exponential backoff (2s, 4s, 8s) is deterministic—all clients retry in lockstep
**How to avoid:** Add jitter to BullMQ backoff configuration (0.5 means 50% randomization)
**Warning signs:** Provider rate limiting errors spike at regular intervals, notification delivery degrades during outages
```typescript
// WRONG: No jitter
backoff: {
  type: 'exponential',
  delay: 2000, // All retries happen at exactly 2s, 4s, 8s, 16s, 32s
}

// CORRECT: Add jitter
backoff: {
  type: 'exponential',
  delay: 2000,
  jitter: 0.5, // Randomizes delay between 1s-2s, 2s-4s, 4s-8s, etc.
}
```

### Pitfall 5: Not Handling External Resolution Race Condition
**What goes wrong:** External 'resolved' webhook arrives while auto-resolution job is in flight, resulting in duplicate resolution audit logs
**Why it happens:** Auto-resolution job scheduled before external webhook received
**How to avoid:** Always check current alert state before resolving, use WHERE state != 'resolved' in UPDATE query
**Warning signs:** Duplicate 'resolved' audit log entries, confusion about resolution source
```typescript
// CORRECT: Idempotent resolution with state check
async function resolveAlert(
  alertId: string,
  source: 'auto' | 'manual' | 'external',
  actorId?: string,
  comment?: string
): Promise<boolean> {
  return await db.transaction(async (tx) => {
    // Update only if NOT already resolved (idempotent)
    const result = await tx.update(alerts)
      .set({
        state: 'resolved',
        resolvedAt: new Date(),
      })
      .where(and(
        eq(alerts.id, alertId),
        ne(alerts.state, 'resolved') // Only update if not already resolved
      ));

    // If no rows updated, already resolved
    if (result.rowsAffected === 0) {
      return false;
    }

    // Create audit log entry
    await tx.insert(alertAuditLog).values({
      alertId,
      action: `resolved_${source}`,
      actorId: actorId ?? null,
      metadata: JSON.stringify({ comment }),
    });

    // Cancel auto-resolution job if exists
    const job = await resolutionQueue.getJob(`auto_resolve_${alertId}`);
    if (job) {
      await job.remove();
    }

    return true;
  });
}
```

## Code Examples

Verified patterns from official sources:

### BullMQ Job Removal by JobId
```typescript
// Source: BullMQ Documentation - Job IDs
// Pattern already used in codebase: {escalationId}_step_{stepNumber}
import { escalationQueue } from '@/server/queue/queues';

// Get job by custom ID
const jobId = `${escalationId}_step_${stepNumber}`;
const job = await escalationQueue.getJob(jobId);

if (job) {
  // Remove delayed job (prevents execution)
  await job.remove();
}

// Note: Cannot remove active (locked) jobs
// Always check job state before removal
```

### Secure Token Generation with Node.js Crypto
```typescript
// Source: Node.js v25.5.0 Documentation - crypto.randomBytes()
import { randomBytes, createHmac, timingSafeEqual } from 'crypto';

// Generate 32-byte token (64-character hex string)
const token = randomBytes(32).toString('hex');

// Hash for storage (prevents database breach exposure)
function hashToken(token: string): string {
  return createHmac('sha256', env.BETTER_AUTH_SECRET)
    .update(token)
    .digest('hex');
}

// Timing-safe comparison (prevents timing attacks)
function verifyToken(provided: string, stored: string): boolean {
  const providedBuffer = Buffer.from(hashToken(provided), 'hex');
  const storedBuffer = Buffer.from(stored, 'hex');

  return providedBuffer.length === storedBuffer.length &&
         timingSafeEqual(providedBuffer, storedBuffer);
}
```

### BullMQ Exponential Backoff with Jitter
```typescript
// Source: BullMQ Documentation - Retrying failing jobs
await queue.add(
  'send-notification',
  { userId, alertId, channel },
  {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000, // Base delay: 2s
      jitter: 0.5, // 50% randomization: delays between 1s-2s, 2s-4s, 4s-8s, etc.
    },
  }
);

// Retry timeline with jitter:
// Attempt 1: immediate
// Attempt 2: 1-2s later (2^0 * 2000 * [0.5-1.0])
// Attempt 3: 2-4s later (2^1 * 2000 * [0.5-1.0])
// Attempt 4: 4-8s later (2^2 * 2000 * [0.5-1.0])
// Attempt 5: 8-16s later (2^3 * 2000 * [0.5-1.0])
```

### Drizzle Transaction for Atomic State Changes
```typescript
// Source: Drizzle ORM Documentation + existing codebase patterns
import { db } from '@/server/db';

await db.transaction(async (tx) => {
  // All operations succeed or all fail together
  await tx.update(alerts)
    .set({ state: 'acknowledged' })
    .where(eq(alerts.id, alertId));

  await tx.insert(alertAuditLog).values({
    alertId,
    action: 'acknowledged',
    actorId: userId,
  });

  await tx.update(alertEscalations)
    .set({ escalationStatus: 'acknowledged' })
    .where(eq(alertEscalations.alertId, alertId));
});
// Automatically commits on success, rolls back on error
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Polling for job completion | Event-driven with BullMQ workers | BullMQ v3+ (2021) | Better scalability, lower latency, no wasted CPU |
| Math.random() for tokens | crypto.randomBytes() | Always required for security | Prevents predictable token attacks |
| Manual retry logic | BullMQ exponential backoff | BullMQ v1+ (2020) | Simpler code, configurable retries, automatic failure tracking |
| Single 'delivered' status | Granular sent/delivered/read tracking | 2024-2026 (modern notification platforms) | Better delivery observability, channel-specific capabilities |
| JWT tokens for acknowledgment | Opaque tokens with database validation | Security best practice shift (2023+) | Simpler (no JWT library), revocable, shorter expiry acceptable |

**Deprecated/outdated:**
- **uuid for tokens:** crypto.randomBytes() is simpler and equally secure for single-use tokens
- **secure-token npm package:** Adds dependency for functionality already in Node.js crypto module
- **QueueScheduler class:** Deprecated in BullMQ v3, functionality now built into Queue class
- **Separate Redis keys for cancellation flags:** Job removal by jobId is cleaner and prevents race conditions

## Open Questions

Things that couldn't be fully resolved:

1. **Re-fire Policy Matching Strategy**
   - What we know: When alert fires again after acknowledgment, system must decide whether to re-match policies or stick with original
   - What's unclear: Performance impact of re-matching vs simplicity of sticking with original policy
   - Recommendation: Stick with original policy for v1 (simpler, more predictable). Re-matching can be policy-level flag in v2 if needed. Add `policyId` to alert record on first match and reuse it.

2. **Default Timeout Values**
   - What we know: Auto-resolve timeout, re-escalation timeout, acknowledgment token expiry need defaults
   - What's unclear: Industry standard values vs user expectations
   - Recommendation: Conservative defaults based on research:
     - Acknowledgment token expiry: 24 hours (per CONTEXT.md decision)
     - Auto-resolve timeout: 60 minutes (organization default, policy can override)
     - Re-escalation timeout: 30 minutes after acknowledgment (organization default, policy can override)
     - Max re-escalation cycles: 3 (organization default, policy can override)

3. **Delivery Tracking Webhook Security**
   - What we know: Providers send delivery confirmations via webhooks, need to verify authenticity
   - What's unclear: Whether to implement webhook signature verification in Phase 5 or defer to later
   - Recommendation: Implement basic HMAC signature verification for WhatsApp (WAHA provides signatures), defer advanced verification (Slack, custom webhooks) to Phase 6. Email SMTP confirmations are received directly so no webhook verification needed.

4. **Expired Token Cleanup Frequency**
   - What we know: Tokens expire after 24 hours and should be cleaned up
   - What's unclear: Optimal cleanup frequency (hourly? daily? on-demand?)
   - Recommendation: Daily cleanup via scheduled BullMQ job at 3 AM UTC (low traffic time). Query: `DELETE FROM acknowledgment_tokens WHERE expiresAt < NOW() - INTERVAL 7 DAY` (keep 7 days for audit purposes).

## Sources

### Primary (HIGH confidence)
- [BullMQ Documentation - Removing Jobs](https://docs.bullmq.io/guide/queues/removing-jobs) - Job removal patterns and constraints
- [BullMQ Documentation - Job IDs](https://docs.bullmq.io/guide/jobs/job-ids) - Custom jobId patterns for deduplication
- [BullMQ Documentation - Retrying failing jobs](https://docs.bullmq.io/guide/retrying-failing-jobs) - Exponential backoff configuration with jitter
- [Node.js v25.5.0 Documentation - crypto](https://nodejs.org/api/crypto.html) - Secure token generation with randomBytes()
- Existing codebase patterns:
  - `src/server/alerts/auth.ts` - Token hashing and timing-safe comparison
  - `src/server/queue/queues.ts` - BullMQ queue configuration with exponential backoff
  - `src/lib/policies/escalation.ts` - Escalation execution with jobId pattern
  - `src/server/db/schema/alerts.ts` - Alert state machine and audit log schema

### Secondary (MEDIUM confidence)
- [Knock Documentation - Message Statuses](https://docs.knock.app/send-notifications/message-statuses) - Delivery vs engagement status patterns
- [Customer.io Documentation - Push metrics and message statuses](https://docs.customer.io/journeys/push-notifications-tracking/) - Channel-specific delivery tracking capabilities
- [Webhook System Design Guide](https://www.systemdesignhandbook.com/guides/design-a-webhook-system/) - Webhook delivery tracking architecture patterns
- [Token Expiry Best Practices - Zuplo](https://zuplo.com/blog/2025/03/01/token-expiry-best-practices) - Token lifetime recommendations
- [NIST Token Security Guidance 2026](https://www.biometricupdate.com/202601/nist-warns-token-security-remains-a-critical-weakness-in-cloud-federal-systems) - Shorter token lifetimes and monitoring recommendations

### Tertiary (LOW confidence)
- Medium articles on exponential backoff patterns (not official documentation, but patterns verified against BullMQ docs)
- Community discussions on WhatsApp webhook acknowledgment filtering (pattern to avoid, not implement)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries already in use, versions confirmed in package.json
- Architecture: HIGH - Patterns verified against official BullMQ/Node.js docs and existing codebase
- Pitfalls: HIGH - Based on official documentation warnings and real-world BullMQ/crypto security patterns
- Delivery tracking: MEDIUM - Channel capabilities confirmed in provider docs, but implementation details require testing
- Default timeouts: LOW - No authoritative source for "correct" timeout values, recommendations based on research trends

**Research date:** 2026-01-29
**Valid until:** 2026-02-28 (30 days - stable technologies, but monitoring recommendations may evolve)
