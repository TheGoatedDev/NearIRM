# Phase 1: Infrastructure & Teams - Research

**Researched:** 2026-01-24
**Domain:** Queue Infrastructure (Redis/BullMQ) & Team Management (Multi-tenant CRUD)
**Confidence:** HIGH

## Summary

Phase 1 establishes the foundation for asynchronous job processing and team-based organization. The research confirms that **BullMQ + ioredis + MySQL** is a viable stack for this brownfield Next.js project, though PostgreSQL + Graphile Worker would be architecturally superior for greenfield projects.

**Key findings:**
1. BullMQ is the standard Node.js queue library with Redis, providing production-ready retry, DLQ, and graceful degradation
2. ioredis is stable but in maintenance mode—node-redis is recommended for new projects, but ioredis remains solid for this use case
3. Multi-tenant team management follows established shared-database patterns with organization scoping
4. Next.js background workers require separate process deployment (not API routes due to serverless timeout constraints)

**Primary recommendation:** Implement BullMQ workers as standalone Node.js processes sharing the Next.js codebase, deploy with health monitoring, and use trigger-based audit logs for team membership changes.

## Standard Stack

The established libraries/tools for queue infrastructure and team management in Node.js/TypeScript:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| BullMQ | 5.66.5+ | Redis-based job queue | De facto standard for Node.js background jobs, 15.9k+ stars, production-tested |
| ioredis | 5.x | Redis client for Node.js | Full-featured, TypeScript-native, 14k+ stars, BullMQ's recommended client |
| Drizzle ORM | 0.45.1+ (current) | Database transactions | Already in project stack, provides transaction API for team operations |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @bull-board/api | Latest | Queue monitoring UI | Development and ops visibility into job status |
| @bull-board/express | Latest | Express adapter for Bull Board | If adding monitoring dashboard |
| redis-healthcheck | Latest (npm) | Health check implementation | Public /health endpoint for external monitoring |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| BullMQ + Redis | Graphile Worker + PostgreSQL | Graphile Worker is architecturally cleaner (no second datastore), but requires PostgreSQL—PROJECT.md constraint is "stay on MySQL" |
| ioredis | node-redis | node-redis is the official recommendation for new projects, but ioredis is proven stable and BullMQ documentation uses ioredis examples |
| Separate worker | Next.js API routes | API routes time out (60s Vercel, 10s Hobby)—unsuitable for background jobs |

**Installation:**
```bash
pnpm add bullmq ioredis
pnpm add -D @types/ioredis
# Optional: monitoring
pnpm add @bull-board/api @bull-board/express
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── server/
│   ├── db/
│   │   └── schema/
│   │       └── teams.ts           # Team, TeamMember, TeamAuditLog tables
│   ├── queue/
│   │   ├── connection.ts          # Shared ioredis instance
│   │   ├── queues.ts              # Queue definitions (notifications, escalations)
│   │   ├── workers.ts             # Worker initialization
│   │   └── jobs/                  # Job processors
│   │       ├── notification.ts
│   │       └── escalation.ts
│   ├── api/
│   │   └── routers/
│   │       └── teams.ts           # tRPC team CRUD operations
│   └── workers/
│       └── main.ts                # Standalone worker process entry point
├── app/
│   └── api/
│       └── health/
│           └── route.ts           # Public health endpoint
```

### Pattern 1: Shared Redis Connection
**What:** Reuse a single ioredis instance across Queue instances (producers)
**When to use:** Always for queues; Workers need separate instances with special config
**Example:**
```typescript
// src/server/queue/connection.ts
import Redis from 'ioredis';

export const redisConnection = new Redis({
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
  password: process.env.REDIS_PASSWORD,
  maxRetriesPerRequest: 20, // Default for queues (fast-fail)
  enableReadyCheck: true,
  enableOfflineQueue: false, // Queues should fail quickly
});

// For workers, override maxRetriesPerRequest
export const workerConnection = new Redis({
  ...redisConnection.options,
  maxRetriesPerRequest: null, // Workers wait indefinitely
  enableOfflineQueue: true,   // Workers tolerate disconnection
});
```

### Pattern 2: Queue Definition with Retry Configuration
**What:** Define queues with exponential backoff retry at the queue level
**When to use:** When all jobs in a queue share similar retry requirements
**Example:**
```typescript
// src/server/queue/queues.ts
// Source: https://docs.bullmq.io/guide/retrying-failing-jobs
import { Queue } from 'bullmq';
import { redisConnection } from './connection';

export const notificationQueue = new Queue('notifications', {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000, // Start at 2s, then 4s, 8s, 16s, 32s
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour
      count: 100, // Keep max 100 completed jobs
    },
    removeOnFail: false, // Keep failed jobs indefinitely for debugging
  },
});
```

