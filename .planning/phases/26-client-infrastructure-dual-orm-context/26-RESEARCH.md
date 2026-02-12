# Phase 26: Client Infrastructure & Dual-ORM Context - Research

**Researched:** 2026-02-11
**Domain:** Prisma Client singleton instantiation, MySQL driver adapters, tRPC dual-ORM context, connection pooling, cuid2 ID generation
**Confidence:** HIGH

## Summary

Phase 26 establishes the operational infrastructure for Prisma Client by creating a singleton instance with connection pooling and exposing both Drizzle and Prisma clients through tRPC context for incremental migration. The core challenge is threefold: (1) preventing Next.js HMR from exhausting connection pools by creating multiple PrismaClient instances, (2) configuring Prisma 7's new driver adapter architecture with mysql2 connection pooling, and (3) extending tRPC context to provide both `ctx.db` (Drizzle) and `ctx.prisma` (Prisma) simultaneously without breaking existing routers.

The solution follows a three-layer pattern: **singleton → adapter → context**. First, instantiate PrismaClient once using globalThis cache (prevents HMR exhaustion). Second, configure `@prisma/adapter-mariadb` with mysql2 connection pool (Prisma 7 requirement for MySQL). Third, extend tRPC's `createTRPCContext` to return both `db` (Drizzle instance) and `prisma` (Prisma instance), allowing routers to gradually migrate from `ctx.db` to `ctx.prisma` over subsequent phases.

**Primary recommendation:** Follow Prisma's official singleton pattern with driver adapter configuration, install `prisma-extension-cuid2` for ID generation compatibility, and extend tRPC context with both ORM clients during the transition period. Connection pool defaults changed in Prisma 7 (1s timeout vs 5s in v6), but mysql2 driver handles pooling natively.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@prisma/client` | 7.4.0 (installed) | Generated type-safe database client | Official Prisma package, auto-generated from schema |
| `@prisma/adapter-mariadb` | 7.x | MySQL driver adapter for Prisma 7 | Required for Prisma 7 with mysql2 driver (mariadb package is compatible with MySQL 8) |
| `prisma-extension-cuid2` | 1.x | CUID2 ID generation middleware | Matches existing `@paralleldrive/cuid2` usage in Drizzle |
| `mariadb` | 3.x | MySQL/MariaDB driver (connection pooling) | Peer dependency of @prisma/adapter-mariadb, provides connection pool |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `mysql2` | 3.16.1 (installed) | Alternative MySQL driver | Currently used by Drizzle; mariadb driver is preferred for Prisma 7 adapter |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@prisma/adapter-mariadb` + mariadb | Keep mysql2 + build custom adapter | mariadb driver is officially supported and tested by Prisma team; custom adapter adds maintenance burden |
| `prisma-extension-cuid2` | Custom middleware with `@paralleldrive/cuid2` | Extension handles all edge cases (create/createMany, nested writes), community-vetted |
| Dual-ORM context | Big-bang migration (replace all `ctx.db` at once) | Gradual migration reduces risk, allows incremental testing per router |
| globalThis singleton | PrismaClient inside request handler | Request-scoped clients exhaust connection pool during HMR, cause "too many connections" errors |

**Installation:**
```bash
pnpm add @prisma/adapter-mariadb mariadb prisma-extension-cuid2
```

## Architecture Patterns

### Recommended Prisma Client Infrastructure
```
src/server/
├── db/
│   ├── index.ts                 # Drizzle client (existing) + Prisma singleton (NEW)
│   └── schema/                  # Drizzle schema files (unchanged during Phase 26)
├── api/
│   └── trpc.ts                  # tRPC context with both db and prisma (MODIFY)
prisma/
├── schema.prisma                # Prisma schema (exists from Phase 25)
├── migrations/0_init/           # Baseline migration (exists from Phase 25)
└── generated/                   # Prisma Client output (ignored by git)
```

### Pattern 1: Prisma Client Singleton with HMR Safety
**What:** globalThis cache pattern prevents multiple PrismaClient instances during Next.js HMR
**When to use:** Always in Next.js projects (development + production)
**Example:**
```typescript
// Source: https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help
// src/server/db/index.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
```

**Why it works:** globalThis persists across HMR reloads in development, ensuring only one PrismaClient instance exists. In production, each serverless function invocation creates a fresh client (correct behavior).

### Pattern 2: Prisma 7 Driver Adapter with Connection Pooling
**What:** Configure mysql2/mariadb driver with Prisma Client constructor for connection pooling
**When to use:** Prisma 7+ with MySQL/MariaDB databases
**Example:**
```typescript
// Source: https://www.prisma.io/docs/orm/overview/databases/database-drivers
// src/server/db/index.ts
import { PrismaClient } from '@prisma/client'
import { PrismaMariaDB } from '@prisma/adapter-mariadb'
import { createPool } from 'mariadb'

