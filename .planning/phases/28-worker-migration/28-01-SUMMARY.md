---
phase: 28-worker-migration
plan: 01
subsystem: worker-helpers
tags:
  - prisma-migration
  - alert-pipeline
  - leaf-helpers
dependency-graph:
  requires:
    - phase: 26
      plan: 01
      artifact: "Prisma client with cuid2 extension"
    - phase: 27
      plan: 01-04
      artifact: "tRPC router migration patterns"
  provides:
    - artifact: "Prisma-only alert helpers"
      consumers:
        - src/server/alerts/worker.ts
        - src/server/alerts/acknowledge.ts
        - src/server/alerts/resolve.ts
        - src/server/queue/escalation.ts
  affects:
    - subsystem: alert-processing
      impact: "BullMQ workers can now use Prisma transactions exclusively"
    - subsystem: notification-pipeline
      impact: "Multi-channel delivery tracking uses Prisma create/update"
tech-stack:
  added: []
  patterns:
    - "Extended Prisma client type for TransactionClient (typeof prisma)"
    - "Prisma 3-level nested include for schedule resolution"
    - "Explicit createdAt for models with @default(dbgenerated)"
key-files:
  created: []
  modified:
    - path: src/server/alerts/audit.ts
      changes:
        - "TransactionClient uses typeof prisma (not PrismaClient base type)"
        - "alertAuditLog.create with auto-cuid2 ID generation"
        - "Removed createId import - extension handles it"
    - path: src/server/alerts/tokens.ts
      changes:
        - "acknowledgmentToken.create/findFirst/update via Prisma"
        - "Prisma null check (usedAt: null) instead of isNull operator"
        - "expiresAt range query with { gt: new Date() }"
    - path: src/server/alerts/auth.ts
      changes:
        - "integration.findFirst with simple where clause"
        - "Return type changed to Integration from @prisma/client"
    - path: src/lib/preferences/resolve.ts
      changes:
        - "userNotificationPreference.findFirst with userId/organizationId where"
    - path: src/lib/schedules/resolve.ts
      changes:
        - "schedule.findFirst with 3-level nested include (scheduleLayers -> scheduleLayerTeams -> team)"
        - "orderBy object syntax: { orderIndex: 'asc' }"
        - "scheduleOverride.findMany with range queries (startTime lte, endTime gte)"
        - "Added ScheduleOverride type import for find callback"
    - path: src/lib/policies/suppression.ts
      changes:
        - "suppressionWindow.findFirst/findMany with range queries"
        - "Return type SuppressionWindow[] from @prisma/client"
        - "orderBy: { endTime: 'asc' }"
    - path: src/server/notifications/send.ts
      changes:
        - "notificationDelivery.create with explicit createdAt: new Date()"
        - "deliveryId from delivery.id (string cuid2) instead of insertId.toString()"
        - "alert.findFirst and user.findFirst for data loading"
        - "notificationDelivery.update for status transitions (pending->sending->sent/failed)"
decisions:
  - "Used typeof prisma for TransactionClient to include cuid2 extension types (not base PrismaClient)"
  - "Added explicit createdAt to notificationDelivery.create - model has @default(dbgenerated) not @default(now())"
  - "Used Prisma nested include for 3-level schedule resolution - cleaner than manual join queries"
  - "Kept ScheduleOverride type import for find callback - TypeScript can't infer from Prisma return in callback context"
metrics:
  duration: 284s
  tasks: 2
  files: 7
  commits: 2
  lines_changed: ~220
  completed: 2026-02-12
---

# Phase 28 Plan 01: Worker Helpers Migration Summary

Migrated 7 leaf-level helper files from Drizzle to Prisma: audit logging, token management, API key auth, preference resolution, schedule resolution, suppression checking, and notification sending.

## Overview

**One-liner:** Migrated alert pipeline leaf helpers to Prisma with extended client transaction support and 3-level nested relation loading.

**Context:** These helpers are consumed by the core alert processing pipeline (worker.ts, acknowledge.ts, resolve.ts, escalation queue). Migrating them first eliminates mixed Drizzle/Prisma dependencies in mid-level files, simplifying subsequent plan execution.

**Outcome:** 7 files fully migrated with zero Drizzle imports. All database operations now use Prisma client with proper types. TransactionClient pattern established for transaction-aware helpers using extended Prisma client type.

## What Was Built

### Alert Helpers (Task 1)
Migrated 3 core alert helper files:

**audit.ts:**
- `TransactionClient` type uses `typeof prisma` to include cuid2 extension methods
- `createAlertAuditEntry()`: transaction-aware audit logging via `tx.alertAuditLog.create()`
- `logAlertAudit()`: standalone audit logging via `prisma.alertAuditLog.create()`
- Auto-cuid2 ID generation (no manual `createId()` needed)
- Removed: `createId`, `alertAuditLog` schema import, Drizzle `db` import

**tokens.ts:**
- `generateAckToken()`: creates acknowledgment token via `prisma.acknowledgmentToken.create()`
- `validateAckToken()`: finds unexpired unused tokens with Prisma null check (`usedAt: null`) and range query (`expiresAt: { gt: new Date() }`)
- `consumeAckToken()`: marks token used via `prisma.acknowledgmentToken.update()`
- Timing-safe HMAC-SHA256 hashing preserved (no DB changes)
- Removed: `and`, `eq`, `gt`, `isNull` from drizzle-orm, `acknowledgmentTokens` schema import