### Pattern 3: Worker Process with Graceful Shutdown
**What:** Standalone Node.js process running BullMQ workers with proper cleanup
**When to use:** Production deployment (not Next.js API routes)
**Example:**
```typescript
// src/server/workers/main.ts
// Source: https://docs.bullmq.io/guide/going-to-production
import { Worker } from 'bullmq';
import { workerConnection } from '../queue/connection';

const notificationWorker = new Worker(
  'notifications',
  async (job) => {
    // Process job
    console.log(`Processing job ${job.id}`, job.data);
  },
  { connection: workerConnection }
);

// Graceful shutdown
const shutdown = async () => {
  console.log('Shutting down workers...');
  await notificationWorker.close();
  await workerConnection.quit();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Error handling
notificationWorker.on('error', (err) => {
  console.error('Worker error:', err);
});
```

### Pattern 4: Team Membership Transaction
**What:** Use Drizzle transactions to ensure team membership and audit log atomicity
**When to use:** All team membership changes (add, remove, role changes)
**Example:**
```typescript
// src/server/api/routers/teams.ts
// Source: https://orm.drizzle.team/docs/transactions
import { db } from '~/server/db';
import { teams, teamMembers, teamAuditLog } from '~/server/db/schema/teams';

export const teamsRouter = createTRPCRouter({
  addMember: protectedProcedure
    .input(z.object({
      teamId: z.string(),
      userId: z.string(),
      role: z.enum(['member', 'admin']),
    }))
    .mutation(async ({ input, ctx }) => {
      return await db.transaction(async (tx) => {
        // Add member
        const [member] = await tx.insert(teamMembers).values({
          teamId: input.teamId,
          userId: input.userId,
          role: input.role,
        }).returning();

        // Audit log
        await tx.insert(teamAuditLog).values({
          teamId: input.teamId,
          action: 'member_added',
          actorId: ctx.session.user.id,
          targetUserId: input.userId,
          metadata: JSON.stringify({ role: input.role }),
        });

        return member;
      });
    }),
});
```

### Pattern 5: Graceful Degradation for Redis Unavailability
**What:** Allow app to continue when Redis is unavailable, queue operations fail silently
**When to use:** Non-critical background jobs (notifications can be delayed)
**Example:**
```typescript
// src/server/queue/queues.ts
import { notificationQueue } from './queues';

export async function enqueueNotification(data: NotificationData) {
  try {
    await notificationQueue.add('send-notification', data);
  } catch (error) {
    // Redis unavailable—log but don't throw
    console.error('Failed to enqueue notification, will retry when Redis returns:', error);
    // Optional: Store in DB as fallback
  }
}
```

### Pattern 6: Multi-Tenant Team Schema
**What:** Organization-scoped teams with flat membership and archive support
**When to use:** SaaS with existing organization multi-tenancy
**Example:**
```typescript
// src/server/db/schema/teams.ts
import { relations } from 'drizzle-orm';
import { boolean, index, mysqlTable, text, timestamp, varchar } from 'drizzle-orm/mysql-core';
import { createId } from '@paralleldrive/cuid2';
import { organization, user } from './better-auth';

export const teams = mysqlTable('team', {
  id: varchar('id', { length: 24 }).primaryKey().$defaultFn(() => createId()),
  organizationId: varchar('organization_id', { length: 36 })
    .notNull()
    .references(() => organization.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  isArchived: boolean('is_archived').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').onUpdateNow(),
}, (t) => [
  index('team_org_idx').on(t.organizationId),
  index('team_archived_idx').on(t.isArchived),
]);

export const teamMembers = mysqlTable('team_member', {
  id: varchar('id', { length: 24 }).primaryKey().$defaultFn(() => createId()),
  teamId: varchar('team_id', { length: 24 })
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  userId: varchar('user_id', { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  role: varchar('role', { length: 50 }).default('member').notNull(), // 'member' | 'admin'
  addedAt: timestamp('added_at').defaultNow().notNull(),
  addedBy: varchar('added_by', { length: 36 })
    .notNull()
    .references(() => user.id),
}, (t) => [
  index('team_member_team_idx').on(t.teamId),
  index('team_member_user_idx').on(t.userId),
]);

export const teamAuditLog = mysqlTable('team_audit_log', {
  id: varchar('id', { length: 24 }).primaryKey().$defaultFn(() => createId()),
  teamId: varchar('team_id', { length: 24 })
    .notNull()
    .references(() => teams.id, { onDelete: 'cascade' }),
  action: varchar('action', { length: 100 }).notNull(), // 'member_added', 'member_removed', 'role_changed', etc.
  actorId: varchar('actor_id', { length: 36 })
    .notNull()
    .references(() => user.id),
  targetUserId: varchar('target_user_id', { length: 36 })
    .references(() => user.id),
  metadata: text('metadata'), // JSON string with additional context
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('audit_team_idx').on(t.teamId),
  index('audit_created_idx').on(t.createdAt),
]);
```

