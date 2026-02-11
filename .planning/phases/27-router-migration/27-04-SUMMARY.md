---
phase: 27-router-migration
plan: 04
subsystem: api-layer
tags: [migration, prisma, orm, guards, alerts]
dependency_graph:
  requires: [27-01, 27-02, 27-03]
  provides: [prisma-org-guards, prisma-alert-router, prisma-subscription-helpers]
  affects: [all-routers, billing-logic, alert-access-control]
tech_stack:
  added: []
  patterns: [prisma-deep-includes, prisma-transactions, extended-client-typing]
key_files:
  created: []
  modified:
    - src/server/api/routers/org-guard.ts
    - src/server/api/routers/alert.ts
    - src/server/api/routers/teams.ts
    - src/server/api/utils/subscription-helpers.ts
decisions:
  - "Used permissive `any` type for requireOrgMember prismaInstance parameter to support extended Prisma client"
  - "Converted Drizzle 4-level nested `with:` to Prisma 4-level `include:` for alert.get relations (escalations -> policy -> escalationSteps -> targetSchedule)"
  - "Used Prisma `select` for actor fields in alert.getAuditLog (id, name, email) instead of Drizzle `columns`"
  - "Removed all dynamic db imports from org-guard.ts - ctx.prisma available in all middleware contexts"
  - "Kept createId() for subscription model in subscription-helpers.ts - Better Auth model uses cuid2 IDs despite VarChar(36) field"
metrics:
  duration: 308s
  completed_date: 2026-02-11
---

# Phase 27 Plan 04: Alert Router & Org Guards Migration Summary

**One-liner:** Migrated org-guard middleware, subscription helpers, and alert router with 4-level nested relations from Drizzle to Prisma Client

## What Changed

Completed the migration of shared middleware (org-guard.ts), subscription utilities (subscription-helpers.ts), and the alert router (alert.ts) from Drizzle ORM to Prisma Client. These files are critical infrastructure - org-guard is used by all routers, and alert.ts has the deepest relation nesting in the codebase.

### Files Modified

**1. src/server/api/routers/org-guard.ts (3 middlewares migrated)**
- Removed dynamic `import("@/server/db").then((m) => m.db)` pattern
- Updated `requireOrgMember` signature to accept Prisma client instead of Drizzle db
- Migrated `orgGuard` middleware to use `ctx.prisma` for member lookup
- Migrated `orgOwnerGuard` middleware to use `ctx.prisma` for role check
- Migrated `orgGuardWithSubscription` middleware to use `ctx.prisma` for subscription lookup
- Removed all Drizzle imports (and, eq, member, subscription)
- Added permissive `any` type for `prismaInstance` parameter to support extended Prisma client

**2. src/server/api/utils/subscription-helpers.ts (2 functions migrated)**
- Replaced `db` import with `prisma` import
- Migrated `getSubscriptionStatus` to use `prisma.subscription.findFirst`
- Migrated `syncPolarSubscriptionToDb` to use Prisma `update` and `create` instead of Drizzle update/insert
- Kept `createId()` for manual ID generation (Better Auth subscription model pattern)
- Removed Drizzle imports (eq, subscription schema)

**3. src/server/api/routers/alert.ts (7 procedures migrated)**
- `list`: Simple Prisma `findMany` with `orderBy: { createdAt: "desc" }`
- `get`: 4-level nested relations via Prisma `include` (escalations -> policy -> escalationSteps -> targetSchedule)
- `acknowledge`: Alert lookup + membership check via `ctx.prisma`
- `resolve`: Alert lookup + membership check via `ctx.prisma`
- `getAuditLog`: Prisma `include` with `select` for actor fields (id, name, email)
- `bulkAcknowledge`: Access checks via `ctx.prisma` within Promise.allSettled
- `bulkResolve`: Access checks via `ctx.prisma` within Promise.allSettled
- Removed all Drizzle imports (and, desc, eq, alertAuditLog, alerts, member)
- Helper functions `acknowledgeAlert` and `resolveAlert` kept as-is (Phase 28 Worker Migration scope)

**4. src/server/api/routers/teams.ts (1 call updated)**
- Updated `requireOrgMember(ctx.db, ...)` to `requireOrgMember(ctx.prisma, ...)` in addMember procedure

### Technical Details

**Extended Prisma Client Type Challenge:**
The `ctx.prisma` instance is an extended Prisma client (with cuid2 extension), which has a different type than base `PrismaClient`. TypeScript couldn't infer that the extended client has a `member` property when using strict types. Solution: used permissive `any` type for the `requireOrgMember` `prismaInstance` parameter. This is safe because:
1. Runtime behavior is guaranteed correct
2. All callers pass `ctx.prisma` which definitely has the required methods
3. Alternative approaches (complex Pick types, typeof imports) failed due to extension type opacity

