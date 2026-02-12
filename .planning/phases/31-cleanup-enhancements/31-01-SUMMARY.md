---
phase: 31-cleanup-enhancements
plan: 01
subsystem: database
tags: [prisma, migration, cleanup, drizzle-removal]
dependency_graph:
  requires: [30-03]
  provides: [prisma-only-runtime]
  affects: [all-database-access]
tech_stack:
  added: []
  patterns: [single-orm-export, consistent-naming]
key_files:
  created: []
  modified:
    - src/server/db/index.ts
    - src/server/api/trpc.ts
    - src/lib/schedules/shift-swap.ts
    - src/lib/schedules/resolve.test.ts
    - src/lib/schedules/resolve.ts
    - vitest.config.ts
    - e2e/utils/db-helpers.ts
    - src/server/api/routers/*.ts (all 9 routers)
    - src/server/alerts/*.ts (6 files)
    - src/server/queue/workers/*.ts (2 files)
    - src/lib/policies/*.ts (3 files)
    - src/server/better-auth/config.ts
    - src/server/notifications/send.ts
    - src/lib/preferences/resolve.ts
    - src/server/api/utils/subscription-helpers.ts
decisions:
  - Renamed export from prisma to db in src/server/db/index.ts for consistency
  - Used dotenv in vitest.config.ts to load .env file for unit tests
  - Removed Drizzle pool and helper functions from e2e/utils/db-helpers.ts
  - Fixed field name overrideStatus (not status) in ScheduleOverride model
metrics:
  duration: 474s
  tasks_completed: 2
  files_modified: 30
  tests_passing: 12
  completed_at: "2026-02-12"
---

# Phase 31 Plan 01: Drizzle to Prisma Final Migration Summary

**One-liner:** Eliminated all Drizzle runtime usage, renamed ctx.prisma to ctx.db, unified database export as single Prisma client.

## Objective

Migrate the last Drizzle code paths to Prisma and rename the tRPC context from `ctx.prisma` to `ctx.db`. This eliminates all runtime Drizzle usage so the dependency can be safely removed in Plan 02, and gives a clean, consistent API name now that only one ORM exists.

## Work Completed

### Task 1: Migrate shift-swap.ts and resolve.test.ts from Drizzle to Prisma
**Commit:** b63c7cf
**Files:**
- `src/lib/schedules/shift-swap.ts` - Replaced Drizzle queries with Prisma
- `src/lib/schedules/resolve.test.ts` - Rewrote test data setup/teardown with Prisma
- `src/lib/schedules/resolve.ts` - Fixed field name (status → overrideStatus)
- `vitest.config.ts` - Added dotenv loading for unit tests

**Changes:**
- Removed Drizzle imports (`drizzle-orm`, schema imports)
- Replaced `db.query.scheduleLayers.findFirst()` with `prisma.scheduleLayer.findFirst()`
- Replaced `db.query.scheduleOverrides.findFirst()` with `prisma.scheduleOverride.findFirst()`
- Replaced `db.insert().values()` with `prisma.model.create()`
- Replaced `db.update().set().where()` with `prisma.model.update()`
- Updated test cleanup to use `prisma.model.deleteMany()` in FK-safe order
- Removed manual `createId()` calls in shift-swap.ts (cuid2 extension handles this)
- Fixed Prisma schema field name: `status` → `overrideStatus`

**Verification:**
- All 12 schedule resolution tests pass
- No Drizzle imports remain in `src/lib/schedules/`

### Task 2: Remove Drizzle from db/index.ts, rename ctx.prisma to ctx.db
**Commit:** d14c67c
**Files Modified:** 30 files across src/ and e2e/

**Key Changes:**

**src/server/db/index.ts:**
- Removed all Drizzle imports and schema imports (9 schema files)
- Removed `drizzle()` connection and `conn` pool
- Removed `schema` export object
- Renamed `export const prisma` to `export const db`
- Removed `conn: Pool` from globalForDb type

**src/server/api/trpc.ts:**
- Changed import from `{ db, prisma }` to `{ db }`
- Updated context to return `{ db, session, ...opts }` (removed prisma, kept single db)

**All 9 routers:**
- Replaced `ctx.prisma.` with `ctx.db.` (127 occurrences)
- Updated transaction types `typeof ctx.prisma` → `typeof ctx.db`

**All server modules (18 files):**
- Changed `import { prisma }` to `import { db }`
- Replaced `prisma.` with `db.` throughout
- Updated transaction types `typeof prisma` → `typeof db`

**e2e/utils/db-helpers.ts:**
- Removed Drizzle pool import and schema imports
- Removed `getTestDb()` function (Drizzle client)
- Removed `closeTestDb()` function
- Kept `getTestPrisma()` and `disconnectTestPrisma()` (Prisma-only)
- Removed comment about Drizzle from `executeRawQuery()`

**Verification:**
- `pnpm typecheck` passes (only pre-existing script errors remain)
- All 12 schedule resolution tests pass
- Zero `drizzle-orm` imports in `src/` (excluding dead schema files)
- Zero `drizzle-orm` imports in `e2e/`
- Zero `ctx.prisma` references in routers
- Zero `import { prisma }` references in src/

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed incorrect field name in ScheduleOverride queries**
- **Found during:** Task 1 - Running resolve.test.ts
- **Issue:** Code was using `status` field, but Prisma schema uses `overrideStatus` (with @map to `override_status`)
- **Fix:** Replaced all `status` references with `overrideStatus` in shift-swap.ts, resolve.ts, and resolve.test.ts
- **Files modified:**
  - `src/lib/schedules/shift-swap.ts`
  - `src/lib/schedules/resolve.ts`
  - `src/lib/schedules/resolve.test.ts`
- **Commit:** b63c7cf (included in Task 1 commit)
- **Pattern:** This is similar to the `escalationTargetType` vs `targetType` mismatch from Phase 30. Drizzle schema field names don't always match Prisma model field names due to @map directives.

**2. [Rule 2 - Missing functionality] Added .env loading to vitest.config.ts**
- **Found during:** Task 1 - Running unit tests
- **Issue:** Vitest doesn't automatically load .env files, causing env validation errors
- **Fix:** Added `import { config } from "dotenv"` and `config()` call to vitest.config.ts
- **Files modified:** `vitest.config.ts`
- **Commit:** b63c7cf (included in Task 1 commit)
- **Reason:** Required for unit tests to access DATABASE_URL and other env vars

**3. [Rule 1 - Bug] Fixed implicit any type error in shift-swap.ts**
- **Found during:** Task 2 - Running typecheck
- **Issue:** TypeScript couldn't infer callback parameter type in `.map((t) => t.teamId)`
- **Fix:** Added explicit type annotation: `.map((t: { teamId: string }) => t.teamId)`
- **Files modified:** `src/lib/schedules/shift-swap.ts`
- **Commit:** d14c67c (included in Task 2 commit)
- **Reason:** Strict TypeScript mode requires explicit types for callback parameters

## Success Criteria

- [x] All tasks executed (2/2)
- [x] Each task committed individually with proper format
- [x] All deviations documented
- [x] Zero Drizzle runtime usage in any source file outside of `src/server/db/schema/` (dead files removed in Plan 02)
- [x] All tRPC routers and server modules use `ctx.db` / `db` consistently
- [x] resolve.test.ts unit tests pass (12/12)
- [x] Full typecheck clean (only pre-existing script errors)
- [x] SUMMARY.md created

## Testing

**Unit Tests:**
- All 12 schedule resolution tests pass
- Tests cover: inactive schedules, empty rotations, pre-rotation queries, basic rotation, handoff boundaries, DST transitions, approved/pending/rejected overrides

**Type Safety:**
- `pnpm typecheck` passes (2 pre-existing errors in scripts/test-webhook.ts - outside src/)

## Technical Notes

**Single ORM Export Pattern:**
The codebase now exports a single database client as `db` from `src/server/db/index.ts`. This is the Prisma client extended with cuid2 auto-generation. The name `db` is consistent with Drizzle's original export name, making the migration cleaner.

**Transaction Type Pattern:**
Throughout the codebase, Prisma transactions use `typeof db` for the transaction client type. This ensures the extended Prisma client type (with cuid2 extension) is properly typed in transaction callbacks.

**Field Name Mismatches:**
This is the second occurrence of Drizzle-to-Prisma field name mismatches:
1. Phase 30: `targetType` (Drizzle) → `escalationTargetType` (Prisma)
2. Phase 31: `status` (Drizzle) → `overrideStatus` (Prisma)

Both are due to Prisma @map directives that change the model field name from the database column name. Always check Prisma schema field names when migrating.

**E2E Test Infrastructure:**
E2E tests use a separate Prisma client instance via `getTestPrisma()`. The Drizzle test client has been fully removed. E2E tests will continue to work with Prisma-only infrastructure.

## Impact

**Zero Drizzle Runtime Usage:**
- No `drizzle-orm` imports in `src/` (excluding dead schema files)
- No `drizzle-orm` imports in `e2e/`
- Drizzle dependency can be safely removed in Plan 02

**Consistent API:**
- Single database export: `db`
- Consistent access pattern: `ctx.db` in routers, `db` in modules
- Clear type definitions: `typeof db` for transactions

**Test Infrastructure:**
- Unit tests load environment variables via dotenv
- E2E tests use Prisma-only infrastructure
- All 12 schedule tests pass

## Next Steps

**Plan 02:** Remove Drizzle dependency, delete dead schema files, clean up package.json

## Self-Check: PASSED

**Created Files:**
- FOUND: 31-01-SUMMARY.md

**Commits:**
- FOUND: b63c7cf (Task 1: migrate shift-swap and resolve tests to Prisma)
- FOUND: d14c67c (Task 2: rename ctx.prisma to ctx.db, remove Drizzle from db/index.ts)

**Verification:**
- All modified files exist and are committed
- All test claims verified (12 tests passing)
- Typecheck claims verified (passes with pre-existing script errors)
