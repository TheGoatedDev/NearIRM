# Phase 27: Router Migration - Research

**Researched:** 2026-02-11
**Domain:** tRPC router migration from Drizzle ORM to Prisma Client
**Confidence:** HIGH

## Summary

Phase 27 migrates all tRPC routers from Drizzle ORM query API to Prisma Client. The codebase has 10 routers with ~80 `ctx.db.query.*` calls, extensive use of Drizzle's `with:` relation loading, transaction patterns in 3 routers, and conditional/idempotent updates in alert operations. Prisma Client is already initialized in context (Phase 26) with proper MariaDB adapter and cuid2 extension. Migration is mechanical but requires attention to type inference, relation patterns, and transaction semantics.

**Primary recommendation:** Migrate router-by-router incrementally, starting with simple routers (delivery, integrations) before complex multi-relation routers (alert, policies). Preserve E2E test behavior as regression validation.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @prisma/client | 7.4.0 | Database query client | Official Prisma ORM client, type-safe generated types |
| prisma-extension-cuid2 | ^2.2.0 | Auto-generate CUID2 IDs | Maintains ID generation strategy from Phase 26 |
| @prisma/adapter-mariadb | ^7.4.0 | MySQL/MariaDB connection | Required for MySQL 8 compatibility |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Prisma.validator | Built-in | Create typed include/select objects | Extract reusable relation patterns |
| Prisma.$transaction | Built-in | Atomic operations | Multi-step updates requiring consistency |
| Prisma.UserGetPayload | Built-in | Infer return types from queries | Type-safe router return values |

**Installation:**
Already installed in Phase 26. No additional dependencies required.

## Architecture Patterns

### Current Drizzle Pattern (Before Migration)
```
src/server/api/routers/
├── alert.ts          # 12 ctx.db.query calls, nested relations
├── billing.ts        # 3 calls, subscription logic
├── delivery.ts       # 3 calls, simple relations
├── integrations.ts   # 6 calls, aggregations
├── org-guard.ts      # 2 calls, membership checks
├── policies.ts       # 18 calls, transactions, complex relations
├── preferences.ts    # 6 calls, upsert patterns
├── schedules.ts      # 19 calls, transactions, manual joins
├── target.ts         # 4 calls, simple CRUD
└── teams.ts          # 12 calls, transactions, aggregations
```

### Pattern 1: Simple Relation Loading (Drizzle → Prisma)
**What:** Convert Drizzle `with:` nested relations to Prisma `include`
**When to use:** Any query that loads related data

**Drizzle pattern:**
```typescript
// Source: alert.ts lines 26-48
return ctx.db.query.alerts.findFirst({
  where: (alert, { and, eq }) =>
    and(
      eq(alert.id, input.id),
      eq(alert.organizationId, input.organizationId),
    ),
  with: {
    escalations: {
      with: {
        policy: {
          with: {
            escalationSteps: {
              with: {
                targetSchedule: true,
              },
            },
          },
        },
      },
    },
  },
});
```

**Prisma equivalent:**
```typescript
return ctx.prisma.alert.findFirst({
  where: {
    id: input.id,
    organizationId: input.organizationId,
  },
  include: {
    escalations: {
      include: {
        policy: {
          include: {
            escalationSteps: {
              include: {
                targetSchedule: true,
              },
            },
          },
        },
      },
    },
  },
});
```

**Key differences:**
- Drizzle uses callback-style `where` with operators, Prisma uses object filters
- Drizzle `with:` becomes Prisma `include:`
- Prisma infers return types automatically (no manual type assertions needed)

### Pattern 2: Conditional Updates with updateMany (Idempotent Operations)
**What:** Update only records matching complex conditions (prevent double-acknowledgment)
**When to use:** State transitions that must be idempotent

**Current implementation (Drizzle in acknowledge.ts lines 162-170):**
```typescript
// Update only if NOT already acknowledged
await tx
  .update(alerts)
  .set({
    state: "acknowledged",
    acknowledgedAt: new Date(),
    acknowledgedBy: userId,
  })
  .where(eq(alerts.id, alertId));
```

**Prisma pattern with conditional update:**
```typescript
// Conditional update using updateMany with complex where
await tx.alert.updateMany({
  where: {
    id: alertId,
    state: { not: "acknowledged" }, // Only if not already acknowledged
  },
  data: {
    state: "acknowledged",
    acknowledgedAt: new Date(),
    acknowledgedBy: userId,
  },
});
```

**Why updateMany:** Prisma's `update()` throws if record not found, but `updateMany()` silently skips non-matching records, making it perfect for idempotent operations.

