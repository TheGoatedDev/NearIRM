---
phase: 28-worker-migration
plan: 02
subsystem: "alert-pipeline"
tags: ["prisma-migration", "transactions", "core-logic"]
dependency-graph:
  requires:
    - "28-01: Worker helper migrations (tokens, audit, fingerprint, normalize, deliveries, preferences, schedules)"
  provides:
    - "Prisma-based alert acknowledgment with atomic transactions"
    - "Prisma-based alert resolution with idempotent updateMany pattern"
    - "Prisma-based policy matching with first-match-wins evaluation"
    - "Prisma-based escalation engine with auto-ID generation"
  affects:
    - "28-03: Worker entry points (worker.ts) - now can consume Prisma pipeline helpers"
tech-stack:
  added:
    - "Prisma $transaction for atomic alert + escalation state changes"
    - "Prisma updateMany for idempotent conditional updates"
  patterns:
    - "typeof prisma for transaction client types (includes cuid2 extension)"
    - "Prisma create() returns ID - no manual createId()"
    - "Prisma object filters replace Drizzle and() + eq() patterns"
    - "Prisma orderBy: { field: 'asc' } replaces Drizzle asc(field)"
key-files:
  created: []
  modified:
    - path: "src/server/alerts/acknowledge.ts"
      changes:
        - "Replaced db.transaction with prisma.$transaction"
        - "Explicit typeof prisma for transaction parameter types"
        - "Prisma findFirst/update replace Drizzle query builder"
        - "Prisma include replaces Drizzle with pattern"
        - "Auto-generated IDs via alertAuditLog.create()"
    - path: "src/server/alerts/resolve.ts"
      changes:
        - "Replaced db.transaction with prisma.$transaction"
        - "Prisma updateMany for idempotent resolution (returns { count })"
        - "Replaced Drizzle conditional update with Prisma state: { not: 'resolved' }"
        - "Auto-generated IDs via alertAuditLog.create()"
    - path: "src/lib/policies/match.ts"
      changes:
        - "MatchedPolicy interface uses Prisma generated types"
        - "Prisma findMany with object filters (organizationId, isActive, isDefault)"
        - "Prisma orderBy: { position: 'asc' } replaces Drizzle asc()"
        - "Removed all Drizzle imports (and, asc, eq, schema imports)"
    - path: "src/lib/policies/escalation.ts"
      changes:
        - "Prisma create() for escalation record with auto-ID (removed manual createId)"
        - "All 14 DB operations migrated to Prisma"
        - "Fixed escalationTargetType field name (Prisma schema difference)"
        - "Prisma findFirst/update/updateMany replace Drizzle patterns"
        - "Prisma teamMember/notificationTarget/alertEscalation queries"
        - "Auto-generated IDs for alertAuditLog entries"
decisions:
  - "Use typeof prisma for transaction client types to include cuid2 extension methods"
  - "Use Prisma updateMany for idempotent resolution - returns cleanly typed { count: number }"
  - "Use escalationTargetType field name (Prisma schema differs from Drizzle's targetType)"
  - "Maintain identical external APIs - no breaking changes to consumers"
metrics:
  duration: 326s
  completed: 2026-02-12
---

# Phase 28 Plan 02: Core Alert Pipeline Migration Summary

**One-liner:** Migrated 4 core alert pipeline files (acknowledge, resolve, match, escalation) to Prisma with complex transactions, idempotent patterns, and auto-ID generation.

## Overview

Successfully migrated the core business logic layer of the alert processing pipeline from Drizzle to Prisma. This plan targeted the 4 critical files that sit between the leaf helpers (Plan 28-01) and the worker entry points (Plan 28-03).

**Scope:** 4 files, ~26 DB operations across acknowledgment flows, resolution logic, policy matching, and the escalation engine.

## What Was Accomplished