### Pattern 7: Health Check Endpoint
**What:** Public /health endpoint that checks Redis connectivity
**When to use:** Always—external monitoring systems need to detect degraded service
**Example:**
```typescript
// app/api/health/route.ts
import { redisConnection } from '~/server/queue/connection';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Simple PING test
    const result = await redisConnection.ping();

    if (result === 'PONG') {
      return NextResponse.json({ status: 'healthy', redis: 'connected' });
    } else {
      return NextResponse.json(
        { status: 'unhealthy', redis: 'degraded' },
        { status: 503 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { status: 'unhealthy', redis: 'disconnected' },
      { status: 503 }
    );
  }
}
```

### Anti-Patterns to Avoid
- **Don't run workers in Next.js API routes:** Serverless timeout limits (10-60s) make API routes unsuitable for background job processing
- **Don't share ioredis instances between Queue and Worker:** Workers need `maxRetriesPerRequest: null`, queues need fast-fail defaults
- **Don't use soft delete for teams:** Archive pattern (isArchived boolean) is cleaner—avoids query complexity and unique constraint issues
- **Don't skip audit logging for team changes:** CONTEXT.md requires "full audit log of membership changes"—use transactions to ensure atomicity
- **Don't use ioredis keyPrefix option:** BullMQ requires its own `prefix` option—keyPrefix causes incompatibility

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Job retry with backoff | Custom setTimeout + counter | BullMQ built-in retry | Handles failures, persistence across restarts, configurable strategies |
| Dead letter queue | Separate "failed" table | BullMQ automatic DLQ | Jobs automatically moved after max retries, queryable via Bull Board |
| Queue monitoring | Custom dashboard | Bull Board | Real-time UI for queues, jobs, retries, DLQ—production-ready |
| Redis connection pooling | Custom pool manager | ioredis built-in | ioredis handles connection lifecycle, reconnection, and pooling internally |
| Graceful worker shutdown | Process.exit() | BullMQ worker.close() | Ensures in-progress jobs complete, prevents stalled jobs |
| Audit log triggers | Application-level logging | Database triggers (MySQL) | Guarantees audit entry even if app code fails, atomic with data changes |

**Key insight:** Queue infrastructure has many edge cases (network failures, partial failures, race conditions). BullMQ has solved these problems over years of production use—custom implementations will miss critical scenarios.

## Common Pitfalls

### Pitfall 1: Worker maxRetriesPerRequest Misconfiguration
**What goes wrong:** Workers crash with "Reached the max retries per request limit" when Redis has temporary connectivity issues
**Why it happens:** Default maxRetriesPerRequest is 20—workers doing blocking operations need unlimited retries
**How to avoid:** Set `maxRetriesPerRequest: null` for worker connections, keep default (20) for queue connections
**Warning signs:** Worker crashes correlate with Redis connection blips, errors mention "max retries"

### Pitfall 2: Redis Memory Eviction
**What goes wrong:** BullMQ errors occur when Redis evicts keys due to memory pressure
**Why it happens:** Default Redis maxmemory-policy is often `allkeys-lru` which evicts arbitrary keys including queue metadata
**How to avoid:** Configure Redis with `maxmemory-policy noeviction`—queue systems require persistent keys
**Warning signs:** Jobs disappear from queues, BullMQ throws errors about missing keys

### Pitfall 3: Stalled Jobs from Ungraceful Shutdown
**What goes wrong:** Jobs get stuck in "active" state after worker crashes, requiring 30+ seconds to recover
**Why it happens:** Workers terminated without calling `worker.close()` leave jobs in inconsistent state
**How to avoid:** Always listen for SIGTERM/SIGINT and call `await worker.close()` before process.exit
**Warning signs:** Jobs remain "active" after worker restart, 30-second delays before jobs resume

### Pitfall 4: Soft Delete Query Complexity
**What goes wrong:** Every team query requires `WHERE isDeleted = false`, easy to forget, leads to deleted teams appearing
**Why it happens:** Soft delete is a cross-cutting concern that affects every query site
**How to avoid:** Use archive pattern instead (`isArchived` boolean)—explicitly query archived teams when needed, default queries exclude them naturally
**Warning signs:** Deleted teams appear in dropdowns, API returns archived teams unintentionally

