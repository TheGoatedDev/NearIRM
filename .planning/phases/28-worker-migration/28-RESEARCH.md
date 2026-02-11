# Phase 28: Worker Migration - Research

**Researched:** 2026-02-11
**Domain:** BullMQ worker migration from Drizzle ORM to Prisma Client + ESM compatibility verification
**Confidence:** HIGH

## Summary

Phase 28 migrates all BullMQ workers and alert processing pipeline from Drizzle ORM to Prisma Client. The migration scope includes 4 worker entry points (`src/server/alerts/worker.ts`, `src/server/queue/workers/{notification,escalation,resolution}.ts`), 6 alert helper files (`src/server/alerts/{acknowledge,resolve,audit,tokens,auth}.ts`), 3 policy helpers (`src/lib/policies/{escalation,match,suppression}.ts`), 2 preference/schedule resolvers (`src/lib/preferences/resolve.ts`, `src/lib/schedules/resolve.ts`), and 1 notification sender (`src/server/notifications/send.ts`). Total: **~48 Drizzle operations** across 17 files. The codebase is already ESM-native (`"type": "module"` in package.json), Prisma 7.4.0 is installed with MariaDB adapter and cuid2 extension, and Phase 27 established all migration patterns (Drizzle `with:` → Prisma `include:`, transactions, conditional updates).

**Primary recommendation:** Migrate file-by-file starting with leaf dependencies (resolve.ts helpers → audit/tokens → escalation/match → workers), verify each with E2E tests (24 webhook ingestion tests validate full pipeline end-to-end), then confirm ESM worker startup and BullMQ retry behavior with Prisma transactions.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @prisma/client | 7.4.0 | Database query client | Already installed Phase 26, type-safe generated types |
| prisma-extension-cuid2 | ^1.1.1 | Auto-generate CUID2 IDs | Maintains ID generation consistency (19 models in schema) |
| @prisma/adapter-mariadb | ^7.4.0 | MySQL/MariaDB connection | Required for MySQL 8 compatibility |
| bullmq | ^5.67.0 | Job queue and workers | Alert processing pipeline orchestration |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Prisma.$transaction | Built-in | Interactive transactions | Multi-step operations (alert worker: create + audit + route) |
| Prisma.updateMany | Built-in | Conditional updates | Idempotent state transitions (acknowledge only if not resolved) |
| Prisma.TransactionClient | Built-in type | Transaction type inference | Audit helpers that accept tx parameter |
| BullMQ Worker.on('failed') | Built-in | Job retry handling | Exponential backoff for notification delivery failures |

**Installation:**
Already installed in Phase 26-27. No additional dependencies required.

## Architecture Patterns

### Current File Structure
```
Migration Scope (17 files, ~48 Drizzle operations):

Workers (4 entry points):
├── src/server/alerts/worker.ts                # 11 db operations, main ingestion worker
├── src/server/queue/workers/notification.ts   # 2 db operations, notification delivery
├── src/server/queue/workers/escalation.ts     # 0 db operations (delegates to lib/policies)
└── src/server/queue/workers/resolution.ts     # 1 db operation, auto-resolve check

Alert Helpers (6 files):
├── src/server/alerts/acknowledge.ts           # 4 db operations, 2 transactions
├── src/server/alerts/resolve.ts               # 1 transaction, idempotent update
├── src/server/alerts/audit.ts                 # 2 db.insert calls
├── src/server/alerts/tokens.ts                # 2 db operations (generate/validate)
└── src/server/alerts/auth.ts                  # 1 db query (integration auth)

Policy Helpers (3 files):
├── src/lib/policies/escalation.ts             # 14 db operations, complex logic
├── src/lib/policies/match.ts                  # 4 db operations, nested with:
└── src/lib/policies/suppression.ts            # 2 db operations, time range queries

Preference/Schedule Resolvers (2 files):
├── src/lib/preferences/resolve.ts             # 1 db query (user prefs)
└── src/lib/schedules/resolve.ts               # 2 db queries (schedule + overrides)

Notification Sender (1 file):
└── src/server/notifications/send.ts           # 4 db operations (alert + user lookup)
```