### Pattern 3: Transaction Patterns (Interactive Transactions)
**What:** Multi-step operations requiring atomicity
**When to use:** Create/update with audit logs, batch operations with rollback

**Drizzle pattern (teams.ts lines 214-245):**
```typescript
await ctx.db.transaction(async (tx) => {
  await tx.insert(teams).values({...});
  await tx.insert(teamMembers).values({...});
  await createAuditEntry(tx, teamId, "team_created", ctx.user.id);
});
```

**Prisma equivalent:**
```typescript
await ctx.prisma.$transaction(async (tx) => {
  await tx.team.create({ data: {...} });
  await tx.teamMember.create({ data: {...} });
  await tx.teamAuditLog.create({ data: {...} });
});
```

**Transaction callback differences:**
- Drizzle: `tx` is same type as `db`, full query builder
- Prisma: `tx` is full PrismaClient instance, all methods available
- Both support rollback on thrown errors

### Pattern 4: Aggregations and SQL Expressions
**What:** COUNT, SUM, complex calculations in SELECT
**When to use:** List views with counts, statistics

**Drizzle pattern (teams.ts lines 38-58):**
```typescript
const teamsList = await ctx.db
  .select({
    id: teams.id,
    name: teams.name,
    memberCount: sql<number>`count(${teamMembers.id})`,
  })
  .from(teams)
  .leftJoin(teamMembers, eq(teams.id, teamMembers.teamId))
  .where(and(
    eq(teams.organizationId, input.organizationId),
    eq(teams.isArchived, false),
  ))
  .groupBy(teams.id)
  .orderBy(desc(teams.createdAt));
```

**Prisma equivalent:**
```typescript
const teamsList = await ctx.prisma.team.findMany({
  where: {
    organizationId: input.organizationId,
    isArchived: false,
  },
  include: {
    _count: {
      select: { members: true },
    },
  },
  orderBy: { createdAt: 'desc' },
});

// Transform to match expected shape
return teamsList.map(team => ({
  id: team.id,
  name: team.name,
  memberCount: team._count.members,
  // ... other fields
}));
```

**Aggregation differences:**
- Drizzle: Manual SQL expressions with `sql<T>` tagged templates
- Prisma: Built-in `_count`, `_sum`, `_avg`, `_min`, `_max` aggregations
- Prisma may require post-processing to match existing return shapes

### Pattern 5: Partial Field Selection
**What:** Load only specific columns to reduce payload
**When to use:** Large JSON fields, performance-critical lists

**Drizzle pattern (alert.ts lines 193-199):**
```typescript
with: {
  actor: {
    columns: {
      id: true,
      name: true,
      email: true,
    },
  },
}
```

**Prisma equivalent:**
```typescript
include: {
  actor: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
}
```

**Selection rules:**
- Prisma: Cannot mix `select` and `include` at same level
- Prisma: `select` inside `include` works (like Drizzle `columns:` inside `with:`)
- Return types automatically inferred based on selection

### Anti-Patterns to Avoid
- **Mixing ctx.db and ctx.prisma in same transaction:** Use one ORM exclusively within transaction scope
- **Manual type casting for relation results:** Prisma infers types; avoid `as unknown as T`
- **Using update() for idempotent operations:** Use `updateMany()` with conditional where instead
- **Fetching before updating boolean toggles:** Prisma doesn't support in-place toggles; design around it

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Relation type inference | Manual `type AlertWithEscalations = ...` | `Prisma.AlertGetPayload<{include: ...}>` | Prisma generates types from queries |
| Conditional upserts | `findFirst()` + `if/else` + `create/update` | Prisma `upsert()` with `where`/`create`/`update` | Atomic, handles race conditions |
| Pagination with cursor | Manual offset/limit + bookmark tracking | Prisma `cursor` + `take` + `skip` | Type-safe cursor-based pagination |
| Date range queries | Manual timestamp comparisons | Prisma `gte`/`lte`/`gt`/`lt` date operators | Cleaner syntax, better type inference |

**Key insight:** Prisma Client generates types per-query based on `select`/`include` options, eliminating need for manual type definitions in most cases.

## Common Pitfalls

### Pitfall 1: Type Inference Changes After Migration
**What goes wrong:** Existing code expects Drizzle's inferred types, breaks after Prisma migration
**Why it happens:** Prisma generates different type shapes (e.g., Date objects vs strings)
**How to avoid:**
- Check E2E tests after each router migration
- Use `Prisma.validator` to extract reusable query patterns
- Review type errors in consumer code (frontend hooks)
**Warning signs:** TypeScript errors in `src/app` or `src/components` after router migration