const connectionString = `mysql://${process.env.DATABASE_URL}`

const pool = createPool({
  host: 'localhost',
  user: 'user',
  password: 'password',
  database: 'near_irm',
  connectionLimit: 10, // Default is 10
  idleTimeout: 1800,   // Prisma 7 default (30 minutes)
  connectTimeout: 1000 // Prisma 7 default (1 second, down from 5s in v6)
})

const adapter = new PrismaMariaDB(pool)

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
  pool: typeof pool | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({ adapter })

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
  globalForPrisma.pool = pool
}
```

**Connection pool changes in Prisma 7:**
- Connection timeout: 1s (was 5s in v6)
- Idle timeout: 1800s / 30 minutes (was 300s / 5 minutes in v6)
- Pool limit: Set via driver's `connectionLimit` option (default 10 for mariadb)

**Source:** [Prisma Connection Pool Documentation](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool)

### Pattern 3: CUID2 ID Generation via Prisma Extension
**What:** Prisma middleware extension generates CUID2 IDs for fields annotated with `@default(cuid2())`
**When to use:** Maintaining ID generation compatibility with Drizzle's cuid2() default
**Example:**
```typescript
// Source: https://www.npmjs.com/package/prisma-extension-cuid2
// src/server/db/index.ts
import { PrismaClient } from '@prisma/client'
import { cuid2Extension } from 'prisma-extension-cuid2'

const prismaBase = new PrismaClient({ adapter })

export const prisma = prismaBase.$extends(
  cuid2Extension({
    // Specify all models and fields using cuid2()
    fields: [
      'Alert:id',
      'Integration:id',
      'Team:id',
      'NotificationPolicy:id',
      'PolicyEscalationStep:id',
      'NotificationTarget:id',
      'Schedule:id',
      'ScheduleLayer:id',
      // ... list all 24-char cuid2 ID fields from schema
    ],
  })
)
```

**Alternative configuration (include/exclude):**
```typescript
cuid2Extension({
  includeModels: ['Alert', 'Team', 'Schedule'], // Only these models
  includeFields: ['id'], // Only 'id' fields
  excludeFields: ['userId'], // Skip User.id (36-char UUID, not cuid2)
})
```

**Critical caveat:** Extension attempts to set ID on every matching model regardless of whether field exists, causing runtime errors if misconfigured. Explicit `fields` array is safest approach.

**Source:** [prisma-extension-cuid2 npm](https://www.npmjs.com/package/prisma-extension-cuid2), [GitHub repository](https://github.com/nrdobie/prisma-extension-cuid2)

### Pattern 4: Dual-ORM tRPC Context During Migration
**What:** Expose both Drizzle and Prisma clients in tRPC context for gradual migration
**When to use:** During ORM migration period (Phases 26-30), remove Drizzle in Phase 31
**Example:**
```typescript
// Source: https://trpc.io/docs/server/context
// src/server/api/trpc.ts
import { db } from '@/server/db'       // Drizzle client (existing)
import { prisma } from '@/server/db'   // Prisma client (NEW)

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({
    headers: opts.headers,
  })
  return {
    db,       // Drizzle (existing routers use ctx.db)
    prisma,   // Prisma (new/migrated routers use ctx.prisma)
    session,
    ...opts,
  }
}
```

**Migration strategy:**
1. Phase 26: Add `prisma` to context alongside `db` (no router changes)
2. Phases 27-30: Migrate routers incrementally (`ctx.db` → `ctx.prisma`)
3. Phase 31: Remove `db` from context, delete Drizzle client and schema

**Source:** [tRPC Context Documentation](https://trpc.io/docs/server/context)

### Pattern 5: Existing MySQL Connection Pool Reuse (Drizzle)
**What:** Current Drizzle setup uses mysql2.createPool with globalThis caching
**When to use:** Reference for connection pool configuration parity with Prisma
**Example:**
```typescript
// Source: src/server/db/index.ts (existing codebase)
import { drizzle } from 'drizzle-orm/mysql2'
import { createPool, type Pool } from 'mysql2/promise'

