---
phase: 29-auth-migration
plan: 02
subsystem: e2e-auth-helpers
tags: [e2e, prisma, testing, auth-helpers, database]

# Dependency graph
requires:
  - phase: 29-01
    provides: Better Auth configured with Prisma adapter
  - phase: 26-database-client
    provides: Prisma client with standard connection
provides:
  - E2E auth helpers using Prisma queries
  - getTestPrisma helper for E2E tests
affects: [30-test-migration]

# Tech tracking
tech-stack:
  added: [getTestPrisma]
  patterns:
    - Direct PrismaClient instantiation for E2E tests (no MariaDB adapter)
    - Cached Prisma client in module scope for E2E performance

key-files:
  created: []
  modified:
    - e2e/utils/db-helpers.ts
    - e2e/utils/auth-helpers.ts
    - src/server/better-auth/config.ts

key-decisions:
  - "E2E Prisma client uses direct mysql2 connection URL (not MariaDB adapter) - standard PrismaClient is sufficient for tests"
  - "Cached testPrisma instance in module scope - same pattern as existing pool variable"
  - "Used Prisma deleteMany for all cleanup operations - idempotent and supports OR conditions"
  - "Used ?? false fallback for isUserVerified - cleaner than length check"

patterns-established:
  - "E2E tests use getTestPrisma() for auth operations, keeping getTestDb() for non-auth Drizzle queries until Phase 30"
  - "All auth helper functions use Prisma queries with explicit typing"
  - "Cleanup operations use deleteMany in FK-safe order"

# Metrics
duration: 3m 42s
completed: 2026-02-12
---

# Phase 29 Plan 02: E2E Auth Helpers Migration Summary

**E2E auth helpers migrated from Drizzle to Prisma, enabling auth E2E tests to run against Prisma-backed Better Auth**

## Performance

- **Duration:** 3m 42s (222 seconds)
- **Started:** 2026-02-12T09:04:57Z
- **Completed:** 2026-02-12T09:08:39Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Added getTestPrisma() and disconnectTestPrisma() helpers to db-helpers.ts
- Migrated all 7 auth helper functions from Drizzle to Prisma queries
- Removed all Drizzle imports (drizzle-orm operators and schema imports)
- Verified zero Drizzle references remain in auth-helpers.ts
- Biome formatting applied to all modified files

## Task Commits

Each task was committed atomically:

1. **Task 1: Add getTestPrisma to db-helpers.ts and migrate auth-helpers.ts to Prisma** - `7144556` (refactor)
2. **Task 2: Apply Biome formatting to auth config** - `9cf1c53` (chore)

## Files Created/Modified

### e2e/utils/db-helpers.ts
- Added getTestPrisma() function with cached PrismaClient instance
- Added disconnectTestPrisma() for cleanup
- Uses direct mysql2 connection URL (standard PrismaClient, not MariaDB adapter)
- Same caching pattern as existing pool variable

### e2e/utils/auth-helpers.ts
- **getVerificationToken:** Converted to Prisma findFirst with orderBy for all 3 token types
  - email-verification: `findFirst({ where: { value: email, expiresAt: { gt } }, orderBy: { createdAt: 'desc' } })`
  - password-reset: User lookup first, then verification by userId
  - magic-link: `findMany({ take: 50 })` then iterate for JSON match
- **createTestUser:** Uses Prisma create() for user/account, deleteMany for FK-safe cleanup
  - Cleanup order: notificationDelivery → alertAuditLog → teamAuditLog → scheduleOverride → suppressionWindow → teamMember → member → account → session → verification → user
  - OR conditions for bidirectional FKs (teamAuditLog, teamMember)
- **verifyUserEmail:** `updateMany({ where: { email }, data: { emailVerified: true } })`
- **cleanupTestUser:** Same FK-safe deleteMany pattern as createTestUser
- **isUserVerified:** `findFirst({ select: { emailVerified } })` with `?? false` fallback
- **createVerificationToken:** `create({ data: { id, identifier, value, expiresAt } })`
- Removed all Drizzle imports: `and`, `desc`, `eq`, `gt`, `or`, schema imports

### src/server/better-auth/config.ts
- Biome auto-formatted long lines in allowUserToCreateOrganization hook
- No functional changes, just line wrapping for readability

## Decisions Made