### Pitfall 2: Transaction Context Type Mismatch
**What goes wrong:** Passing wrong `tx` type to helper functions expecting specific ORM
**Why it happens:** Helper functions may be typed for Drizzle `tx`, not compatible with Prisma `tx`
**How to avoid:**
- Update helper function signatures to accept Prisma tx: `tx: Omit<PrismaClient, '$transaction'>`
- Or create Prisma-specific helpers in parallel during migration
**Warning signs:** TypeScript error "Property 'query' does not exist on type 'PrismaClient'"

### Pitfall 3: Conditional Update Semantics
**What goes wrong:** Alert acknowledged twice because `update()` doesn't check conditions before updating
**Why it happens:** Prisma `update()` throws on NOT_FOUND but doesn't prevent duplicate updates
**How to avoid:** Use `updateMany()` with conditional `where` for idempotent operations
**Warning signs:** E2E tests show duplicate audit log entries or inconsistent state

### Pitfall 4: Aggregation Query Structure Differences
**What goes wrong:** Frontend expects `memberCount: number` but receives `_count: { members: number }`
**Why it happens:** Prisma's `_count` nesting differs from Drizzle's direct `sql<number>` result
**How to avoid:** Add transformation layer to match existing API contract
**Warning signs:** Frontend displays `[object Object]` instead of numbers

### Pitfall 5: Relation Load Strategy Performance
**What goes wrong:** N+1 queries in complex nested relations after migration
**Why it happens:** Prisma default strategy may differ from Drizzle's JOIN behavior
**How to avoid:**
- Use `relationLoadStrategy: 'join'` in PrismaClient config (MySQL 5.10.0+)
- Monitor query logs during migration
**Warning signs:** Increased database query count in dev logs

## Code Examples

Verified patterns from official sources:

### Using Prisma.validator for Reusable Patterns
```typescript
// Source: https://www.prisma.io/docs/orm/prisma-client/type-safety/operating-against-partial-structures-of-model-types

import { Prisma } from '@prisma/client';

// Define reusable query pattern
const alertWithEscalations = Prisma.validator<Prisma.AlertDefaultArgs>()({
  include: {
    escalations: {
      include: {
        policy: true,
      },
    },
  },
});

// Extract type from pattern
type AlertWithEscalations = Prisma.AlertGetPayload<typeof alertWithEscalations>;

// Use in router
export const alertRouter = createTRPCRouter({
  get: orgGuard.query(async ({ ctx, input }): Promise<AlertWithEscalations | null> => {
    return ctx.prisma.alert.findFirst({
      where: { id: input.id, organizationId: input.organizationId },
      ...alertWithEscalations, // Spread pattern
    });
  }),
});
```

### Interactive Transaction with Rollback
```typescript
// Source: https://www.prisma.io/docs/orm/prisma-client/queries/transactions

await ctx.prisma.$transaction(async (tx) => {
  // All operations atomic
  const team = await tx.team.create({
    data: { name: input.name, organizationId: input.organizationId },
  });

  await tx.teamMember.create({
    data: { teamId: team.id, userId: ctx.user.id, role: 'admin' },
  });

  await tx.teamAuditLog.create({
    data: { teamId: team.id, action: 'team_created', actorId: ctx.user.id },
  });

  // Throw to rollback entire transaction
  if (someCondition) {
    throw new Error('Validation failed');
  }
});
```

### Conditional Update with updateMany
```typescript
// Source: https://www.prisma.io/docs/orm/prisma-client/queries/crud

// Idempotent acknowledge - only updates if not already acknowledged
const result = await ctx.prisma.alert.updateMany({
  where: {
    id: alertId,
    state: { not: 'acknowledged' }, // Conditional filter
  },
  data: {
    state: 'acknowledged',
    acknowledgedAt: new Date(),
    acknowledgedBy: userId,
  },
});

// Check if any rows updated
if (result.count === 0) {
  // Already acknowledged or not found
  return { success: true, alreadyAcknowledged: true };
}
```

### Count Aggregation with Transformation
```typescript
// Source: https://www.prisma.io/docs/orm/prisma-client/queries/aggregation-grouping-summarizing

const teams = await ctx.prisma.team.findMany({
  where: { organizationId: input.organizationId },
  include: {
    _count: {
      select: { members: true },
    },
  },
});

// Transform to match existing API shape
return teams.map(team => ({
  id: team.id,
  name: team.name,
  memberCount: team._count.members, // Extract count from _count object
  createdAt: team.createdAt,
}));
```

## Router Migration Strategy