### Task 1: acknowledge.ts and resolve.ts Migration
- **acknowledge.ts** (~8 DB operations across 2 transaction flows):
  - Replaced `db.transaction` with `prisma.$transaction` for atomic alert + escalation state changes
  - Added explicit `typeof prisma` for transaction client types (includes cuid2 extension)
  - Converted `scheduleReEscalation()` policy lookup to Prisma
  - Converted `acknowledgeAlert()` transaction: findFirst, update, create patterns
  - Converted `acknowledgeAlertByToken()` transaction with same patterns
  - Post-transaction escalation lookup uses `include: { alert: true }` (replaces Drizzle `with`)
  - Auto-generated IDs via `alertAuditLog.create()` (removed manual `createId`)

- **resolve.ts** (~4 DB operations):
  - Replaced `db.transaction` with `prisma.$transaction` for idempotent resolution
  - **Critical pattern:** Used `prisma.alert.updateMany()` for conditional update - returns cleanly typed `{ count: number }` instead of Drizzle's `rowsAffected` cast
  - Idempotent check: `if (result.count === 0)` - cleaner than Drizzle's type assertion
  - Converted `scheduleAutoResolution()` policy lookup to Prisma
  - Auto-generated IDs via `alertAuditLog.create()`

### Task 2: match.ts and escalation.ts Migration
- **match.ts** (~4 DB operations):
  - Updated `MatchedPolicy` interface to use Prisma generated types (`NotificationPolicy`, `PolicyEscalationStep[]`)
  - Converted policy queries to Prisma object filters: `{ organizationId, isActive, isDefault }`
  - Replaced Drizzle `orderBy: asc(field)` with Prisma `orderBy: { position: 'asc' }`
  - Maintained first-match-wins evaluation logic with zero behavioral changes

- **escalation.ts** (~14 DB operations - most complex file):
  - `startEscalation()`: Use `prisma.alertEscalation.create()` with auto-ID (removed manual `createId()`)
  - `executeEscalationStep()`: 7 operations converted
    - Escalation status check via `findFirst`
    - Step loading via `findFirst` with compound where
    - Mark exhausted via `update`
    - Update escalation record via `update`
    - Next step check via `findFirst`
  - `resolveEscalationTarget()`: 3 team/target lookups converted
    - **Field name fix:** `escalationTargetType` (not `targetType`) - Prisma schema difference
    - Prisma `teamMember.findMany()` replaces Drizzle query (2 occurrences)
    - Prisma `notificationTarget.findFirst()` replaces Drizzle query
  - `stopEscalation()`: Escalation lookup via `findFirst`
  - `executeReEscalation()`: 5 operations converted
    - Alert state check via `findFirst`
    - Escalation status check via `findFirst`
    - 3 audit log entries via `create()` with auto-IDs
    - Policy lookup via `findFirst`
    - Mark exhausted via `update`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed escalationTargetType field name**