### Pitfall 5: Team Membership Orphans
**What goes wrong:** User removed from team but TeamMember record or on-call shifts remain
**Why it happens:** Forgetting to handle cascading effects of membership removal
**How to avoid:** Use database foreign key `onDelete: 'cascade'` for TeamMember → User, wrap membership removal in transaction with audit log + shift reassignment
**Warning signs:** Database constraint violations when deleting users, orphaned shifts with no assignee

### Pitfall 6: Audit Log Race Conditions
**What goes wrong:** Team membership changes succeed but audit log entry fails, or vice versa
**Why it happens:** Separate queries without transactional atomicity
**How to avoid:** Wrap membership change + audit log insert in Drizzle transaction
**Warning signs:** Audit log has gaps, membership changes missing from history

### Pitfall 7: Next.js Serverless Timeout
**What goes wrong:** Background jobs fail after 10-60 seconds when deployed to Vercel/serverless
**Why it happens:** API routes have platform timeout limits, unsuitable for long-running jobs
**How to avoid:** Deploy workers as separate Node.js processes (Docker container, background service), not API routes
**Warning signs:** Jobs fail consistently at timeout boundary (10s, 60s), production logs show timeout errors

### Pitfall 8: Unique Constraint Violations with Archived Teams
**What goes wrong:** Cannot create new team with same name as archived team
**Why it happens:** Unique constraint on `name` includes archived teams
**How to avoid:** If name must be unique per org, use composite unique constraint `(organizationId, name, isArchived)` or allow duplicates for archived teams
**Warning signs:** "Duplicate entry" errors when recreating teams with historical names

## Code Examples

Verified patterns from official sources:

### Health Check with Redis PING
```typescript
// Source: BullMQ connection best practices
import { redisConnection } from '~/server/queue/connection';

export async function checkRedisHealth(): Promise<boolean> {
  try {
    const result = await redisConnection.ping();
    return result === 'PONG';
  } catch {
    return false;
  }
}
```

### Error Handling for Queue Operations
```typescript
// Source: https://docs.bullmq.io/guide/connections
import { Queue } from 'bullmq';

const queue = new Queue('myQueue', { connection: redisConnection });

queue.on('error', (err) => {
  console.error('Queue error:', err);
  // Log to monitoring system, don't crash process
});
```

### Conditional Transaction Rollback
```typescript
// Source: https://orm.drizzle.team/docs/transactions
import { db } from '~/server/db';

await db.transaction(async (tx) => {
  const team = await tx.query.teams.findFirst({
    where: eq(teams.id, teamId),
  });

  // Business rule: cannot remove last admin
  if (team.adminCount === 1 && userToRemove.role === 'admin') {
    tx.rollback(); // Reverts entire transaction
    throw new Error('Cannot remove last admin from team');
  }

  await tx.delete(teamMembers).where(eq(teamMembers.id, memberId));
});
```

### Job with Custom Backoff
```typescript
// Source: https://docs.bullmq.io/guide/retrying-failing-jobs
await notificationQueue.add(
  'send-email',
  { to: 'user@example.com', subject: 'Alert' },
  {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 3000,
    },
  }
);
```

