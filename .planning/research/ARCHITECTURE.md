# Architecture Research: Drizzle to Prisma Migration

**Domain:** ORM Migration (Drizzle → Prisma) in Next.js 16 + tRPC + MySQL app
**Researched:** 2026-02-11
**Confidence:** HIGH

## Standard Architecture

### System Overview: Current Drizzle Data Access Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                   App Layer (Next.js 16)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  tRPC Routers│  │  BullMQ      │  │  Better Auth │       │
│  │              │  │  Workers     │  │  Config      │       │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘       │
│         │                 │                 │               │
├─────────┴─────────────────┴─────────────────┴───────────────┤
│               Data Access Layer (Drizzle)                    │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  ctx.db (via tRPC context)                           │   │
│  │  import { db } from '@/server/db' (direct workers)   │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│            Database Client Layer                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  src/server/db/index.ts                              │   │
│  │  - Singleton pattern with globalThis cache          │   │
│  │  - Drizzle client: drizzle(conn, { schema })        │   │
│  │  - Schema imported from domain files                │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│              Schema Definition Layer                         │
│  ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐   │
│  │alerts  │ │teams   │ │policies│ │schedules││better  │   │
│  │.ts     │ │.ts     │ │.ts     │ │.ts      │ │-auth.ts│   │
│  └────────┘ └────────┘ └────────┘ └────────┘ └────────┘   │
│         src/server/db/schema/*.ts                            │
└─────────────────────────────────────────────────────────────┘
```

### System Overview: Target Prisma Data Access Pattern

```
┌─────────────────────────────────────────────────────────────┐
│                   App Layer (Next.js 16)                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │  tRPC Routers│  │  BullMQ      │  │  Better Auth │       │
│  │              │  │  Workers     │  │  Config      │       │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘       │
│         │                 │                 │               │
├─────────┴─────────────────┴─────────────────┴───────────────┤
│               Data Access Layer (Prisma)                     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  ctx.prisma (via tRPC context)                       │   │
│  │  import { prisma } from '@/server/db' (workers)      │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│            Database Client Layer                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  src/server/db.ts (NEW LOCATION)                     │   │
│  │  - Singleton pattern with globalThis cache          │   │
│  │  - PrismaClient instantiation                       │   │
│  │  - Export: prisma (default export)                  │   │
│  └──────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│              Schema Definition Layer                         │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  prisma/schema.prisma (single unified schema)        │   │
│  │  OR                                                   │   │
│  │  prisma/schema/*.prisma (multi-file if Prisma 6.7+)  │   │
│  │  - alerts.prisma                                     │   │
│  │  - teams.prisma                                      │   │
│  │  - policies.prisma                                   │   │
│  │  - schedules.prisma                                  │   │
│  │  - auth.prisma                                       │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Current (Drizzle) | Target (Prisma) |
|-----------|-------------------|-----------------|
| **Schema Files** | TypeScript files in `src/server/db/schema/*.ts` exporting table definitions and relations | Prisma Schema Language in `prisma/schema.prisma` (or multi-file with Prisma 6.7+) defining models |
| **Client Singleton** | `src/server/db/index.ts` exports `db` and `schema`, caches on `globalThis.conn` | `src/server/db.ts` exports `prisma`, caches on `globalThis.prisma` |
| **Type Generation** | Drizzle infers types from schema definitions at compile time | Prisma generates types via `prisma generate` → `node_modules/@prisma/client` |
| **tRPC Context** | `ctx.db` available in all procedures via `createTRPCContext` | `ctx.prisma` available in all procedures via modified `createTRPCContext` |
| **Workers** | Direct import: `import { db } from '@/server/db'` | Direct import: `import { prisma } from '@/server/db'` |
| **Better Auth** | Uses `drizzleAdapter(db, { provider: 'mysql', schema })` | Uses `prismaAdapter(prisma, { provider: 'mysql' })` |
| **E2E Tests** | `e2e/utils/db-helpers.ts` creates separate Drizzle instance | `e2e/utils/db-helpers.ts` creates separate Prisma instance |
| **Migrations** | Drizzle Kit: `pnpm db:generate` → `drizzle/*.sql` | Prisma Migrate: `prisma migrate dev` → `prisma/migrations/*/*.sql` |

## Recommended Project Structure

### Current Drizzle Structure
```
near-irm/
├── src/
│   ├── server/
│   │   ├── db/
│   │   │   ├── index.ts              # db + schema export
│   │   │   └── schema/
│   │   │       ├── alerts.ts         # Domain: alerts
│   │   │       ├── better-auth.ts    # Domain: auth (auto-gen)
│   │   │       ├── integrations.ts   # Domain: integrations
│   │   │       ├── notifications.ts  # Domain: notifications
│   │   │       ├── policies.ts       # Domain: policies
│   │   │       ├── preferences.ts    # Domain: preferences
│   │   │       ├── schedules.ts      # Domain: schedules
│   │   │       ├── teams.ts          # Domain: teams
│   │   │       └── tokens.ts         # Domain: tokens
│   │   ├── api/
│   │   │   └── trpc.ts               # createTRPCContext returns { db }
│   │   ├── better-auth/
│   │   │   └── config.ts             # drizzleAdapter(db, ...)
│   │   ├── alerts/
│   │   │   └── worker.ts             # import { db } from '@/server/db'
│   │   └── queue/
│   │       └── workers/              # import { db } from '@/server/db'
│   └── lib/
│       └── schemas/                  # Shared Zod schemas (input validation)
├── e2e/
│   └── utils/
│       ├── db-helpers.ts             # Creates Drizzle instance
│       └── cleanup.ts                # Uses Drizzle queries
├── drizzle/                          # Generated migrations
└── drizzle.config.ts                 # Drizzle Kit config
```

### Target Prisma Structure
```
near-irm/
├── prisma/
│   ├── schema.prisma                 # Unified schema (OPTION 1)
│   │   OR
│   ├── schema/                       # Multi-file schema (OPTION 2, Prisma 6.7+)
│   │   ├── alerts.prisma
│   │   ├── auth.prisma
│   │   ├── integrations.prisma
│   │   ├── notifications.prisma
│   │   ├── policies.prisma
│   │   ├── preferences.prisma
│   │   ├── schedules.prisma
│   │   ├── teams.prisma
│   │   └── tokens.prisma
│   └── migrations/                   # Generated migration folders
│       ├── 20260211000000_baseline/  # Initial baseline migration
│       │   └── migration.sql
│       └── 20260212000000_*/         # Subsequent migrations
│           └── migration.sql
├── src/
│   ├── server/
│   │   ├── db.ts                     # NEW: Prisma client singleton
│   │   ├── api/
│   │   │   └── trpc.ts               # MODIFIED: createTRPCContext returns { prisma }
│   │   ├── better-auth/
│   │   │   └── config.ts             # MODIFIED: prismaAdapter(prisma, ...)
│   │   ├── alerts/
│   │   │   └── worker.ts             # MODIFIED: import { prisma } from '@/server/db'
│   │   └── queue/
│   │       └── workers/              # MODIFIED: import { prisma } from '@/server/db'
│   └── lib/
│       └── schemas/                  # UNCHANGED: Shared Zod schemas
├── e2e/
│   └── utils/
│       ├── db-helpers.ts             # MODIFIED: Creates Prisma instance
│       └── cleanup.ts                # MODIFIED: Uses Prisma queries
└── node_modules/
    └── @prisma/client/               # Generated Prisma Client + types