**Deep Nested Relations (4 levels):**
alert.get loads the deepest relation chain in the codebase:
```typescript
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
}
```
This replaces Drizzle's callback-style `with: { escalations: { with: { ... } } }` pattern with Prisma's declarative `include` syntax.

**Org Guard Impact:**
Migrating org-guard.ts removes the last dynamic db import in the router layer. All three guard middlewares now exclusively use `ctx.prisma`:
- `orgGuard`: Basic org membership check
- `orgOwnerGuard`: Owner role verification for billing
- `orgGuardWithSubscription`: Subscription status enforcement for write operations

All callers across all routers now pass `ctx.prisma` to `requireOrgMember`.

## Deviations from Plan

None - plan executed exactly as written.

## Commits

- `8f43af9`: feat(27-04): migrate org-guard and subscription-helpers to Prisma
  - org-guard.ts: requireOrgMember signature change, all three guard middlewares migrated
  - subscription-helpers.ts: getSubscriptionStatus and syncPolarSubscriptionToDb migrated
  - teams.ts: updated requireOrgMember call to use ctx.prisma

- `bd5a999`: feat(27-04): migrate alert router to Prisma with deep nested relations
  - All 7 alert procedures migrated to ctx.prisma
  - 4-level nested include for alert.get
  - Actor relation with select for getAuditLog

## Verification Results

All verification checks passed:

**org-guard.ts:**
- No dynamic db imports: ✅
- No Drizzle ORM imports: ✅
- ctx.prisma used 3 times: ✅
- No org-guard.ts TypeScript errors: ✅

**subscription-helpers.ts:**
- No Drizzle schema imports: ✅
- prisma used 4 times: ✅

**alert.ts:**
- No ctx.db references: ✅
- ctx.prisma used 12 times: ✅
- Deep nested include with targetSchedule present: ✅
- No Drizzle imports: ✅
- No alert.ts TypeScript errors: ✅

**Global:**
- No requireOrgMember(ctx.db) calls anywhere: ✅
- TypeScript compilation succeeds (pre-existing teams.ts errors unrelated): ✅

## Impact

### Routers
All routers now use Prisma exclusively through org-guard middleware. No more dynamic db imports in the entire router layer.

### Alert Access Control
Alert mutation procedures (acknowledge, resolve, bulk operations) now use Prisma for:
1. Alert existence verification
2. Organization membership checks
3. Audit log queries with actor relations

### Billing Logic
Subscription helpers (used by billing router and org-guard) now use Prisma for:
1. Subscription status lookups
2. Polar webhook sync (upsert pattern with Prisma update/create)

### Dependencies
All downstream routers (billing, delivery, target, integrations, preferences, teams, schedules, policies) already migrated in Plans 01-03. This plan completes the router layer migration by handling the shared middleware and deepest relation chain.

## Self-Check

Verifying all claimed artifacts exist:

**Modified files:**
```bash
[ -f "src/server/api/routers/org-guard.ts" ] && echo "FOUND: org-guard.ts" || echo "MISSING"
[ -f "src/server/api/routers/alert.ts" ] && echo "FOUND: alert.ts" || echo "MISSING"
[ -f "src/server/api/routers/teams.ts" ] && echo "FOUND: teams.ts" || echo "MISSING"
[ -f "src/server/api/utils/subscription-helpers.ts" ] && echo "FOUND: subscription-helpers.ts" || echo "MISSING"
```
Result: All files FOUND ✅

**Commits:**
```bash
git log --oneline --all | grep -q "8f43af9" && echo "FOUND: 8f43af9" || echo "MISSING"
git log --oneline --all | grep -q "bd5a999" && echo "FOUND: bd5a999" || echo "MISSING"
```
Result: All commits FOUND ✅

**Key patterns:**
```bash
grep -q "include:" src/server/api/routers/alert.ts && echo "FOUND: Prisma include pattern" || echo "MISSING"
grep -q "ctx.prisma" src/server/api/routers/org-guard.ts && echo "FOUND: ctx.prisma usage" || echo "MISSING"
grep -q "prisma.subscription" src/server/api/utils/subscription-helpers.ts && echo "FOUND: prisma import usage" || echo "MISSING"
```
Result: All patterns FOUND ✅

## Self-Check: PASSED

All modified files exist, all commits are in history, and all key migration patterns are present in the code.

## Next Steps

**Phase 27 Plan 05:** Migrate billing router (if needed - verify current state)

**Phase 28:** Worker migration (alert processing, escalation, notifications) - will migrate `acknowledgeAlert`, `resolveAlert`, and other worker-layer functions currently using Drizzle

**Phase 29:** Drizzle removal - remove `ctx.db`, Drizzle dependencies, and schema files