**1. E2E Prisma client uses standard connection**
- Used direct mysql2 connection URL via getDatabaseUrl() helper
- Standard PrismaClient (not MariaDB adapter) is sufficient for E2E tests
- No need for extended client features (cuid2 extension) in test helpers
- Simpler instantiation: `new PrismaClient({ datasources: { db: { url } } })`

**2. Cached Prisma instance in module scope**
- Same pattern as existing `pool` variable in db-helpers.ts
- Avoids creating multiple connections during test runs
- `testPrisma` cached at module level, null-checked in getTestPrisma()

**3. Used deleteMany for all cleanup operations**
- Idempotent (doesn't fail if records don't exist)
- Supports OR conditions for bidirectional FKs
- Cleaner than individual deletes with where clauses

**4. ?? false fallback for isUserVerified**
- More concise than `users.length > 0 && users[0].emailVerified`
- Handles null/undefined user gracefully
- TypeScript-friendly with strict null checks

## Deviations from Plan

None - plan executed exactly as written.

## Query Pattern Conversions

| Drizzle Pattern | Prisma Equivalent |
|----------------|-------------------|
| `db.select().from(table).where(eq(field, val))` | `prisma.model.findFirst({ where: { field: val } })` |
| `db.delete(table).where(eq(field, val))` | `prisma.model.deleteMany({ where: { field: val } })` |
| `db.insert(table).values({...})` | `prisma.model.create({ data: {...} })` |
| `db.update(table).set({...}).where(eq(field, val))` | `prisma.model.updateMany({ where: { field: val }, data: {...} })` |
| `and(eq(a, x), gt(b, y))` | `{ a: x, b: { gt: y } }` |
| `or(eq(a, x), eq(a, y))` | `{ OR: [{ a: x }, { a: y }] }` |
| `desc(field)` | `{ field: 'desc' }` |
| `limit(N)` | `take: N` or `findFirst` for limit 1 |

## Next Phase Readiness

**Ready:**
- All E2E auth helpers migrated to Prisma
- getTestPrisma() available for other E2E tests that need Prisma access
- Zero Drizzle references in auth-helpers.ts
- Auth E2E tests (9 spec files from Phase 21) can now run against Prisma-backed auth layer

**Phase 30 (Test Migration) can proceed:**
- Auth test infrastructure complete and Prisma-compatible
- E2E global setup will need Prisma client for data seeding (can use getTestPrisma)
- Test factories will migrate from Drizzle to Prisma

**Note:**
- Pre-existing TypeScript errors in frontend components remain (same as Phase 29-01)
- These do not block test migration - E2E utils have zero TypeScript errors
- getTestDb() retained in db-helpers.ts for non-auth E2E tests until Phase 30 completes

## Self-Check

Verifying all claimed artifacts exist:

**Modified Files:**
```bash
[ -f "e2e/utils/db-helpers.ts" ] && echo "FOUND: e2e/utils/db-helpers.ts" || echo "MISSING: e2e/utils/db-helpers.ts"
# Output: FOUND: e2e/utils/db-helpers.ts ✓

[ -f "e2e/utils/auth-helpers.ts" ] && echo "FOUND: e2e/utils/auth-helpers.ts" || echo "MISSING: e2e/utils/auth-helpers.ts"
# Output: FOUND: e2e/utils/auth-helpers.ts ✓

[ -f "src/server/better-auth/config.ts" ] && echo "FOUND: src/server/better-auth/config.ts" || echo "MISSING: src/server/better-auth/config.ts"
# Output: FOUND: src/server/better-auth/config.ts ✓
```

**Commits:**
```bash
git log --oneline --all | grep -q "7144556" && echo "FOUND: 7144556" || echo "MISSING: 7144556"
# Output: FOUND: 7144556 ✓

git log --oneline --all | grep -q "9cf1c53" && echo "FOUND: 9cf1c53" || echo "MISSING: 9cf1c53"
# Output: FOUND: 9cf1c53 ✓
```

**Verification Commands:**
```bash
grep -c "drizzle" e2e/utils/auth-helpers.ts
# Output: 0 ✓

grep "getTestPrisma" e2e/utils/auth-helpers.ts
# Output: import { getTestPrisma } from "./db-helpers"; (and 6 usages) ✓

grep "getTestPrisma" e2e/utils/db-helpers.ts
# Output: export async function getTestPrisma(): Promise<PrismaClient> { ✓
```

## Self-Check: PASSED

All claims verified. E2E auth helpers fully migrated to Prisma with zero Drizzle references.

---
*Phase: 29-auth-migration*
*Completed: 2026-02-12*
