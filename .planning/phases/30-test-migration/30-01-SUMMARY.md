---
phase: 30-test-migration
plan: 01
subsystem: e2e-infrastructure
tags: [e2e, prisma, cleanup, ci]
dependency_graph:
  requires: [26-prisma-setup, 29-auth-migration]
  provides: [e2e-prisma-cleanup, e2e-prisma-setup]
  affects: [e2e-factories, e2e-auth-helpers]
tech_stack:
  added: []
  patterns: [prisma-deleteMany, prisma-findMany, endsWith-filtering]
key_files:
  created: []
  modified:
    - e2e/utils/cleanup.ts
    - e2e/setup/global-setup.ts
    - .github/workflows/playwright.yml
decisions:
  - "Used Prisma deleteMany for all 28 tables - maintains FK-safe deletion order"
  - "Changed email pattern from SQL LIKE '%@e2e-test.local' to Prisma endsWith '@e2e-test.local'"
  - "Replaced db:push with prisma migrate deploy for consistent migration application"
  - "Added explicit prisma generate step in CI before test execution"
  - "Batched verification token deletions instead of loop - more efficient"
metrics:
  duration: 115
  completed: 2026-02-12
---

# Phase 30 Plan 01: E2E Cleanup and Setup Migration Summary

Migrated E2E cleanup utility, global setup, and CI pipeline from Drizzle to Prisma - FK-safe cleanup with Prisma deleteMany, prisma migrate deploy for migrations, explicit Prisma client generation in CI.

## What Was Built

Converted the foundational E2E test infrastructure to use Prisma client:

1. **cleanup.ts rewrite** - Replaced all Drizzle queries with Prisma equivalents across 28 tables in 5 FK-safe tiers
2. **global-setup.ts update** - Switched from db:push to prisma migrate deploy for consistent migration application
3. **CI pipeline enhancement** - Added explicit prisma generate step to ensure Prisma client types are available before tests run

## Tasks Completed

### Task 1: Migrate cleanup.ts from Drizzle to Prisma
**Commit:** d4d1241
**Files:** e2e/utils/cleanup.ts

Completely rewrote the cleanup utility to use Prisma client while maintaining identical deletion logic:

**Key changes:**
- Removed all Drizzle imports (eq, inArray, like, all schema imports)
- Replaced getTestDb with getTestPrisma
- Converted 28 table operations to Prisma syntax
- Changed email filtering from SQL LIKE `%@e2e-test.local` to Prisma `endsWith '@e2e-test.local'`
- Batched verification token deletions (single deleteMany with `{ in: userIds }` instead of loop)

**Model mapping examples:**
- `db.select().from(user).where(like(user.email, pattern))` → `prisma.user.findMany({ where: { email: { endsWith: pattern } } })`
- `db.delete(alerts).where(inArray(alerts.id, ids))` → `prisma.alert.deleteMany({ where: { id: { in: ids } } })`

**5-tier FK-safe deletion order preserved:**
- Tier 1: Acknowledgment tokens, notification/alert deliveries, audit logs, schedule layer teams, whatsapp codes
- Tier 2: Alert escalations, schedule overrides/layers, policy escalation steps, notification targets, preferences
- Tier 3: Alerts, policies, suppression windows, schedules, teams, integrations
- Tier 4: Invitations, members, subscriptions, verification tokens, sessions, accounts
- Tier 5: Organizations, users

### Task 2: Update global setup and CI pipeline for Prisma
**Commit:** 1474b9a
**Files:** e2e/setup/global-setup.ts, .github/workflows/playwright.yml

**global-setup.ts changes:**
- Replaced `pnpm db:push` with `pnpm exec prisma migrate deploy`
- Updated console logs to say "Prisma migrations" instead of "database migrations"
- Changed cleanupTestData calls from `"%@e2e-test.local"` to `"@e2e-test.local"` (domain suffix, not SQL pattern)

**playwright.yml changes:**
- Added "Generate Prisma Client" step after dependency installation
- Ensures Prisma client types are generated before Playwright browser installation and test execution
- Prevents CI failures from missing Prisma client

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

All verification checks passed:

```bash
# No Drizzle imports in cleanup.ts
grep -c "drizzle-orm\|db/schema" e2e/utils/cleanup.ts
# Output: 0

# No db:push in global-setup.ts
grep -c "db:push" e2e/setup/global-setup.ts
# Output: 0

# prisma generate in CI
grep -c "prisma generate" .github/workflows/playwright.yml
# Output: 1

# prisma migrate deploy in global setup
grep -c "prisma.*migrate.*deploy" e2e/setup/global-setup.ts
# Output: 1
```

## Technical Notes

**Pattern change rationale:**
- Drizzle uses SQL LIKE syntax: `%@e2e-test.local` matches "*@e2e-test.local"
- Prisma uses typed filters: `endsWith: "@e2e-test.local"` is clearer and type-safe
- Extracted domain suffix only (dropped `%` prefix) for Prisma endsWith

**Migration strategy change:**
- `db:push` syncs schema without migrations (dev-only, non-transactional)
- `prisma migrate deploy` applies migration files (production-ready, transactional)
- Better for CI - ensures consistent migration application across environments

**Why explicit prisma generate in CI:**
- `pnpm install` may trigger postinstall hooks that run prisma generate
- Explicit step ensures reliability even if postinstall is skipped or fails
- Makes CI logs clearer about what's happening

## Self-Check: PASSED

**Created files:** None (all modifications)

**Modified files exist:**
```bash
[ -f "e2e/utils/cleanup.ts" ] && echo "FOUND: e2e/utils/cleanup.ts"
# FOUND: e2e/utils/cleanup.ts

[ -f "e2e/setup/global-setup.ts" ] && echo "FOUND: e2e/setup/global-setup.ts"
# FOUND: e2e/setup/global-setup.ts

[ -f ".github/workflows/playwright.yml" ] && echo "FOUND: .github/workflows/playwright.yml"
# FOUND: .github/workflows/playwright.yml
```

**Commits exist:**
```bash
git log --oneline --all | grep -q "d4d1241" && echo "FOUND: d4d1241"
# FOUND: d4d1241

git log --oneline --all | grep -q "1474b9a" && echo "FOUND: 1474b9a"
# FOUND: 1474b9a
```

All files exist and all commits are present in git history.

## Impact

**Immediate:**
- E2E test infrastructure now uses Prisma exclusively for cleanup and setup
- CI pipeline will generate Prisma client before running tests
- Global setup uses production-ready migration strategy (migrate deploy)

**Foundation for next plans:**
- cleanup.ts and global-setup.ts are the base that all E2E tests depend on
- With these migrated, all test factories and auth helpers can safely use Prisma
- Pattern established: deleteMany for idempotent cleanup, findMany for ID collection, endsWith for email filtering

**Test reliability:**
- FK-safe deletion order prevents constraint violations
- Prisma's typed queries catch schema mismatches at compile time
- Explicit CI steps reduce flaky failures from missing client generation