### Worker with Job Progress
```typescript
// Source: https://docs.bullmq.io
import { Worker } from 'bullmq';

const worker = new Worker('notifications', async (job) => {
  await job.updateProgress(25);
  // Step 1
  await job.updateProgress(50);
  // Step 2
  await job.updateProgress(75);
  // Step 3
  await job.updateProgress(100);
}, { connection: workerConnection });
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Bull (v3) | BullMQ (v5) | 2020 | BullMQ is rewrite with better TypeScript support, modern Redis features (Streams), improved performance |
| node_redis v3 | ioredis / node_redis v4 | 2020-2021 | ioredis became standard for BullMQ, node_redis v4 caught up but ioredis is now in maintenance mode (both stable) |
| Prisma only | Drizzle ORM | 2023-2024 | Drizzle offers better query performance, lighter weight, closer to SQL—increasingly preferred for new projects |
| Soft delete everywhere | Archive pattern | Ongoing | Industry moving away from soft delete anti-pattern toward explicit archiving or event sourcing |
| PostgreSQL pgboss | BullMQ + Redis | Stable | pgboss/Graphile Worker architecturally cleaner but Redis+BullMQ has broader adoption and more features |

**Deprecated/outdated:**
- **Bull (v3):** Still maintained but BullMQ is the future—don't use Bull for new projects
- **kue:** Abandoned, no longer maintained
- **ioredis is in maintenance mode (2026):** node-redis is now the official recommendation for new projects, but ioredis remains stable and widely used

## Open Questions

Things that couldn't be fully resolved:

1. **Worker deployment strategy**
   - What we know: Workers need separate process from Next.js, can share codebase
   - What's unclear: Ideal deployment pattern (single Dockerfile with multiple entry points, separate containers, background service on same host)
   - Recommendation: Start with single Docker image, multiple entry points (web + worker), scale workers independently if needed

2. **Redis connection count under load**
   - What we know: Each Queue and Worker creates connections, ioredis handles pooling
   - What's unclear: Realistic connection count for 5 queues + 10 workers, Redis connection limits on typical hosting
   - Recommendation: Monitor connection count in production, default Redis max is 10,000 (plenty of headroom)

3. **Audit log retention policy**
   - What we know: CONTEXT.md defers retention period to Claude's discretion
   - What's unclear: Balance between compliance needs and database growth
   - Recommendation: Start with 2-year retention, partition by year, archive older logs to object storage if needed

4. **Health indicator threshold values**
   - What we know: CONTEXT.md wants simple green/yellow/red status, defers thresholds to Claude
   - What's unclear: What constitutes "yellow" vs "red" (response time, connection failures, queue depth)
   - Recommendation: Green = Redis responds < 100ms, Yellow = Redis responds 100-500ms or 1-2 connection failures in 1min, Red = Redis unresponsive > 5s or 3+ failures in 1min

5. **Team name uniqueness scope**
   - What we know: Teams are organization-scoped, archive-only (no hard delete)
   - What's unclear: Should team names be unique per organization, including archived teams?
   - Recommendation: Allow duplicate names for archived teams (composite unique on `organizationId, name WHERE isArchived = false` if MySQL supports partial indexes, otherwise application-level validation)

## Sources

### Primary (HIGH confidence)
- [BullMQ Official Documentation - Retrying Failing Jobs](https://docs.bullmq.io/guide/retrying-failing-jobs)
- [BullMQ Official Documentation - Going to Production](https://docs.bullmq.io/guide/going-to-production)
- [BullMQ Official Documentation - Connections](https://docs.bullmq.io/guide/connections)
- [Drizzle ORM Transactions Documentation](https://orm.drizzle.team/docs/transactions)
- [ioredis GitHub Repository](https://github.com/redis/ioredis)

### Secondary (MEDIUM confidence)
- [How to Build a Job Queue in Node.js with BullMQ and Redis - OneUpTime (January 2026)](https://oneuptime.com/blog/post/2026-01-06-nodejs-job-queue-bullmq-redis/view)
- [Multi-Tenant Database Architecture Patterns - ByteBase](https://www.bytebase.com/blog/multi-tenant-database-architecture-patterns-explained/)
- [Graceful Service Degradation Patterns - SystemDr](https://systemdr.substack.com/p/graceful-service-degradation-patterns)
- [PostgreSQL Audit Logging Best Practices - Severalnines](https://severalnines.com/blog/postgresql-audit-logging-best-practices/)
- [Drizzle vs Prisma: Choosing the Right TypeScript ORM in 2026 - Medium](https://medium.com/@codabu/drizzle-vs-prisma-choosing-the-right-typescript-orm-in-2026-deep-dive-63abb6aa882b)

### Tertiary (LOW confidence)
- [Next.js Background Jobs Best Practices - Webrunner.io](https://www.webrunner.io/blog/best-practices-for-setting-up-next-js-background-jobs) - General guidance but not Next.js-specific verification
- [Soft Deletes Anti-Pattern Discussion - Cultured Systems](https://www.cultured.systems/2024/04/24/Soft-delete/) - Opinion piece, not authoritative standard

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - BullMQ and ioredis are documented, widely adopted, and verified through official docs
- Architecture: HIGH - Patterns from official BullMQ and Drizzle documentation, verified via WebFetch
- Pitfalls: MEDIUM - Based on official docs and community reports, not all pitfalls tested in this specific stack combination
- Multi-tenant team patterns: MEDIUM - Standard patterns verified via multiple sources but not BullMQ-specific
- Next.js worker deployment: LOW - Guidance is general for Node.js, specific Next.js + BullMQ deployment patterns vary

**Research date:** 2026-01-24
**Valid until:** ~60 days (BullMQ and ioredis are stable, multi-tenant patterns are established, no fast-moving dependencies)
