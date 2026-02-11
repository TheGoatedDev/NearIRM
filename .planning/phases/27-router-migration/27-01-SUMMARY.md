---
phase: 27-router-migration
plan: 01
subsystem: api-routers
tags: [prisma, migration, trpc, sql-aggregation]
dependency_graph:
  requires: [26-02-dual-orm-context]
  provides: [prisma-delivery-router, prisma-target-router, prisma-integrations-router]
  affects: [api-layer, notification-delivery, integrations-crud]
tech_stack:
  added: [prisma-raw-sql]
  patterns: [prisma-include, prisma-queryraw, conditional-aggregation]
key_files:
  created: []
  modified:
    - src/server/api/routers/delivery.ts
    - src/server/api/routers/target.ts
    - src/server/api/routers/integrations.ts
decisions:
  - Used Prisma $queryRaw for alert count aggregation with conditional SUM (MySQL SUM returns bigint/string, not number)
  - Added explicit createdAt: new Date() for AlertDelivery and NotificationTarget (no @default in schema)
  - Used Prisma create() return value to capture auto-generated ID (integrations.create)
  - Converted Drizzle include pattern (with/columns) to Prisma include/select for relation loading
metrics:
  duration: 320s
  tasks_completed: 2
  files_modified: 3
  commits: 2
  completed_date: 2026-02-11
---

# Phase 27 Plan 01: Simple Router Migration Summary

**One-liner:** Migrated delivery, target, and integrations routers from Drizzle to Prisma using include/select for relations and $queryRaw for SQL aggregations

## What Was Done

### Task 1: Migrate delivery.ts and target.ts to Prisma (Commit: 0cc5d4f)

**delivery.ts (3 query sites):**
- `list` query: Converted Drizzle `findMany()` with callback-style `where` to Prisma object filter `{ organizationId, ...(alertId ? { alertId } : {}) }`
- Converted `orderBy: [desc(alertDeliveries.createdAt)]` to `orderBy: { createdAt: 'desc' }`
- Converted `with: { alert: { columns: { alertname: true } }, target: { columns: { name: true } } }` to `include: { alert: { select: { alertname: true } }, target: { select: { name: true } } }`
- `send` mutation: Replaced 2 `ctx.db.query` calls (alerts, notificationTargets) with `ctx.prisma.findFirst/findMany`
- Replaced 2 `ctx.db.insert(alertDeliveries).values()` calls with `ctx.prisma.alertDelivery.create({ data })` — removed `id: createId()`, added `createdAt: new Date()` (no @default in schema)

**target.ts (6 query sites):**
- `list`: Converted to `ctx.prisma.notificationTarget.findMany({ where: { organizationId } })`
- `getById`: Converted to `ctx.prisma.notificationTarget.findFirst({ where: { id, organizationId } })`
- `create`: Replaced `insert().values()` with `create({ data })` — removed `id: createId()`, added `createdAt: new Date()`, added `enabled: true`
- `update`: Ownership check via `findFirst()`, then `update({ where: { id }, data: updateData })`
- `delete`: Used `deleteMany({ where: { id, organizationId } })` to enforce org ownership in single query
- `sendTest`: Replaced `ctx.db.query.notificationTargets.findFirst()` with `ctx.prisma.notificationTarget.findFirst()`

**Import cleanup:**
- Removed: `createId` from `@paralleldrive/cuid2`, `and`, `desc`, `eq` from `drizzle-orm`, `alertDeliveries`, `notificationTargets` from schema files
- Kept: TRPCError, z, notification helpers, senders, org-guard, trpc

### Task 2: Migrate integrations.ts to Prisma with SQL aggregation (Commit: 36fe6b7)

**integrations.ts (6 query sites):**
- `list`: Replaced Drizzle `findMany()` with `ctx.prisma.integration.findMany({ orderBy: { createdAt: 'desc' } })`
- Alert count aggregation: Cannot use Prisma `_count` for conditional sums (today/week/month) — used `ctx.prisma.$queryRaw` with raw SQL:
  ```sql
  SELECT
    integration_id as integrationId,
    COUNT(*) as total,
    SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as today,
    SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as week,
    SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as month
  FROM alert
  WHERE organization_id = ?
  GROUP BY integration_id
  ```
- Handled MySQL type coercion: `total` is `bigint`, `today/week/month` are `string` — converted with `Number()`
- `get`: Replaced `ctx.db.query.integrations.findFirst()` with `ctx.prisma.integration.findFirst()`
- `create`: Replaced `insert().values()` with `create({ data })` and captured `created.id` from return value for `webhookUrl`
- `update`: Ownership check via `findFirst()`, then `update({ where: { id }, data: cleanUpdates })`
- `regenerateKey`: Ownership check via `findFirst()`, then `update({ where: { id }, data: { apiKeyHash, apiKeyPrefix } })`
- `delete`: Ownership check via `findFirst()`, then `delete({ where: { id } })`
- `sendTest`: Ownership check via `findFirst()` (read-only, no update)