**auth.ts:**
- `verifyApiKey()`: fetches enabled integration via `prisma.integration.findFirst({ where: { id, isEnabled: true } })`
- Return type changed to `Integration` from `@prisma/client` (instead of Drizzle infer)
- Timing-safe comparison logic preserved
- Removed: `and`, `eq` from drizzle-orm, `integrations` schema import

### Library Helpers (Task 2)
Migrated 4 library helper files:

**preferences/resolve.ts:**
- `resolveNotificationChannel()`: loads user preferences via `prisma.userNotificationPreference.findFirst({ where: { userId, organizationId } })`
- Channel resolution logic (WhatsApp, push, fallback) unchanged
- Removed: `and`, `eq` from drizzle-orm, `userNotificationPreferences` schema import

**schedules/resolve.ts:**
- `getScheduleResolution()`: loads schedule with 3-level nested include:
  ```typescript
  prisma.schedule.findFirst({
    where: { id: scheduleId },
    include: {
      scheduleLayers: {
        include: {
          scheduleLayerTeams: {
            include: { team: true },
            orderBy: { orderIndex: "asc" }
          }
        }
      }
    }
  })
  ```
- Override query: `prisma.scheduleOverride.findMany({ where: { scheduleId, status: "approved", startTime: { lte }, endTime: { gte } } })`
- Added `ScheduleOverride` type import for find callback (TypeScript inference issue)
- Date-fns rotation calculation logic unchanged
- Removed: `and`, `eq`, `gte`, `lte` from drizzle-orm, `schedules`/`scheduleOverrides` schema imports

**suppression.ts:**
- `isAlertSuppressed()`: checks active window via `prisma.suppressionWindow.findFirst({ where: { organizationId, startTime: { lte }, endTime: { gte } } })`
- `getActiveSuppressionWindows()`: returns `SuppressionWindow[]` via `findMany` with `orderBy: { endTime: "asc" }`
- Return type uses Prisma generated type (not Drizzle infer)
- Removed: `and`, `asc`, `eq`, `gte`, `lte` from drizzle-orm, `suppressionWindows` schema import

**notifications/send.ts:**
- Disabled channel delivery: `prisma.notificationDelivery.create({ data: { ..., createdAt: new Date() } })`
- Alert/user lookup: `prisma.alert.findFirst({ where: { id } })` and `prisma.user.findFirst({ where: { id } })`
- Pending delivery creation: `create()` with `createdAt: new Date()` (required - model has `@default(dbgenerated)`)
- Delivery ID: `delivery.id` (string cuid2) instead of `delivery.insertId.toString()`
- Status updates: `prisma.notificationDelivery.update({ where: { id }, data: { status: "sending" } })` for pending→sending→sent/failed transitions
- All sender imports and channel dispatch logic unchanged
- Removed: `eq` from drizzle-orm, `alerts`/`user`/`notificationDeliveries` schema imports

## Key Patterns

### Extended Prisma Client Type for Transactions
Issue: Base `PrismaClient` type doesn't include cuid2 extension methods → type errors on auto-generated IDs.

Solution: Use `typeof prisma` instead of `PrismaClient` base type:
```typescript
type TransactionClient = Omit<
  typeof prisma,  // Extended client with cuid2
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;
```

This pattern ensures transaction callbacks have correct types for auto-ID models.

### Explicit createdAt for dbgenerated Defaults
Models with `@default(dbgenerated("(now())"))` (not `@default(now())`) require explicit `createdAt: new Date()` in Prisma:
- `NotificationDelivery`: Added to all `create()` calls
- `AlertAuditLog`: Auto-generated by cuid2 extension (no explicit needed)
- `TeamAuditLog`: (Phase 27) No explicit needed

Pattern established in Phase 27, applied consistently here.

### 3-Level Nested Include
Schedule resolution required loading `schedule -> scheduleLayers -> scheduleLayerTeams -> team`:
```typescript
include: {
  scheduleLayers: {
    include: {
      scheduleLayerTeams: {
        include: { team: true },
        orderBy: { orderIndex: "asc" }
      }
    }
  }
}
```

Replaces Drizzle `with:` nesting. Prisma handles the joins automatically.

## Deviations from Plan

None - plan executed exactly as written.

## Self-Check

**File existence verification:**
```bash
# All 7 migrated files exist
src/server/alerts/audit.ts ✓
src/server/alerts/tokens.ts ✓
src/server/alerts/auth.ts ✓
src/lib/preferences/resolve.ts ✓
src/lib/schedules/resolve.ts ✓
src/lib/policies/suppression.ts ✓
src/server/notifications/send.ts ✓
```

**Commit verification:**
```bash
git log --oneline --all | grep -E "197b088|ffb32bf"
# 197b088 feat(28-01): migrate alert helpers to Prisma (audit, tokens, auth) ✓
# ffb32bf feat(28-01): migrate lib helpers and notification sender to Prisma ✓
```

**Import verification:**
```bash
# Zero drizzle-orm imports in all 7 files ✓
# Zero schema imports in all 7 files ✓
```

## Self-Check: PASSED

All files exist, commits verified, no Drizzle dependencies remain.