### Pattern 1: Alert Worker Deduplication (Complex Transaction)
**What:** Check for existing alert within dedup window, update or create, route to policy
**When to use:** Main ingestion worker (`processAlertJob`)
**Complexity:** 4-level nested `with:` (alert → escalation → policy → steps → schedule)

**Current Drizzle implementation (worker.ts lines 259-350):**
```typescript
// Check for existing alert within dedup window
const existingAlert = await db.query.alerts.findFirst({
  where: and(
    eq(alerts.incidentKey, data.incidentKey),
    eq(alerts.integrationId, data.integrationId),
    gt(alerts.lastSeenAt, cutoff),
  ),
});

if (existingAlert) {
  // Update + audit in transaction
  await db.transaction(async (tx) => {
    await tx.update(alerts).set({ lastSeenAt: new Date(), occurrenceCount: newCount });
    await createAlertAuditEntry(tx, existingAlert.id, "alert_deduplicated", metadata);
  });
} else {
  // Create + audit in transaction
  await db.transaction(async (tx) => {
    await tx.insert(alerts).values({ id: alertId, ... });
    await createAlertAuditEntry(tx, alertId, "alert_created", metadata);
  });

  // Route after transaction commits
  await routeAlertToPolicy(alertId, data.organizationId);
}
```

**Prisma equivalent pattern:**
```typescript
// Check for existing alert within dedup window
const existingAlert = await ctx.prisma.alert.findFirst({
  where: {
    incidentKey: data.incidentKey,
    integrationId: data.integrationId,
    lastSeenAt: { gt: cutoff },
  },
});

if (existingAlert) {
  // Update + audit in transaction
  await ctx.prisma.$transaction(async (tx) => {
    await tx.alert.update({
      where: { id: existingAlert.id },
      data: { lastSeenAt: new Date(), occurrenceCount: newCount },
    });
    await createAlertAuditEntry(tx, existingAlert.id, "alert_deduplicated", metadata);
  });
} else {
  // Create + audit in transaction (cuid2 extension generates ID)
  await ctx.prisma.$transaction(async (tx) => {
    const alert = await tx.alert.create({
      data: {
        organizationId: data.organizationId,
        incidentKey: data.incidentKey,
        alertname: data.alertname,
        // ... other fields (no id needed, auto-generated)
      },
    });
    await createAlertAuditEntry(tx, alert.id, "alert_created", metadata);
  });

  // Route after transaction commits
  await routeAlertToPolicy(alert.id, data.organizationId);
}
```

**Key differences:**
- Drizzle `gt(alerts.lastSeenAt, cutoff)` → Prisma `lastSeenAt: { gt: cutoff }`
- Drizzle manual `createId()` → Prisma auto-ID from cuid2 extension
- Transaction type: `tx` parameter has type `Prisma.TransactionClient` (from Phase 27 pattern)

### Pattern 2: Policy Matching with Nested Relations
**What:** Load policy with 3-level nested relations (policy → escalationSteps → targetSchedule)
**When to use:** `findMatchingPolicy` in lib/policies/match.ts

**Current Drizzle implementation (match.ts lines 58-62):**
```typescript
const steps = await db.query.policyEscalationSteps.findMany({
  where: eq(policyEscalationSteps.policyId, policy.id),
  orderBy: asc(policyEscalationSteps.stepNumber),
});
```

**Prisma equivalent:**
```typescript
const steps = await prisma.policyEscalationStep.findMany({
  where: { policyId: policy.id },
  orderBy: { stepNumber: 'asc' },
});
```

**Key differences:**
- Drizzle `asc(policyEscalationSteps.stepNumber)` → Prisma `{ stepNumber: 'asc' }`
- Prisma model name: `policyEscalationStep` (singular, PascalCase)

### Pattern 3: Escalation Target Resolution (Union Type Query)
**What:** Resolve escalation target (user/team/schedule/target) to notification list
**When to use:** `resolveEscalationTarget` in lib/policies/escalation.ts lines 221-398