**Import cleanup:**
- Removed: `createId` from `@paralleldrive/cuid2`, `and`, `count`, `desc`, `eq`, `sql` from `drizzle-orm`, `alerts` from schema/alerts, `integrations` from schema/integrations
- Kept: TRPCError, z, generateApiKey, schema imports, alertIngestionQueue, org-guard

**Type annotations:**
- Added type for `alertCounts.map()` callback to handle `bigint` and `string` from raw SQL
- Added type for `results.map()` callback using `(typeof results)[number]`

## Deviations from Plan

None — plan executed exactly as written.

## Key Decisions

### 1. Prisma $queryRaw for alert count aggregation
**Context:** The `integrations.list` endpoint uses conditional sums (SUM(CASE WHEN ...)) to calculate today/week/month alert counts per integration. Prisma's built-in `_count` aggregation cannot express this.

**Decision:** Use `ctx.prisma.$queryRaw<...>` with raw SQL template literal to execute the exact aggregation query. Typed the result as `Array<{ integrationId: string; total: bigint; today: string; week: string; month: string }>` to match MySQL's return types.

**Impact:** Enables complex aggregations while maintaining type safety. Required explicit `Number()` conversion for bigint/string to number.

### 2. Explicit createdAt timestamps
**Context:** Prisma schema shows `AlertDelivery.createdAt` and `NotificationTarget.createdAt` have no `@default(now())` decorator, unlike most other timestamps.

**Decision:** Explicitly set `createdAt: new Date()` in all `create()` calls for these models.

**Impact:** Ensures timestamps are set correctly without relying on schema defaults.

### 3. Prisma create() return value for ID capture
**Context:** The `integrations.create` mutation needs the generated ID to construct the `webhookUrl` return value. Drizzle required manual `createId()` upfront.

**Decision:** Use `const created = await ctx.prisma.integration.create({ data })` and access `created.id` for the webhook URL.

**Impact:** Cleaner pattern — Prisma handles ID generation and we use the returned object.

### 4. Prisma include/select for relation loading
**Context:** Drizzle uses `with: { alert: { columns: { alertname: true } } }` for partial relation loading.

**Decision:** Converted to Prisma `include: { alert: { select: { alertname: true } } }` — `include` loads the relation, `select` picks specific fields.

**Impact:** Functionally equivalent to Drizzle's pattern, uses Prisma idioms.

## Files Changed

### Modified
- **src/server/api/routers/delivery.ts**: 5 query sites migrated (list, send with 2 alert fetches + 2 delivery inserts)
- **src/server/api/routers/target.ts**: 6 query sites migrated (list, getById, create, update, delete, sendTest)
- **src/server/api/routers/integrations.ts**: 11 query sites migrated (list with SQL aggregation, get, create, update, regenerateKey, delete, sendTest)

## Verification

✅ **TypeScript compilation:** Zero errors in migrated routers (pre-existing errors in teams.ts, schedules.ts, preferences.ts remain)
✅ **Biome lint:** Passed with no errors
✅ **No ctx.db references:** `grep -r "ctx.db" delivery.ts target.ts integrations.ts` returns nothing
✅ **No drizzle-orm imports:** `grep -r "drizzle-orm" delivery.ts target.ts integrations.ts` returns nothing
✅ **Prisma usage verified:** All three routers use `ctx.prisma` for database operations

## Success Criteria Met

- [x] delivery.ts, target.ts, and integrations.ts use Prisma Client exclusively
- [x] Relation loading uses Prisma include/select (delivery.list loads alert.alertname and target.name)
- [x] SQL aggregation in integrations.list uses $queryRaw for conditional counts
- [x] No createId() calls in these routers (cuid2 extension handles ID generation)
- [x] TypeScript compiles with zero errors in migrated files

## Next Steps

Phase 27 Plan 02 will migrate more complex routers (alert, policies, schedules) that involve transactions, complex joins, and multi-step mutations.

## Self-Check

Verifying all claimed artifacts exist and commits are recorded:

- [x] delivery.ts exists and modified
- [x] target.ts exists and modified
- [x] integrations.ts exists and modified
- [x] Commit 0cc5d4f exists (Task 1: delivery + target)
- [x] Commit 36fe6b7 exists (Task 2: integrations)

## Self-Check: PASSED

All files and commits verified.