- **Found during:** Task 2, executeEscalationStep migration
- **Issue:** Plan specified `step.targetType` but Prisma schema uses `escalationTargetType` field name (different from Drizzle's schema)
- **Fix:** Updated all 5 occurrences in escalation.ts to use `step.escalationTargetType`
- **Files modified:** `src/lib/policies/escalation.ts`
- **Commit:** c83f898

**2. [Rule 2 - Missing] Added explicit transaction client types**
- **Found during:** Task 1, typecheck after acknowledge.ts migration
- **Issue:** TypeScript errors - transaction parameters had implicit `any` type
- **Fix:** Added explicit `tx: typeof prisma` and `result: TransactionResult/ResolveResult` types
- **Rationale:** Follows Plan 28-01 pattern - `typeof prisma` includes cuid2 extension methods
- **Files modified:** `src/server/alerts/acknowledge.ts`, `src/server/alerts/resolve.ts`
- **Commit:** c1178cf

## Key Technical Decisions

1. **Transaction client typing:** Use `typeof prisma` (not `PrismaClient` base type) to include cuid2 extension methods. Follows Plan 28-01 decision.

2. **Idempotent resolution pattern:** Prisma's `updateMany()` returns cleanly typed `{ count: number }` - no need for Drizzle's `(result as unknown as { rowsAffected: number })` type assertion.

3. **Field name mapping:** Prisma schema uses `escalationTargetType` while Drizzle used `targetType`. This is a schema-level difference, not a migration artifact.

4. **API stability:** All 4 files maintain identical external APIs. No breaking changes to consumers (workers, routers, etc.).

## Migration Patterns Used

**Transaction pattern:**
```typescript
// Before (Drizzle)
await db.transaction(async (tx) => { ... })

// After (Prisma)
await prisma.$transaction(async (tx: typeof prisma) => { ... })
```

**Idempotent update pattern:**
```typescript
// Before (Drizzle)
const result = await tx.update(alerts)
  .set({ state: "resolved" })
  .where(and(eq(alerts.id, alertId), ne(alerts.state, "resolved")));
const rowsAffected = (result as unknown as { rowsAffected: number }).rowsAffected ?? 0;

// After (Prisma)
const result = await tx.alert.updateMany({
  where: { id: alertId, state: { not: "resolved" } },
  data: { state: "resolved", resolvedAt: new Date() },
});
// result.count is cleanly typed - no assertion needed
```

**Object filter pattern:**
```typescript
// Before (Drizzle)
await db.query.notificationPolicies.findMany({
  where: and(
    eq(notificationPolicies.organizationId, organizationId),
    eq(notificationPolicies.isActive, true),
    eq(notificationPolicies.isDefault, false)
  ),
  orderBy: asc(notificationPolicies.position)
})

// After (Prisma)
await prisma.notificationPolicy.findMany({
  where: {
    organizationId,
    isActive: true,
    isDefault: false
  },
  orderBy: { position: 'asc' }
})
```

**Auto-ID generation:**
```typescript
// Before (Drizzle)
await tx.insert(alertAuditLog).values({
  id: createId(),
  alertId,
  action: "acknowledged",
  actorId: userId,
  metadata: JSON.stringify({ method: "user_action" })
})

// After (Prisma)
await tx.alertAuditLog.create({
  data: {
    alertId,
    action: "acknowledged",
    actorId: userId,
    metadata: JSON.stringify({ method: "user_action" })
  }
})
// ID auto-generated via cuid2 extension
```

## Self-Check: PASSED

**Created files:** None (all migrations, no new files)

**Modified files verification:**
- ✅ src/server/alerts/acknowledge.ts - exists, Prisma transactions with auto-IDs
- ✅ src/server/alerts/resolve.ts - exists, Prisma updateMany for idempotent resolution
- ✅ src/lib/policies/match.ts - exists, Prisma object filters and orderBy
- ✅ src/lib/policies/escalation.ts - exists, all 14 operations migrated with auto-IDs

**Commits verification:**
- ✅ c1178cf: acknowledge.ts and resolve.ts migration (Task 1)
- ✅ c83f898: match.ts and escalation.ts migration (Task 2)

**Zero Drizzle imports:**
```bash
$ grep -rn "from \"drizzle-orm\"" [4 files]
# No results - verified
```

**Zero schema imports:**
```bash
$ grep -rn "from.*db/schema/" [4 files]
# No results - verified
```

**Zero manual ID generation:**
```bash
$ grep -rn "createId" acknowledge.ts resolve.ts escalation.ts
# No results - verified (all IDs auto-generated)
```

**Typecheck clean:**
```bash
$ pnpm typecheck 2>&1 | grep -E "acknowledge\.ts|resolve\.ts|match\.ts|escalation\.ts"
# No results - verified (no errors in migrated files)
```

## Impact on Codebase

**Files changed:** 4 modified
**Lines changed:** ~230 modified (Drizzle → Prisma conversions)
**DB operations migrated:** ~26 total
**Breaking changes:** None

**Downstream dependencies ready:** 28-03 (worker.ts) can now proceed - all pipeline helpers use Prisma exclusively.

**Upstream dependencies satisfied:** 28-01 completed - all leaf helpers (tokens, audit, fingerprint, normalize, deliveries, preferences, schedules) migrated.

## Next Steps

**Immediate:** Proceed to Plan 28-03 (worker.ts migration) - all pipeline helpers now Prisma-based.

**Phase completion:** After 28-03, Phase 28 will be complete. Workers will run on Prisma exclusively.

**Testing note:** E2E tests in Phase 30 will validate BullMQ job retry with Prisma transactions during dual-ORM transition (noted blocker in STATE.md).