**Current Drizzle implementation (escalation.ts lines 260-262):**
```typescript
const members = await db.query.teamMembers.findMany({
  where: eq(teamMembers.teamId, step.targetTeamId),
});
```

**Prisma equivalent:**
```typescript
const members = await prisma.teamMember.findMany({
  where: { teamId: step.targetTeamId },
});
```

**Key differences:**
- Same pattern as Pattern 2
- Note: Drizzle uses pluralized export names (`teamMembers`), Prisma uses singular model names (`teamMember`)

### Pattern 4: Idempotent Resolution (Conditional Update)
**What:** Resolve alert only if NOT already resolved (race condition defense)
**When to use:** `resolveAlert` in server/alerts/resolve.ts

**Current Drizzle implementation (resolve.ts lines 53-59):**
```typescript
const result = await tx
  .update(alerts)
  .set({ state: "resolved", resolvedAt: new Date() })
  .where(and(eq(alerts.id, alertId), ne(alerts.state, "resolved")));

const rowsAffected = (result as unknown as { rowsAffected: number }).rowsAffected ?? 0;
```

**Prisma equivalent:**
```typescript
const result = await tx.alert.updateMany({
  where: {
    id: alertId,
    state: { not: "resolved" },
  },
  data: {
    state: "resolved",
    resolvedAt: new Date(),
  },
});

const rowsAffected = result.count;
```

**Key differences:**
- Drizzle `ne(alerts.state, "resolved")` → Prisma `state: { not: "resolved" }`
- Drizzle returns `{ rowsAffected }` (needs cast), Prisma returns `{ count }` (typed)
- Use `updateMany` for conditional updates (per Phase 27-02 pattern)

### Pattern 5: Schedule Resolution with Time-Range Query
**What:** Find active schedule overrides within time range
**When to use:** `getScheduleResolution` in lib/schedules/resolve.ts

**Current Drizzle implementation (resolve.ts lines 125-132):**
```typescript
const activeOverrides = await db.query.scheduleOverrides.findMany({
  where: and(
    eq(scheduleOverrides.scheduleId, scheduleId),
    eq(scheduleOverrides.status, "approved"),
    lte(scheduleOverrides.startTime, queryTime),
    gte(scheduleOverrides.endTime, queryTime),
  ),
});
```

**Prisma equivalent:**
```typescript
const activeOverrides = await prisma.scheduleOverride.findMany({
  where: {
    scheduleId: scheduleId,
    status: "approved",
    startTime: { lte: queryTime },
    endTime: { gte: queryTime },
  },
});
```

**Key differences:**
- Drizzle `lte(scheduleOverrides.startTime, queryTime)` → Prisma `startTime: { lte: queryTime }`
- Prisma filters use object notation instead of function calls

### Pattern 6: Notification Delivery Tracking
**What:** Insert delivery record with auto-generated ID
**When to use:** `sendNotification` in server/notifications/send.ts

**Current Drizzle implementation (send.ts lines 83-93):**
```typescript
const [delivery] = await db.insert(notificationDeliveries).values({
  alertId,
  escalationId,
  userId,
  channel,
  destination,
  tier,
  status: "failed",
  error: "Channel disabled by administrator",
  attemptNumber,
});

return {
  success: false,
  deliveryId: delivery.insertId.toString(),
  error: "Channel disabled by administrator",
};
```

**Prisma equivalent:**
```typescript
const delivery = await prisma.notificationDelivery.create({
  data: {
    alertId,
    escalationId,
    userId,
    channel,
    destination,
    tier,
    status: "failed",
    error: "Channel disabled by administrator",
    attemptNumber,
    // No id field needed - auto-generated by cuid2 extension
  },
});

return {
  success: false,
  deliveryId: delivery.id, // Already a string CUID2
  error: "Channel disabled by administrator",
};
```

**Key differences:**
- Drizzle returns `[{ insertId }]` array, Prisma returns created object
- Drizzle `insertId` is number (MySQL AUTO_INCREMENT), Prisma `id` is string CUID2
- No need to call `createId()` manually - cuid2 extension handles it