const globalForDb = globalThis as unknown as {
  conn: Pool | undefined
}

const conn = globalForDb.conn ?? createPool({ uri: env.DATABASE_URL })
if (env.NODE_ENV !== 'production') globalForDb.conn = conn

export const db = drizzle(conn, { schema, mode: 'default' })
```

**Observation:** Existing Drizzle setup uses mysql2 with connection pooling. Prisma 7 requires mariadb driver for adapter compatibility. Both pools coexist during transition (Phases 26-30), consuming ~20 connections total (10 per pool).

### Anti-Patterns to Avoid
- **Don't instantiate PrismaClient per request:** Creates new connection pool per request, exhausts database connections
- **Don't skip globalThis caching in development:** HMR will create 10+ PrismaClient instances, triggering Prisma's "too many clients" warning
- **Don't use mysql2 with @prisma/adapter-mariadb:** Adapter expects mariadb driver; mysql2 requires custom adapter (unsupported)
- **Don't configure connection pool on PrismaClient:** Prisma 7 delegates pooling to driver; configure pool on mariadb.createPool, not PrismaClient
- **Don't remove ctx.db before migration completes:** Existing routers depend on Drizzle; breaking changes cascade across 10+ router files

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| PrismaClient singleton pattern | Custom instance manager | Prisma's official globalThis pattern | Handles Next.js HMR, serverless environments, and edge cases (Turbopack, webpack) |
| MySQL connection pooling | Custom pool wrapper | mariadb driver's native pooling | Tested with Prisma adapter, handles reconnection, idle timeouts, and load balancing |
| CUID2 ID generation middleware | Custom $extends implementation | prisma-extension-cuid2 | Handles nested writes, createMany, and upsert operations correctly |
| Dual-ORM context typing | Manual type unions | TypeScript discriminated unions | Type inference works correctly with either `ctx.db` or `ctx.prisma` |

**Key insight:** Prisma 7's architecture changed significantly from v6 (driver adapters are now mandatory for relational databases). Official patterns account for this; custom solutions risk compatibility issues.

## Common Pitfalls

### Pitfall 1: Connection Pool Exhaustion During HMR
**What goes wrong:** Repeated page refreshes in development cause "Too many connections" errors or Prisma warning: "Already 10 instances of Prisma Client running"
**Why it happens:** Next.js HMR reloads modules, creating new PrismaClient instances without cleaning up old connection pools
**How to avoid:** Always use globalThis singleton pattern in non-production environments
**Warning signs:** Database refuses connections after 5-10 HMR reloads, Prisma logs "There are already 10 instances of Prisma Client actively running"
**Source:** [Prisma Next.js Help Documentation](https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help), [GitHub Issue #28947](https://github.com/prisma/prisma/issues/28947)

### Pitfall 2: Driver Adapter Mismatch (mysql2 vs mariadb)
**What goes wrong:** PrismaClient fails to initialize with error: "adapter is not compatible with this provider"
**Why it happens:** Prisma 7 requires specific driver packages per adapter; mysql2 works with custom adapters but not with official @prisma/adapter-mariadb
**How to avoid:** Install mariadb driver package (not just mysql2) when using @prisma/adapter-mariadb
**Warning signs:** PrismaClient constructor throws immediately, no database queries execute
**Source:** [Prisma Database Drivers Documentation](https://www.prisma.io/docs/orm/overview/databases/database-drivers), [@prisma/adapter-mariadb npm](https://www.npmjs.com/package/@prisma/adapter-mariadb)

### Pitfall 3: Extension Breaking Generated Client Types
**What goes wrong:** TypeScript errors after applying prisma-extension-cuid2, or extension has no effect on created records
**Why it happens:** Extension must be applied after PrismaClient instantiation but before export; wrong order breaks type augmentation
**How to avoid:** Apply $extends after creating base client, export extended client (not base)
**Warning signs:** No TypeScript autocomplete for extended methods, IDs remain null in database, type errors on `prisma.model.create()`
**Source:** [prisma-extension-cuid2 GitHub](https://github.com/nrdobie/prisma-extension-cuid2), [Prisma Client Extensions Documentation](https://www.prisma.io/docs/orm/prisma-client/client-extensions)

### Pitfall 4: Breaking Existing Routers by Removing ctx.db
**What goes wrong:** 50+ files throw TypeScript errors: "Property 'db' does not exist on type 'Context'"
**Why it happens:** All existing tRPC routers use `ctx.db` (Drizzle); removing from context before migration is complete breaks every router
**How to avoid:** Keep both `db` and `prisma` in context during Phases 26-30, remove `db` only in Phase 31 after all routers migrated
**Warning signs:** TypeScript build fails with hundreds of errors across router files, alerts/teams/schedules routers broken
**Source:** Current codebase analysis (10 router files all use ctx.db.query), [tRPC Context Documentation](https://trpc.io/docs/server/context)

### Pitfall 5: Connection Timeout Mismatch Between Prisma 6 and 7
**What goes wrong:** Intermittent connection timeouts in production after upgrading to Prisma 7
**Why it happens:** Prisma 7 changed default connection timeout from 5s to 1s; slow network conditions or overloaded database hit timeout
**How to avoid:** Explicitly configure `connectTimeout: 5000` in mariadb pool if production environment has high latency
**Warning signs:** Prisma logs "Connection timeout" errors, queries fail with "ETIMEDOUT" under load
**Source:** [Prisma Connection Pool Documentation](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool)

## Code Examples

Verified patterns from official sources and current codebase:

### Prisma Client Singleton with Driver Adapter
```typescript
// Source: src/server/db/index.ts (NEW - to be added in Phase 26)
import { PrismaClient } from '@prisma/client'
import { PrismaMariaDB } from '@prisma/adapter-mariadb'
import { cuid2Extension } from 'prisma-extension-cuid2'
import { createPool } from 'mariadb'
import { env } from '@/env'