### Migration Order (Simple → Complex)
1. **delivery.ts** — 3 queries, simple relations with alert/target
2. **target.ts** — 4 queries, basic CRUD, no relations
3. **integrations.ts** — 6 queries, SQL aggregations need transformation
4. **preferences.ts** — 6 queries, upsert patterns
5. **billing.ts** — 3 queries, subscription checks in org-guard
6. **teams.ts** — 12 queries, 3 transactions, needs helper function updates
7. **schedules.ts** — 19 queries, manual joins become includes
8. **policies.ts** — 18 queries, complex validation logic
9. **alert.ts** — 12 queries, deeply nested relations (4 levels)
10. **org-guard.ts** — Last, used by all routers

### Per-Router Checklist
- [ ] Replace `ctx.db.query.*` with `ctx.prisma.*`
- [ ] Convert `where:` callbacks to object filters
- [ ] Convert `with:` to `include:` (or `select:` for partial fields)
- [ ] Update transaction callbacks (`ctx.db.transaction` → `ctx.prisma.$transaction`)
- [ ] Replace `sql<T>` aggregations with `_count`/`_sum`/etc.
- [ ] Add transformation layers for changed response shapes
- [ ] Run TypeScript check: `pnpm typecheck`
- [ ] Run affected E2E tests: `pnpm test:e2e -- <test-file>`
- [ ] Verify no `ctx.db` references remain in router

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Drizzle's `db.query.*` relational API | Prisma Client CRUD methods | Phase 27 | Type inference improves, query syntax changes |
| Manual relation JOINs with `leftJoin` | Declarative `include` relations | Phase 27 | Less boilerplate, better type safety |
| Drizzle `with:` + `columns:` | Prisma `include:` + `select:` | Phase 27 | Same capability, different syntax |
| `sql<T>` tagged templates for aggregations | Built-in `_count`, `_sum`, etc. | Phase 27 | Safer, no raw SQL in queries |
| Type inference from schema | Type inference from query shape | Phase 27 | More precise types per-query |

**Deprecated/outdated:**
- Drizzle relational query API in routers — replaced by Prisma Client (Phase 27)
- Direct `ctx.db` access in routers — replaced by `ctx.prisma` (Phase 27)
- Manual type definitions for query results — replaced by `Prisma.GetPayload<T>` (Phase 27)

## Open Questions

1. **Should we preserve ctx.db in context during migration?**
   - What we know: Phase 26 added `ctx.prisma`, `ctx.db` still exists
   - What's unclear: Whether to remove `ctx.db` immediately or keep for incremental migration
   - Recommendation: Keep `ctx.db` until ALL routers migrated (Phase 27 success criteria #6), then remove in cleanup step

2. **Do we need to update non-router Drizzle usage?**
   - What we know: `src/server/alerts/acknowledge.ts` and `resolve.ts` use `db.transaction`
   - What's unclear: Whether alert processing logic is in scope for Phase 27
   - Recommendation: Phase 27 scope is tRPC routers only; alert processing stays Drizzle until Phase 28

3. **How do we handle migration rollback if E2E tests fail?**
   - What we know: Phase 22 E2E tests validate dashboard CRUD behavior
   - What's unclear: Git strategy (per-router commits or one atomic commit)
   - Recommendation: Commit per router with success criteria validation, allows granular rollback

## Sources

### Primary (HIGH confidence)
- [Prisma Relation Queries Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/relation-queries) - Include/select patterns
- [Prisma Type Safety Documentation](https://www.prisma.io/docs/orm/prisma-client/type-safety) - Prisma.validator and GetPayload
- [Prisma Transaction Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) - Interactive transactions
- [Prisma Migration from Drizzle Guide](https://www.prisma.io/docs/guides/migrate-from-drizzle) - Official migration path
- Codebase: `/src/server/api/routers/*.ts` - Current Drizzle patterns analyzed

### Secondary (MEDIUM confidence)
- [Prisma CRUD Reference](https://www.prisma.io/docs/orm/prisma-client/queries/crud) - Update vs updateMany semantics
- [Prisma Aggregation Documentation](https://www.prisma.io/docs/orm/reference/prisma-client-reference) - _count, _sum patterns

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Prisma already installed and configured in Phase 26
- Architecture: HIGH - All 10 routers analyzed, patterns documented with line numbers
- Pitfalls: MEDIUM - Inferred from Drizzle→Prisma semantic differences and GitHub discussions
- Migration strategy: HIGH - Based on router complexity analysis and dependency order

**Research date:** 2026-02-11
**Valid until:** 2026-03-15 (30 days - stable domain, Prisma 7 released late 2025)