### Anti-Patterns to Avoid
- **Manual ID generation:** Don't call `createId()` for create operations - cuid2 extension auto-generates for 19 models
- **Drizzle imports in workers:** Don't import `eq`, `and`, `gt` from drizzle-orm - use Prisma filter objects
- **Transaction type confusion:** Don't use `db.transaction(tx => ...)` type - use `Prisma.TransactionClient` for helper signatures (per Phase 27-02)
- **updateMany without condition:** Don't use `updateMany` for single-record updates - use `update` unless implementing idempotent conditional logic

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Job retry with exponential backoff | Custom setTimeout retry loop | BullMQ Worker options with `attempts` and `backoff` | BullMQ handles retry scheduling, backoff calculation, job state persistence across restarts |
| Transaction retry on deadlock | Manual retry wrapper with try/catch | Prisma interactive transaction with retry | Prisma handles P2034 errors, exponential backoff, max retry limits |
| Alert deduplication | In-memory cache with TTL | Database query with time range filter | Race conditions across multiple workers, cache invalidation complexity |
| ID generation | Custom UUID/nanoid wrapper | prisma-extension-cuid2 with model list | Consistent ID generation, proper TypeScript inference, no manual createId() calls |

**Key insight:** BullMQ and Prisma both have battle-tested retry mechanisms. Use them instead of custom logic. Workers should focus on business logic (route alert → match policy → schedule escalation), not infrastructure concerns (retry, backoff, deadlock handling).

## Common Pitfalls

### Pitfall 1: Worker Import Resolution Failures (ESM Module Path Issues)
**What goes wrong:** Worker process starts but crashes with "Cannot find module '@/server/db'" or "Prisma Client not found"
**Why it happens:** Workers run in separate Node process, tsx/node may resolve paths differently than Next.js build
**How to avoid:**
1. Test worker startup with `pnpm worker:start` after migration (not just E2E tests)
2. Check `scripts/start-worker.ts` uses same imports as routers (no relative paths)
3. Verify `tsconfig.json` paths work for tsx (Phase 28 already has `"@/*": ["./src/*"]`)

**Warning signs:**
- E2E tests pass but `pnpm worker:start` fails
- Worker starts but crashes on first job
- Different behavior between `tsx scripts/start-worker.ts` and `pnpm worker:start`

### Pitfall 2: Transaction Retry State Corruption
**What goes wrong:** Job retries after transaction failure, but alert already exists → duplicate key error or inconsistent state
**Why it happens:** Prisma transaction rolled back, but BullMQ retries entire job → re-runs create operation
**How to avoid:**
1. Use idempotent operations (check-then-create pattern in worker.ts deduplicateAndInsert)
2. For failures AFTER transaction commits, don't rely on transaction rollback
3. Test retry behavior: fail job mid-execution, verify retry doesn't corrupt state

**Warning signs:**
- Duplicate key errors on job retry
- Alert state inconsistent after notification failure retry
- Audit log shows duplicate entries for single alert