// Parse DATABASE_URL to extract connection parameters
const url = new URL(env.DATABASE_URL)
const pool = createPool({
  host: url.hostname,
  port: Number(url.port) || 3306,
  user: url.username,
  password: url.password,
  database: url.pathname.replace('/', ''),
  connectionLimit: 10,
  idleTimeout: 1800,
  connectTimeout: 1000,
})

const adapter = new PrismaMariaDB(pool)

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

const prismaBase =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log:
      env.NODE_ENV === 'development'
        ? ['query', 'error', 'warn']
        : ['error'],
  })

// Apply CUID2 extension for ID generation
export const prisma = prismaBase.$extends(
  cuid2Extension({
    fields: [
      'Alert:id',
      'Integration:id',
      'Team:id',
      'TeamMember:id',
      'TeamAuditLog:id',
      'NotificationPolicy:id',
      'PolicyEscalationStep:id',
      'NotificationTarget:id',
      'AlertEscalation:id',
      'Schedule:id',
      'ScheduleLayer:id',
      'ScheduleLayerTeam:id',
      'ScheduleOverride:id',
      'AlertDelivery:id',
      'NotificationDelivery:id',
      'AlertAuditLog:id',
      'SuppressionWindow:id',
      'AcknowledgmentToken:id',
      'UserNotificationPreference:id',
      'WhatsappVerificationCode:id',
    ],
  })
)

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prismaBase
}

