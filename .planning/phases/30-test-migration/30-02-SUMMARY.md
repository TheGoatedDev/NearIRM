---
phase: 30-test-migration
plan: 02
subsystem: e2e-fixtures
tags: [prisma-migration, test-infrastructure, data-seeding]

dependency_graph:
  requires:
    - 30-01 (E2E DB helpers migrated to Prisma)
    - 29-02 (E2E auth helpers migrated to Prisma)
  provides:
    - Prisma-based org context fixture
    - Prisma-based multi-org fixture
    - Prisma-based alert factory
    - Prisma-based webhook helpers
  affects:
    - All E2E tests using org-context fixture
    - All E2E tests using multi-org fixture
    - All E2E tests seeding alerts
    - All E2E tests creating webhook integrations

tech_stack:
  added: []
  patterns:
    - Prisma findFirst for single record queries (no array destructuring)
    - Prisma create for single entity creation
    - Prisma createMany for batch inserts
    - Prisma updateMany for session updates (handles multiple sessions per user)

key_files:
  created: []
  modified:
    - e2e/fixtures/org-context.ts (Prisma migration)
    - e2e/fixtures/multi-org.ts (Prisma migration for both orgA and orgB)
    - e2e/factories/alert-factory.ts (Prisma migration)
    - e2e/utils/webhook-helpers.ts (Prisma migration)

decisions: []

metrics:
  duration: 152
  completed: 2026-02-12
---

# Phase 30 Plan 02: E2E Fixtures and Factories Migration Summary

**One-liner:** Migrated E2E test fixtures and data seeders from Drizzle to Prisma for org contexts, multi-org isolation, alert factory, and webhook helpers.

## What Was Delivered

### Task 1: Migrate org-context and multi-org fixtures to Prisma

**Files modified:**
- `e2e/fixtures/org-context.ts`
- `e2e/fixtures/multi-org.ts`

**Changes:**
- **org-context.ts:** Replaced Drizzle ORM with Prisma client
  - User lookup: Changed from `db.select().from(user).where(eq(...))` with array destructuring to `prisma.user.findFirst()` (returns single object or null)
  - Entity creation: Changed from `db.insert(model).values()` to `prisma.model.create({ data: {...} })`
  - Session update: Changed from `db.update(session).set().where()` to `prisma.session.updateMany()` (handles multiple sessions per user)
  - Removed all Drizzle imports: `drizzle-orm`, `db/schema/better-auth`, `db/schema/teams`

- **multi-org.ts:** Applied identical Prisma migration to both orgA and orgB fixtures
  - Each fixture creates isolated org/member/team/teamMember using Prisma create
  - Session updates use `updateMany` pattern
  - Removed all Drizzle imports

**Commit:** 0c522a5

### Task 2: Migrate alert factory and webhook helpers to Prisma

**Files modified:**
- `e2e/factories/alert-factory.ts`
- `e2e/utils/webhook-helpers.ts`

**Changes:**
- **alert-factory.ts:**
  - Removed Drizzle type annotation from `generateAlertData` return type (was `typeof alerts.$inferInsert`)
  - Integration creation: Changed from `db.insert(integrations).values()` to `prisma.integration.create({ data: {...} })`
  - Alert batch insert: Changed from `db.insert(alerts).values([...])` to `prisma.alert.createMany({ data: [...] })`
  - Audit log batch insert: Changed from `db.insert(alertAuditLog).values([...])` to `prisma.alertAuditLog.createMany({ data: [...] })`
  - Removed Drizzle schema imports: `db/schema/alerts`, `db/schema/integrations`

- **webhook-helpers.ts:**
  - Integration creation: Changed from `db.insert(integrations).values()` to `prisma.integration.create({ data: {...} })`
  - Removed Drizzle schema import: `db/schema/integrations`
  - Retained Zod schema type imports from `server/alerts/schemas` (not Drizzle - these are validation schemas)

**Commit:** 8fc8c6d

## Key Patterns Used

### Prisma Query Patterns

1. **Single record queries:** Use `findFirst` instead of `select().from().where().limit(1)`
   - Returns single object or null (no array destructuring needed)
   - Example: `prisma.user.findFirst({ where: { email }, select: { id: true } })`

2. **Single entity creation:** Use `create` with `data` object
   - Example: `prisma.organization.create({ data: { id, name, slug, createdAt } })`

3. **Batch inserts:** Use `createMany` for multiple records
   - Example: `prisma.alert.createMany({ data: [alert1, alert2, alert3] })`

4. **Updates affecting multiple records:** Use `updateMany` instead of `update`
   - Handles cases where zero or multiple records match
   - Example: `prisma.session.updateMany({ where: { userId }, data: { activeOrganizationId } })`

### Migration Pattern

All four files followed identical migration pattern:
1. Remove Drizzle imports (`drizzle-orm`, `db/schema/*`)
2. Replace `getTestDb()` with `getTestPrisma()`
3. Replace `db` variable with `prisma`
4. Convert all queries to Prisma syntax
5. Verify no Drizzle references remain

## Testing Impact

These four files are foundational for E2E test data seeding:

- **org-context.ts:** Used by most E2E tests for authenticated org context
- **multi-org.ts:** Used by cross-tenant isolation tests
- **alert-factory.ts:** Used by all alert-related E2E tests
- **webhook-helpers.ts:** Used by webhook ingestion tests

All dependent E2E tests will now use Prisma for test data creation, matching the production data layer.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

All verification commands passed:

1. No Drizzle imports in fixtures: `grep -rn "drizzle-orm\|from.*db/schema" e2e/fixtures/` → No matches
2. No Drizzle imports in alert-factory: 0 matches
3. No Drizzle schema imports in webhook-helpers: 0 matches (Zod schema imports retained as expected)
4. All 4 files import getTestPrisma: ✓

## Success Criteria Met

- ✅ org-context.ts creates org/team/member/teamMember with prisma.model.create
- ✅ multi-org.ts creates two isolated orgs with prisma.model.create (both orgA and orgB)
- ✅ alert-factory.ts seeds alerts with prisma.alert.createMany
- ✅ webhook-helpers.ts creates integrations with prisma.integration.create
- ✅ No Drizzle schema imports remain in any of these 4 files

## Self-Check: PASSED

**Files verified:**
- ✓ e2e/fixtures/org-context.ts exists and modified
- ✓ e2e/fixtures/multi-org.ts exists and modified
- ✓ e2e/factories/alert-factory.ts exists and modified
- ✓ e2e/utils/webhook-helpers.ts exists and modified

**Commits verified:**
- ✓ 0c522a5: Task 1 commit exists
- ✓ 8fc8c6d: Task 2 commit exists

**Prisma usage verified:**
- ✓ All 4 files import getTestPrisma
- ✓ No Drizzle imports remain in any file
- ✓ Zod schema imports retained in webhook-helpers (not Drizzle)