```

### Structure Rationale

**Schema Location:**
- **Prisma convention:** Root-level `prisma/` folder (not nested in `src/`)
- **Multi-file support:** Prisma 6.7+ allows `prisma/schema/*.prisma` for domain separation
- **Type generation:** `prisma generate` outputs to `node_modules/@prisma/client` by default (can customize with `output` in generator)

**Client Location:**
- **Drizzle:** `src/server/db/index.ts` (nested under server/db/)
- **Prisma:** `src/server/db.ts` (flatter structure, common T3 pattern)
- **Rationale:** Prisma client is simpler (no schema bundling), flatter import path

**Type Usage:**
- **Drizzle:** Import from schema files: `import type { Alert } from '@/server/db/schema/alerts'`
- **Prisma:** Import from generated client: `import type { Alert } from '@prisma/client'` or `import { Prisma } from '@prisma/client'`

## Architectural Patterns

### Pattern 1: Prisma Client Singleton (Next.js Dev HMR Safe)

**What:** Prevent multiple Prisma Client instances in Next.js dev mode hot reloading

**When to use:** Always in Next.js projects using Prisma

**Trade-offs:**
- **Pro:** Avoids "Too many Prisma Clients" error, prevents connection pool exhaustion
- **Pro:** Production builds remain efficient (no caching overhead)
- **Con:** Requires `globalThis` type augmentation (TypeScript ceremony)

**Example:**
```typescript
// src/server/db.ts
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

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**Source:** [Prisma Client Instantiation Best Practices](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/instantiate-prisma-client)

### Pattern 2: tRPC Context Integration

**What:** Pass Prisma client through tRPC context for type-safe database access in procedures

**When to use:** All tRPC-based architectures with Prisma

**Trade-offs:**
- **Pro:** Single source of truth for database client
- **Pro:** Middleware can intercept/log queries
- **Con:** Slight indirection (but negligible)

**Example:**
```typescript
// src/server/api/trpc.ts (BEFORE - Drizzle)
import { db } from '@/server/db'

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({ headers: opts.headers })
  return {
    db,  // Drizzle client
    session,
    ...opts,
  }
}

// src/server/api/trpc.ts (AFTER - Prisma)
import { prisma } from '@/server/db'

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({ headers: opts.headers })
  return {
    prisma,  // Prisma client
    session,
    ...opts,
  }
}

// Usage in routers (BEFORE)
const alerts = await ctx.db.query.alerts.findMany({
  where: eq(alerts.organizationId, input.organizationId)
})

// Usage in routers (AFTER)
const alerts = await ctx.prisma.alert.findMany({
  where: { organizationId: input.organizationId }
})
```

**Sources:**
- [tRPC + Prisma Integration Guide](https://codevoweb.com/setup-trpc-api-server-client-with-nextjs-and-prisma/)
- [tRPC Examples Next Prisma Starter](https://github.com/trpc/examples-next-prisma-starter)

### Pattern 3: Multi-File Schema Organization (Prisma 6.7+)

**What:** Split Prisma schema into domain-based files (like Drizzle's current structure)

**When to use:** Large projects with 10+ models, clear domain boundaries

**Trade-offs:**
- **Pro:** Maintains existing domain separation (alerts, teams, policies, etc.)
- **Pro:** Easier to review changes in PR (smaller diffs)
- **Pro:** Better cognitive load (work in one domain at a time)
- **Con:** Requires Prisma 6.7+ (GA since June 2025)
- **Con:** Relationships across files require careful organization

**Example:**
```prisma
// prisma/schema/base.prisma (datasource + generator only)
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// prisma/schema/alerts.prisma
model Alert {
  id              String    @id @default(cuid())
  organizationId  String
  integrationId   String
  incidentKey     String    @db.VarChar(64)
  alertname       String    @db.VarChar(255)
  severity        AlertSeverity
  state           AlertState @default(firing)
  labels          Json
  annotations     Json?
  source          String    @db.VarChar(50)
  rawPayload      Json?
  occurrenceCount Int       @default(1)
  firstSeenAt     DateTime  @default(now()) @db.Timestamp(3)
  lastSeenAt      DateTime  @default(now()) @db.Timestamp(3)
  acknowledgedAt  DateTime? @db.Timestamp(3)
  acknowledgedBy  String?   @db.VarChar(36)
  resolvedAt      DateTime? @db.Timestamp(3)
  createdAt       DateTime  @default(now()) @db.Timestamp(3)
  updatedAt       DateTime? @updatedAt @db.Timestamp(3)

  // Relations
  organization       Organization     @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  integration        Integration      @relation(fields: [integrationId], references: [id], onDelete: Cascade)
  acknowledgedByUser User?            @relation(fields: [acknowledgedBy], references: [id])
  escalations        AlertEscalation[]
  auditLogs          AlertAuditLog[]

  @@index([organizationId])
  @@index([severity])
  @@index([integrationId])
  @@index([incidentKey])
  @@index([state])
  @@index([lastSeenAt])
  @@map("alert")
}

enum AlertSeverity {
  critical
  high
  medium
  low
  info
}

enum AlertState {
  firing
  acknowledged
  resolved
}
```

**Source:** [Prisma Multi-File Schema Support](https://www.prisma.io/blog/organize-your-prisma-schema-with-multi-file-support)

### Pattern 4: Database Baselining for Existing Schemas

**What:** Initialize Prisma Migrate for a database that already has tables (created by Drizzle)

**When to use:** Migrating from another ORM to Prisma with production data

**Trade-offs:**
- **Pro:** Preserves existing data, no downtime
- **Pro:** Creates migration history starting point
- **Con:** Requires manual verification of introspected schema
- **Con:** Initial migration is "no-op" (already applied)

**Example:**
```bash
# Step 1: Install Prisma
pnpm add prisma @prisma/client
pnpm add -D @prisma/adapter-mysql

# Step 2: Initialize Prisma
npx prisma init

# Step 3: Introspect existing database
npx prisma db pull

# Step 4: Review generated schema.prisma
# - Verify all tables are present
# - Check relations are correct
# - Add missing indexes if needed

# Step 5: Create baseline migration
mkdir -p prisma/migrations/20260211000000_baseline
npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel prisma/schema.prisma \
  --script > prisma/migrations/20260211000000_baseline/migration.sql

# Step 6: Mark migration as applied (no actual DB changes)
npx prisma migrate resolve --applied 20260211000000_baseline

# Step 7: Generate Prisma Client
npx prisma generate

# Future migrations use:
npx prisma migrate dev --name <description>
```

**Sources:**
- [Prisma Baselining Documentation](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining)
- [Migrate from Drizzle to Prisma](https://www.prisma.io/docs/guides/migrate-from-drizzle)
- [Add Prisma to Existing MySQL Project](https://www.prisma.io/docs/getting-started/prisma-orm/add-to-existing-project/mysql)

### Pattern 5: Type-Safe Prisma Queries with Relations

**What:** Use Prisma's `include` and `select` with TypeScript inference for complex queries

**When to use:** Replacing Drizzle's relational queries with nested data fetching

**Trade-offs:**
- **Pro:** Type-safe nested queries without manual joins
- **Pro:** `Prisma.ModelGetPayload` generates exact return types
- **Con:** Different syntax from Drizzle (learning curve)

**Example:**
```typescript
// BEFORE (Drizzle relational query)
const alert = await ctx.db.query.alerts.findFirst({
  where: (alert, { and, eq }) =>
    and(
      eq(alert.id, input.id),
      eq(alert.organizationId, input.organizationId)
    ),
  with: {
    escalations: {
      with: {
        policy: {
          with: {
            escalationSteps: {
              with: {
                targetSchedule: true
              }
            }
          }
        }
      }
    }
  }
})

// AFTER (Prisma nested query)
const alert = await ctx.prisma.alert.findFirst({
  where: {
    id: input.id,
    organizationId: input.organizationId
  },
  include: {
    escalations: {
      include: {
        policy: {
          include: {
            escalationSteps: {
              include: {
                targetSchedule: true
              }
            }
          }
        }
      }
    }
  }
})

// Type extraction for complex queries
type AlertWithEscalations = Prisma.AlertGetPayload<{
  include: {
    escalations: {
      include: {
        policy: {
          include: {
            escalationSteps: {
              include: { targetSchedule: true }
            }
          }
        }
      }
    }
  }
}>
```

**Sources:**
- [Prisma Client Type Safety](https://www.prisma.io/docs/orm/prisma-client/type-safety)
- [Prisma GetPayload Utility](https://www.codu.co/articles/how-to-get-specific-types-from-the-prisma-client-with-relations-e1lkvejy)

## Data Flow Changes

### Request Flow: tRPC Procedures

**BEFORE (Drizzle):**
```
Client Request
    ↓
Next.js API Route Handler (/api/trpc/[trpc])
    ↓
createTRPCContext({ headers }) → { db, session }
    ↓
tRPC Router Procedure
    ↓
ctx.db.query.alerts.findMany(...)
    ↓
MySQL Database
    ↓
Response (typed by Drizzle schema)
```

**AFTER (Prisma):**
```
Client Request
    ↓
Next.js API Route Handler (/api/trpc/[trpc])
    ↓
createTRPCContext({ headers }) → { prisma, session }
    ↓
tRPC Router Procedure
    ↓
ctx.prisma.alert.findMany(...)
    ↓
MySQL Database
    ↓
Response (typed by @prisma/client)
```

**Changes:**
- Context field: `ctx.db` → `ctx.prisma`
- Query API: `ctx.db.query.alerts.findMany()` → `ctx.prisma.alert.findMany()`
- Type imports: `import type { Alert } from '@/server/db/schema/alerts'` → `import type { Alert } from '@prisma/client'`

### Request Flow: BullMQ Workers

**BEFORE (Drizzle):**
```
Alert Webhook
    ↓
alertIngestionQueue.add(jobData)
    ↓
BullMQ Worker (src/server/alerts/worker.ts)
    ↓
import { db } from '@/server/db'
    ↓
db.query.integrations.findFirst(...)
    ↓
MySQL Database
```

**AFTER (Prisma):**
```
Alert Webhook
    ↓
alertIngestionQueue.add(jobData)
    ↓
BullMQ Worker (src/server/alerts/worker.ts)
    ↓
import { prisma } from '@/server/db'
    ↓
prisma.integration.findFirst(...)
    ↓
MySQL Database
```

**Changes:**
- Import: `db` → `prisma`
- Query API: `db.query.integrations.findFirst()` → `prisma.integration.findFirst()`

### Request Flow: Better Auth

**BEFORE (Drizzle):**
```
Better Auth API Call
    ↓
betterAuth({ database: drizzleAdapter(db, { provider: 'mysql', schema }) })
    ↓
Drizzle queries to better-auth tables
    ↓
MySQL Database
```

**AFTER (Prisma):**
```
Better Auth API Call
    ↓
betterAuth({ database: prismaAdapter(prisma, { provider: 'mysql' }) })
    ↓
Prisma queries to auth models
    ↓
MySQL Database
```

**Changes:**
- Adapter: `drizzleAdapter` → `prismaAdapter`
- No schema parameter needed (Prisma Client already knows schema)
- Import: `import { prismaAdapter } from 'better-auth/adapters/prisma'`

**Source:** [Better Auth Prisma Adapter](https://www.better-auth.com/docs/adapters/prisma)

### Request Flow: E2E Tests

**BEFORE (Drizzle):**
```
E2E Test Setup (e2e/setup/global-setup.ts)
    ↓
pnpm db:push
    ↓
cleanupTestData()
    ↓
getTestDb()
    ↓
db.delete().from(alerts).where(...)
    ↓
Test Execution
```

**AFTER (Prisma):**
```
E2E Test Setup (e2e/setup/global-setup.ts)
    ↓
npx prisma migrate deploy
    ↓
cleanupTestData()
    ↓
getTestPrisma()
    ↓
prisma.alert.deleteMany({ where: ... })
    ↓
Test Execution
```

**Changes:**
- Schema sync: `db:push` → `prisma migrate deploy`
- Helper function: `getTestDb()` → `getTestPrisma()`
- Delete API: `db.delete().from(alerts)` → `prisma.alert.deleteMany()`

## Integration Points (6 Critical Paths)

### Integration Point 1: tRPC Context

**Current Implementation:**
```typescript
// src/server/api/trpc.ts
import { db } from '@/server/db'

export const createTRPCContext = async (opts: { headers: Headers }) => {
  return { db, session, ...opts }
}
```

**Required Changes:**
```typescript
// src/server/api/trpc.ts
import { prisma } from '@/server/db'

export const createTRPCContext = async (opts: { headers: Headers }) => {
  return { prisma, session, ...opts }
}
```

**Files Modified:**
- `src/server/api/trpc.ts`

**Downstream Impact:**
- All tRPC routers (10 files) must update `ctx.db` → `ctx.prisma`
- All query syntax changes (Drizzle → Prisma)

### Integration Point 2: BullMQ Workers

**Current Implementation:**
```typescript
import { db } from '@/server/db'
const integration = await db.query.integrations.findFirst(...)
```

**Required Changes:**
```typescript
import { prisma } from '@/server/db'
const integration = await prisma.integration.findFirst(...)
```

**Files Modified:**
- `src/server/alerts/worker.ts`
- `src/server/alerts/acknowledge.ts`
- `src/server/alerts/resolve.ts`
- `src/server/alerts/audit.ts`
- `src/server/queue/workers/*.ts`

### Integration Point 3: Better Auth Configuration

**Current Implementation:**
```typescript
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '@/server/db'

database: drizzleAdapter(db, { provider: 'mysql', schema })
```

**Required Changes:**
```typescript
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { prisma } from '@/server/db'

database: prismaAdapter(prisma, { provider: 'mysql' })
```

**Files Modified:**
- `src/server/better-auth/config.ts`

### Integration Point 4: E2E Test Database Helpers

**Current Implementation:**
```typescript
import { drizzle } from 'drizzle-orm/mysql2'
export async function getTestDb() {
  return drizzle(pool, { schema: { ...allSchemas } })
}
```

**Required Changes:**
```typescript
import { PrismaClient } from '@prisma/client'
export function getTestPrisma() {
  return new PrismaClient({ datasourceUrl: getDatabaseUrl() })
}
```

**Files Modified:**
- `e2e/utils/db-helpers.ts`
- `e2e/utils/cleanup.ts`
- `e2e/factories/*.ts`
- `e2e/setup/global-setup.ts`

### Integration Point 5: Schema Definition & Migrations

**Current:**
```
drizzle.config.ts → pnpm db:generate → drizzle/*.sql
```

**Target:**
```
prisma/schema.prisma → npx prisma migrate dev → prisma/migrations/*/migration.sql
```

**Files Created:**
- `prisma/schema.prisma`
- `prisma/migrations/20260211000000_baseline/migration.sql`

**Files Deleted:**
- `drizzle.config.ts`
- `src/server/db/schema/*.ts` (9 files)
- `drizzle/` folder

### Integration Point 6: Type Imports Across Codebase

**Current:**
```typescript
import type { Alert } from '@/server/db/schema/alerts'
```

**Target:**
```typescript
import type { Alert } from '@prisma/client'
import { Prisma } from '@prisma/client'
```

**Files Modified:** ~50 files (routers, workers, components, E2E)

## Migration Sequence (Build Order)

### Phase 1: Schema Translation
1. Install Prisma dependencies
2. Initialize Prisma: `npx prisma init`
3. Introspect database: `npx prisma db pull`
4. Review/fix generated schema
5. Create baseline migration
6. Generate Prisma Client

### Phase 2: Client Instantiation
1. Create `src/server/db.ts` with singleton
2. Test Prisma client works

### Phase 3: tRPC Context
1. Add `prisma` to context (dual mode: keep `db`)
2. Type check

### Phase 4: Incremental Router Migration
Migrate routers one by one (simplest → most complex):
1. Preferences Router
2. Integrations Router
3. Teams Router
4. Schedules Router
5. Policies Router
6. Alert Router
7. Delivery Router
8. Billing Router
9. Target Router
10. Org Guard Utility

### Phase 5: Workers & Background Jobs
1. Alert Worker
2. Alert Utilities (acknowledge, resolve, audit)
3. Notification Worker
4. Escalation Worker
5. Resolution Worker

### Phase 6: Better Auth Adapter
1. Update `src/server/better-auth/config.ts`
2. Test all auth flows immediately

### Phase 7: E2E Test Infrastructure
1. Database Helper
2. Cleanup Utility
3. Factories
4. Global Setup

### Phase 8: Cleanup & Remove Drizzle
1. Verify all imports removed
2. Delete Drizzle files
3. Update package.json scripts
4. Remove dependencies
5. Run full test suite

### Phase 9: Documentation & Onboarding
1. Update CLAUDE.md
2. Add migration guide

## Anti-Patterns

### Anti-Pattern 1: Running Migrations in Development Without Naming
**Fix:** Always name migrations: `npx prisma migrate dev --name add_feature`

### Anti-Pattern 2: Using `db push` in Production
**Fix:** Use `prisma migrate dev` (dev) and `prisma migrate deploy` (production)

### Anti-Pattern 3: Multiple Prisma Client Instances
**Fix:** Use singleton pattern

### Anti-Pattern 4: Not Baselining When Migrating
**Fix:** Use baselining workflow (see Pattern 4)

### Anti-Pattern 5: Over-Fetching with `include`
**Fix:** Use `select` to fetch only needed fields

### Anti-Pattern 6: Not Using Transactions
**Fix:** Use `prisma.$transaction()` for multi-step operations

## Scaling Considerations

| Scale | Considerations | Actions |
|-------|----------------|---------|
| 0-10K alerts/day | Default config sufficient | Use singleton pattern |
| 10K-100K alerts/day | Connection pool tuning | Configure `connection_limit`, read replicas |
| 100K+ alerts/day | Pooling layer needed | Use Prisma Accelerate or PgBouncer |

## Sources

### Official Documentation
- [Prisma Client Instantiation Best Practices](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/instantiate-prisma-client)
- [Prisma Next.js Integration Guide](https://www.prisma.io/docs/orm/more/help-and-troubleshooting/nextjs-help)
- [Prisma Migrate Baselining](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining)
- [Migrate from Drizzle to Prisma](https://www.prisma.io/docs/guides/migrate-from-drizzle)
- [Prisma Multi-File Schema Support](https://www.prisma.io/blog/organize-your-prisma-schema-with-multi-file-support)
- [Prisma Schema Introspection](https://www.prisma.io/docs/orm/prisma-schema/introspection)
- [Better Auth Prisma Adapter](https://www.better-auth.com/docs/adapters/prisma)
- [Prisma Client Type Safety](https://www.prisma.io/docs/orm/prisma-client/type-safety)

### Community Resources
- [tRPC + Prisma Integration Tutorial](https://codevoweb.com/setup-trpc-api-server-client-with-nextjs-and-prisma/)
- [tRPC Examples Next Prisma Starter](https://github.com/trpc/examples-next-prisma-starter)
- [Next.js Prisma Project Structure Best Practices](https://medium.com/@maaloulyralph/structuring-and-organizing-next-js-and-prisma-projects-best-practices-and-tips-4e1c76431317)
- [Prisma GetPayload Utility Guide](https://www.codu.co/articles/how-to-get-specific-types-from-the-prisma-client-with-relations-e1lkvejy)

---
*Architecture research for: Drizzle to Prisma Migration in NEAR IRM*
*Researched: 2026-02-11*
*Confidence: HIGH*