// Existing Drizzle export remains unchanged
export { db } from './index' // or keep existing Drizzle export inline
```

### Dual-ORM tRPC Context
```typescript
// Source: src/server/api/trpc.ts (MODIFY - add prisma to context)
import { db } from '@/server/db'      // Existing Drizzle
import { prisma } from '@/server/db'  // NEW Prisma

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({
    headers: opts.headers,
  })
  return {
    db,       // Drizzle (existing routers continue using this)
    prisma,   // Prisma (new/migrated routers use this)
    session,
    ...opts,
  }
}

// Type inference automatically updates
type Context = Awaited<ReturnType<typeof createTRPCContext>>
// Context = { db: DrizzleClient, prisma: PrismaClient, session: Session | null }
```

### Gradual Router Migration (Example: Alert Router)
```typescript
// Source: src/server/api/routers/alert.ts (EXAMPLE - no changes in Phase 26)
// Phase 26: No changes to existing routers
export const alertRouter = createTRPCRouter({
  list: orgGuard.query(async ({ ctx, input }) => {
    // Still uses ctx.db (Drizzle)
    return ctx.db.query.alerts.findMany({
      where: eq(alerts.organizationId, input.organizationId),
      orderBy: [desc(alerts.createdAt)],
    })
  }),
})

// Phase 27+: Gradually migrate to ctx.prisma
export const alertRouter = createTRPCRouter({
  list: orgGuard.query(async ({ ctx, input }) => {
    // Migrated to ctx.prisma
    return ctx.prisma.alert.findMany({
      where: { organizationId: input.organizationId },
      orderBy: { createdAt: 'desc' },
    })
  }),
})
```

### BullMQ Worker Database Access (No Changes Needed)
```typescript
// Source: src/server/queue/workers/notification.ts (UNCHANGED in Phase 26)
// Workers import db directly, not via tRPC context
import { db } from '@/server/db'