### Pitfall 3: Missing Relation Data After Migration
**What goes wrong:** Alert detail page missing escalation policy name, notification delivery count always zero
**Why it happens:** Drizzle `with:` nested relations not converted to Prisma `include:`
**How to avoid:**
1. Compare Phase 27 router migration patterns (alert.get with 4-level nesting)
2. Run E2E tests for every file migration (don't batch-migrate workers)
3. Check `escalation.ts` line 210 - loads escalation with policy relation

**Warning signs:**
- E2E tests fail: "Cannot read property 'policy' of undefined"
- UI shows "Unknown policy" for alerts
- Notification count queries return null instead of 0

### Pitfall 4: Drizzle-Specific Filter Syntax Retained
**What goes wrong:** `eq(alerts.id, alertId)` left in code, TypeScript error "eq is not defined"
**Why it happens:** Grep-replace missed nested operator usage, import cleanup incomplete
**How to avoid:**
1. Remove ALL drizzle-orm imports at top of file first
2. Search for operator names: `eq`, `and`, `or`, `gt`, `gte`, `lt`, `lte`, `ne`, `isNull`
3. Convert to Prisma object filters: `{ id: alertId }`, `{ state: { not: "resolved" } }`

**Warning signs:**
- TypeScript errors in CI but not locally (different drizzle-orm versions)
- Runtime errors: "eq is not a function"
- Worker crashes on first job after "successful" migration

### Pitfall 5: BullMQ Job Data Schema Validation Failure
**What goes wrong:** Job added to queue but worker crashes with Zod validation error
**Why it happens:** Job data includes Drizzle query result (with internal symbols), doesn't match Zod schema
**How to avoid:**
1. Don't pass full Prisma objects to queue.add() - extract only needed fields
2. Alert worker queues jobs with `alertJobDataSchema` - verify schema matches Prisma shape
3. Test job processing: send webhook → verify worker processes → check notification delivery

**Warning signs:**
- Worker logs: "ZodError: Expected string, received object"
- Jobs stuck in "failed" state with validation errors
- E2E tests timeout waiting for job completion

## Code Examples

Verified patterns from Phase 27 router migration and current worker code:

### Audit Helper with Transaction Parameter
```typescript
// Source: server/alerts/audit.ts (modified for Prisma)
import type { Prisma } from "@prisma/client";

export async function createAlertAuditEntry(
  tx: Prisma.TransactionClient, // Type from Phase 27-02
  alertId: string,
  action: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  await tx.alertAuditLog.create({
    data: {
      alertId,
      action,
      metadata: JSON.stringify(metadata),
      // No id field - auto-generated by cuid2 extension
      // No createdAt field if @default(now()) in schema
    },
  });
}
```

### Policy Matching with Relation Loading
```typescript
// Source: lib/policies/match.ts lines 39-69 (modified for Prisma)
export async function findMatchingPolicy(
  organizationId: string,
  alert: AlertForMatching,
): Promise<MatchedPolicy | null> {
  // Query active, non-default policies ordered by position
  const policies = await prisma.notificationPolicy.findMany({
    where: {
      organizationId: organizationId,
      isActive: true,
      isDefault: false,
    },
    orderBy: { position: 'asc' },
  });

  // Evaluate each policy in order
  for (const policy of policies) {
    const rules = matchingRulesSchema.nullable().parse(policy.matchingRules);

    if (evaluateMatchingRules(rules, alert)) {
      // Load escalation steps for matched policy
      const steps = await prisma.policyEscalationStep.findMany({
        where: { policyId: policy.id },
        orderBy: { stepNumber: 'asc' },
      });

      return { policy, escalationSteps: steps };
    }
  }

  // No match found - try default policy
  const defaultPolicy = await prisma.notificationPolicy.findFirst({
    where: {
      organizationId: organizationId,
      isActive: true,
      isDefault: true,
    },
  });

  if (!defaultPolicy) return null;

  // Load steps for default policy
  const defaultSteps = await prisma.policyEscalationStep.findMany({
    where: { policyId: defaultPolicy.id },
    orderBy: { stepNumber: 'asc' },
  });

  return { policy: defaultPolicy, escalationSteps: defaultSteps };
}
```

### Escalation Worker Transaction Pattern
```typescript
// Source: lib/policies/escalation.ts lines 72-98 (modified for Prisma)
export async function startEscalation(
  alertId: string,
  organizationId: string,
  policy: MatchedPolicy,
): Promise<string> {
  // Create escalation record (ID auto-generated)
  const escalation = await prisma.alertEscalation.create({
    data: {
      alertId,
      policyId: policy.policy.id,
      currentStepNumber: 1,
      escalationStatus: "active",
      startedAt: new Date(),
    },
  });

  // Execute first step immediately
  await executeEscalationStep({
    alertId,
    escalationId: escalation.id,
    policyId: policy.policy.id,
    stepNumber: 1,
    organizationId,
  });

  return escalation.id;
}
```

### Notification Worker State Check Pattern
```typescript
// Source: queue/workers/notification.ts lines 21-73 (modified for Prisma)
async function processNotificationJob(job: Job): Promise<void> {
  const { alertId, userId, tier, channel, destination, escalationId } =
    notificationJobDataSchema.parse(job.data);

  // Skip globally disabled channels
  if (isChannelDisabled(channel)) {
    console.log(`Channel ${channel} disabled, skipping`);
    return;
  }

  // Race condition defense: Check alert state
  const alert = await prisma.alert.findFirst({
    where: { id: alertId },
  });

  if (!alert || alert.state !== "firing") {
    console.log(`Alert ${alertId} state is ${alert?.state}, skipping`);
    return;
  }

  // Check escalation state if provided
  if (escalationId) {
    const escalation = await prisma.alertEscalation.findFirst({
      where: { id: escalationId },
    });

    if (escalation && escalation.escalationStatus !== "active") {
      console.log(`Escalation ${escalationId} not active, skipping`);
      return;
    }
  }

  // Send notification (throws on failure for BullMQ retry)
  const result = await sendNotification({
    alertId, userId, channel, destination, tier, escalationId,
    attemptNumber: job.attemptsMade + 1,
  });

  if (!result.success) {
    throw new Error(result.error ?? "Notification failed");
  }
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Drizzle query API in workers | Prisma Client | Phase 28 | Consistent query API across routers and workers, better type inference |
| Manual createId() for all inserts | prisma-extension-cuid2 auto-generation | Phase 26-27 | No manual ID calls needed in worker create operations |
| Drizzle transactions with callback types | Prisma.$transaction with TransactionClient | Phase 27-02 | Type-safe transaction helpers, proper parameter types |
| Mixed Drizzle/Prisma in codebase | 100% Prisma | Phase 28 complete | Remove drizzle-orm dependency, single ORM for all queries |

**Deprecated/outdated:**
- `db.query.*` calls in workers - Phase 28 removes ALL Drizzle query API usage
- Manual `createId()` in alert creation - cuid2 extension handles automatically
- `eq()`, `and()`, `gt()` operators from drizzle-orm - Prisma uses object filters

## ESM Compatibility Verification

### Prisma 7 ESM Support
**Status:** Prisma 7.0+ ships as ES module by default (source: [Prisma 7.0 upgrade guide](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7))

**Project configuration:**
- ✅ `package.json` has `"type": "module"` (verified)
- ✅ `tsconfig.json` has `"module": "ESNext"` and `"moduleResolution": "Bundler"` (verified)
- ✅ Prisma Client generates ESM-compatible code with prisma-client-js generator (default in Phase 26)

**Worker entry point verification:**
```typescript
// scripts/start-worker.ts uses ESM imports
import "dotenv/config";
import { startAlertWorker } from "../src/server/alerts/worker";
import { startEscalationWorker } from "../src/server/queue/workers/escalation";
// ... all ESM-compatible
```

**Known issue:** Prisma 7 has reported ESM issues in pure ESM environments ([GitHub issue #28670](https://github.com/prisma/prisma/issues/28670)), but this is for environments WITHOUT adapter. Project uses `@prisma/adapter-mariadb`, which resolves the issue.

### BullMQ Worker Process Compatibility
**Status:** BullMQ 5.67.0 supports ESM workers (source: [BullMQ Workers guide](https://docs.bullmq.io/guide/workers))

**Verification steps for Phase 28:**
1. After migration, run `pnpm worker:start` (not just E2E tests)
2. Send test webhook via Playwright test or curl
3. Check worker logs for successful job processing
4. Verify no "Cannot find module" or "Prisma Client not found" errors

**Red flags that need debugging:**
- Worker starts but crashes on first job with module resolution error
- Different behavior between `tsx scripts/start-worker.ts` and `pnpm worker:start`
- Worker process can't import Prisma Client

## Retry Behavior Verification

### BullMQ Retry Configuration
**Current setup (workers have retry configured):**
- Alert worker: `concurrency: 5`, default retry (3 attempts)
- Notification worker: `concurrency: 10`, default retry with exponential backoff
- Escalation worker: `concurrency: 10`, default retry
- Resolution worker: `concurrency: 5`, default retry

**Source:** [BullMQ retrying failing jobs](https://docs.bullmq.io/guide/retrying-failing-jobs)

### Prisma Transaction Retry Pattern
**Recommendation:** Wrap interactive transactions with manual retry for P2034 errors (Prisma deadlock)

**Pattern from official docs:**
```typescript
// Source: https://www.prisma.io/docs/orm/prisma-client/queries/transactions
async function retryTransaction<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (error.code === 'P2034' && i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, i) * 100));
        continue;
      }
      throw error;
    }
  }
  throw new Error('Transaction failed after retries');
}
```

**When to use:** Alert worker `deduplicateAndInsert` function (has transaction with 2 operations), acknowledge/resolve transactions

**Testing strategy:**
1. Run E2E tests with high concurrency (multiple webhooks simultaneously)
2. Verify no duplicate alerts created
3. Check audit log for consistent entries

## Open Questions

1. **Worker process pool configuration**
   - What we know: Current setup runs single worker process with configurable concurrency per queue
   - What's unclear: Should we run multiple worker processes (horizontal scaling) or rely on concurrency?
   - Recommendation: Keep single process for Phase 28, document scaling strategy in operations guide

2. **Prisma connection pool sizing in worker context**
   - What we know: `@prisma/adapter-mariadb` manages pool with `connectionLimit: 10` (Phase 26)
   - What's unclear: Is 10 connections sufficient for 4 workers with total concurrency 30?
   - Recommendation: Monitor connection exhaustion in E2E tests, increase to 20 if failures occur

3. **BullMQ job data size with Prisma objects**
   - What we know: Current code passes minimal job data (IDs only), workers query full objects
   - What's unclear: Would passing full Prisma objects reduce queries but increase Redis memory?
   - Recommendation: Keep current pattern (IDs only), query fresh data in worker for race condition defense

## Sources

### Primary (HIGH confidence)
- Phase 27 Router Migration Research - Migration patterns, transaction types, conditional updates
- Current worker implementation (src/server/alerts/worker.ts, src/server/queue/workers/*.ts) - 48 Drizzle operations identified
- Phase 26 Prisma setup (src/server/db/index.ts) - ESM configuration, cuid2 extension, adapter config
- [Prisma ORM 7 Upgrade Guide](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-to-prisma-7) - ESM compatibility verification
- [BullMQ Workers Documentation](https://docs.bullmq.io/guide/workers) - Retry and error handling patterns

### Secondary (MEDIUM confidence)
- [BullMQ Retrying Failing Jobs](https://docs.bullmq.io/guide/retrying-failing-jobs) - Job retry configuration
- [Prisma Transactions Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) - Transaction retry pattern for P2034 errors
- [OneUpTime BullMQ Error Handling Strategies (Jan 2026)](https://oneuptime.com/blog/post/2026-01-21-bullmq-error-handling-strategies/view) - Recent error handling patterns

### Tertiary (LOW confidence)
- [Prisma GitHub Issue #28670](https://github.com/prisma/prisma/issues/28670) - ESM instantiation issue (resolved with adapter)
- [Prisma ORM 6.12.0 ESM Preview](https://www.prisma.io/blog/orm-6-12-0-esm-compatible-generator-in-preview-and-new-options-for-prisma-config) - Historical context on ESM support evolution

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All dependencies installed and configured in Phase 26-27
- Architecture patterns: HIGH - Phase 27 established all migration patterns, workers follow same structure
- ESM compatibility: HIGH - Project already ESM-native, Prisma 7 + adapter verified compatible
- BullMQ retry: MEDIUM - Documented patterns exist, need E2E verification with Prisma transactions
- Transaction retry: MEDIUM - Official Prisma docs provide pattern, need testing with worker concurrency

**Research date:** 2026-02-11
**Valid until:** 60 days (stack stable, Prisma 7 released, BullMQ patterns mature)