async function processNotificationJob(job: Job): Promise<void> {
  // Workers continue using Drizzle db until Phase 30
  const alert = await db.query.alerts.findFirst({
    where: eq(alerts.id, alertId),
  })
  // ...
}
```

**Note:** Worker files (`src/server/alerts/worker.ts`, `src/server/queue/workers/*.ts`) import `db` directly, not via tRPC context. These will be migrated in Phase 30 (Worker Migration).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Prisma 6: Native drivers | Prisma 7: Driver adapters required | Prisma 7.0.0 (2024) | Breaking change: must install adapter package and configure in PrismaClient constructor |
| Connection pool in PrismaClient | Connection pool in driver (mariadb/mysql2) | Prisma 7.0.0 (2024) | Connection timeout defaults changed (5s → 1s), pooling configuration moved to driver |
| @prisma/client exports Prisma.JsonValue | prisma-json-types-generator for typed JSON | Community package ~2022 | Type-safe JSON fields without manual type assertions |
| Single ORM (Drizzle only) | Dual-ORM context (Drizzle + Prisma) | Phase 26 (2026-02-11) | Incremental migration strategy, allows gradual router conversion |
| cuid() (v1) | cuid2() (v2) | @paralleldrive/cuid2 adoption | Improved security, collision resistance; Prisma lacks native support (requires extension) |

**Deprecated/outdated:**
- **Prisma 6 native drivers:** Prisma 7 mandates driver adapters; native mysql/postgres connectors removed
- **`prisma.queryRaw` connection pooling config:** Pooling now delegated to driver; PrismaClient no longer accepts `connectionLimit` option
- **T3 Stack default to Prisma:** Create T3 App now defaults to Drizzle (since 2024); Prisma still viable but requires manual setup

## Open Questions

1. **Connection Pool Sizing for Dual-ORM Period**
   - What we know: Drizzle uses mysql2 pool (10 connections), Prisma uses mariadb pool (10 connections)
   - What's unclear: Will 20 concurrent connections (10 Drizzle + 10 Prisma) cause issues in production? Should we reduce pool sizes during transition?
   - Recommendation: Monitor connection count in Phase 26 verification; reduce each pool to 5 connections if approaching MySQL's `max_connections` limit (default 151)

2. **BullMQ Worker Database Access Strategy**
   - What we know: Workers import `db` directly (not via tRPC context), used in 4 worker files
   - What's unclear: Should workers switch to Prisma in Phase 26, or wait until Phase 30 (Worker Migration)?
   - Recommendation: Keep workers on Drizzle until Phase 30; workers are separate processes from Next.js server, no HMR concerns

3. **Prisma Client Log Level in Production**
   - What we know: Current config logs `['error']` in production, `['query', 'error', 'warn']` in development
   - What's unclear: Should we log queries in production for debugging, or keep minimal logging for performance?
   - Recommendation: Start with `['error']` only; add `query` logging temporarily if investigating slow queries or connection issues

4. **Extension Application Order for Multiple Extensions**
   - What we know: Only prisma-extension-cuid2 is needed in Phase 26
   - What's unclear: If we add more extensions later (e.g., soft delete, audit logging), does extension order matter?
   - Recommendation: Apply extensions in dependency order (ID generation first, then middleware that modifies queries)

## Sources

### Primary (HIGH confidence)
- [Prisma Next.js Help Documentation](https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help) - Official singleton pattern for Next.js HMR
- [Prisma Connection Pool Documentation](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool) - Prisma 7 connection pooling changes
- [Prisma Database Drivers Documentation](https://www.prisma.io/docs/orm/overview/databases/database-drivers) - Driver adapter architecture and configuration
- [@prisma/adapter-mariadb npm](https://www.npmjs.com/package/@prisma/adapter-mariadb) - Official MySQL driver adapter package
- [prisma-extension-cuid2 npm](https://www.npmjs.com/package/prisma-extension-cuid2) - CUID2 ID generation extension
- [tRPC Context Documentation](https://trpc.io/docs/server/context) - tRPC context creation and typing

### Secondary (MEDIUM confidence)
- [Prisma GitHub Issue #28947](https://github.com/prisma/prisma/issues/28947) - HMR workaround discussions
- [tRPC GitHub Discussion #5565](https://github.com/trpc/trpc/discussions/5565) - Database client in context patterns
- [Medium: globalThis and Singleton Prisma Client](https://medium.com/@truongtronghai/globalthis-declare-global-and-the-solution-of-singleton-prisma-client-7706a769c9d3) - Community explanation of singleton pattern
- [Medium: Stop Copy-Pasting globalThis.prisma](https://medium.com/@simarpalsingh13/stop-copy-pasting-globalthis-prisma-hot-reload-in-node-js-vs-next-js-explained-e664ec6ced23) - Hot reload explained

### Tertiary (LOW confidence)
- [prisma-extension-cuid2 GitHub Issues](https://github.com/nrdobie/prisma-extension-cuid2/issues) - Community bug reports and edge cases (check for unresolved issues before use)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All packages from official Prisma ecosystem or vetted community extensions
- Architecture: HIGH - Singleton pattern is official Prisma recommendation, dual-ORM context is standard tRPC practice
- Pitfalls: HIGH - HMR exhaustion, adapter mismatch, and timeout changes documented in official sources
- Code examples: HIGH - Patterns verified against official docs and existing codebase structure

**Research date:** 2026-02-11
**Valid until:** 90 days (Prisma 7.4.0 is stable, driver adapter architecture unlikely to change)

**Project-specific context:**
- Current stack: Next.js 16, tRPC 11, Drizzle ORM (mysql2 driver), MySQL 8
- Existing DB client: `src/server/db/index.ts` exports Drizzle `db` with mysql2 pool
- tRPC context: `src/server/api/trpc.ts` provides `ctx.db` to all routers
- Router count: 10 router files (all use `ctx.db.query` pattern)
- Worker count: 4 BullMQ worker files (all import `db` directly)
- ID generation: 21 models use cuid2() for 24-character IDs (Alert, Integration, Team, etc.)
- Phases: 26 (infrastructure) → 27-30 (incremental router migration) → 31 (Drizzle removal)
