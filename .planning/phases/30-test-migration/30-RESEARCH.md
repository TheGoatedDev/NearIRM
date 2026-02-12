# Phase 30: Test Migration - Research

**Researched:** 2026-02-12
**Domain:** E2E Test Infrastructure Migration (Drizzle to Prisma)
**Confidence:** HIGH

## Summary

Phase 30 migrates the E2E test infrastructure from Drizzle to Prisma following the application migration in Phase 29. The test suite consists of 40 E2E test files (~60+ tests) covering auth flows, dashboard features, multi-tenancy isolation, billing, and alerting. The migration scope includes factories (3 files), fixtures (4 files), utilities (10 files), and global setup. Phase 29 has already completed migration of auth helpers and Better Auth config, establishing proven patterns for this work.

The primary challenge is that E2E tests use both database clients simultaneously: Drizzle for test data seeding/manipulation and Prisma (via auth-helpers.ts) for auth flows. The global setup runs `db:push` which syncs Drizzle schemas, but the application now runs on Prisma. This creates a synchronization risk that Phase 30 eliminates by migrating all test infrastructure to Prisma.

**Primary recommendation:** Migrate E2E test helpers, factories, fixtures, and cleanup utilities from Drizzle to Prisma following established patterns from Phase 29-02, update CI pipeline to run `prisma generate` + `prisma migrate deploy`, and validate all 40 test files pass.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @prisma/client | 7.4.0 | Database ORM for tests | Already migrated in Phase 29, application standard |
| Playwright | 1.58.2 | E2E test framework | Existing test infrastructure |
| mysql2 | 3.16.1 | Direct MySQL connection | Used by both Drizzle and Prisma for connection pooling |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @faker-js/faker | 10.3.0 | Test data generation | Deterministic factory data (already used in user-factory.ts) |
| @paralleldrive/cuid2 | 3.0.6 | CUID2 ID generation | varchar(24) IDs (teams, alerts, integrations) |
| crypto.randomUUID() | Node builtin | UUID generation | varchar(36) IDs (orgs, members, sessions) |

### Test Infrastructure Files (17 total)
```
e2e/
├── factories/          # 3 files (alert, org, user)
├── fixtures/           # 4 files (authenticated, org-context, multi-org, base)
├── utils/              # 10 files (cleanup, db-helpers, auth-helpers, escalation, webhook, job, route, cache, hydration, password)
├── setup/              # 2 files (global-setup, global-teardown)
└── tests/              # 40 spec files across auth, dashboard, marketing, docs
```

**Files already migrated in Phase 29:**
- ✅ `e2e/utils/auth-helpers.ts` (Phase 29-02)
- ✅ `e2e/utils/db-helpers.ts` (added getTestPrisma in Phase 29-02)

**Files still using Drizzle (11 files):**
- `e2e/utils/cleanup.ts` — comprehensive FK-safe cleanup (334 lines, 28 tables)
- `e2e/fixtures/org-context.ts` — creates org/team/member for tests
- `e2e/fixtures/multi-org.ts` — creates two isolated orgs for cross-tenant tests
- `e2e/factories/alert-factory.ts` — seeds alerts + integrations
- `e2e/factories/org-factory.ts` — generates org data (no DB operations)
- `e2e/factories/user-factory.ts` — generates user data (no DB operations)
- `e2e/utils/webhook-helpers.ts` — creates integrations + API keys
- `e2e/utils/escalation-helpers.ts` — creates policies + escalation steps
- `e2e/utils/job-helpers.ts` — polls BullMQ job status (no schema imports, may not need changes)
- `e2e/setup/global-setup.ts` — runs db:push, cleanup, starts workers
- One sample test file using direct inserts: `e2e/tests/dashboard/isolation/cross-tenant.spec.ts`

## Architecture Patterns

### Pattern 1: Prisma Query Equivalents (from Phase 29-02)

**Drizzle to Prisma mapping:**

```typescript
// SELECT queries
db.select().from(table).where(eq(field, val))
→ prisma.model.findFirst({ where: { field: val } })

db.select().from(table).where(eq(field, val)).limit(10)
→ prisma.model.findMany({ where: { field: val }, take: 10 })

// INSERT queries
db.insert(table).values({ ... })
→ prisma.model.create({ data: { ... } })

db.insert(table).values([{ ... }, { ... }])
→ prisma.model.createMany({ data: [{ ... }, { ... }] })

// UPDATE queries
db.update(table).set({ ... }).where(eq(field, val))
→ prisma.model.updateMany({ where: { field: val }, data: { ... } })

// DELETE queries
db.delete(table).where(eq(field, val))
→ prisma.model.deleteMany({ where: { field: val } })

// Complex WHERE clauses
and(eq(a, x), gt(b, y))     → { a: x, b: { gt: y } }
or(eq(a, x), eq(a, y))      → { OR: [{ a: x }, { a: y }] }
inArray(field, [1,2,3])     → { field: { in: [1,2,3] } }
like(field, "%pattern%")    → { field: { contains: "pattern" } }

// Ordering and limiting
.orderBy(desc(field))       → orderBy: { field: 'desc' }
.limit(N)                   → take: N (or use findFirst for limit 1)
```

### Pattern 2: FK-Safe Cleanup Order (from cleanup.ts)

Prisma `deleteMany` is idempotent and supports OR conditions. The cleanup utility already has the correct deletion order (leaves first, roots last) spanning 28 tables across 5 tiers:

**Tier 1 (deepest leaves):** acknowledgmentTokens, notificationDeliveries, alertDeliveries, alertAuditLog, teamAuditLog, scheduleLayerTeams, whatsappVerificationCodes

**Tier 2 (mid-level):** alertEscalations, scheduleOverrides, scheduleLayers, policyEscalationSteps, notificationTargets, userNotificationPreferences

**Tier 3 (domain parents):** alerts, notificationPolicies, suppressionWindows, schedules, teamMembers, teams, integrations

**Tier 4 (auth/membership):** invitations, members, subscriptions, verifications, sessions, accounts

**Tier 5 (roots):** organizations, users

**Key insight:** The deletion order remains unchanged — only the query syntax changes from Drizzle to Prisma.

### Pattern 3: Test Data Isolation with Email Patterns

Tests use email domain patterns for cleanup targeting:
- `%@e2e-test.local` — test-created data (signup, magic-link tests)
- `%@e2e-auth.local` — worker auth users (authenticated fixture)

Prisma equivalent: `prisma.user.findMany({ where: { email: { contains: "@e2e-test.local" } } })`

### Pattern 4: Cached Client Pattern (from db-helpers.ts)

Both Drizzle and Prisma connections use module-scoped caching:

```typescript
let testPrisma: PrismaClient | null = null;

export async function getTestPrisma(): Promise<PrismaClient> {
  if (!testPrisma) {
    const databaseUrl = getDatabaseUrl();
    testPrisma = new PrismaClient({
      datasources: { db: { url: databaseUrl } },
      log: process.env.DEBUG ? ['query', 'error', 'warn'] : ['error'],
    });
  }
  return testPrisma;
}
```

**Important:** E2E tests use standard PrismaClient (not MariaDB adapter) — direct mysql2 URL is sufficient for test environment.

### Anti-Patterns to Avoid

- **Don't use Prisma's cuid2 extension in tests:** E2E tests call `createId()` explicitly for deterministic IDs. The extension auto-generates IDs which breaks test factories that need predictable data.
- **Don't mix Drizzle and Prisma in same file:** Create clean boundaries. Files should import either `getTestDb` (Drizzle) OR `getTestPrisma` (Prisma), never both.
- **Don't rely on `db:push` for schema changes:** Phase 29 migrated to Prisma migrations. Tests should run `prisma migrate deploy` not `db:push` (which syncs Drizzle schema).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Database cleanup between tests | Custom CASCADE logic | Established 5-tier FK-safe deletion order | Already proven to handle all 28 tables correctly |
| ID generation for test data | Sequential integers | createId() for CUID2, randomUUID() for UUIDs | Matches production ID generation exactly |
| Test database connection | New connection per test | Cached module-scoped client (getTestPrisma) | Avoids connection pool exhaustion in parallel tests |
| Verification token queries | Parse JSON manually | Phase 29-02 patterns for each token type | Already handles email-verification, password-reset, magic-link storage patterns |

**Key insight:** Phase 29-02 established Prisma query patterns for auth helpers. Phase 30 applies the same patterns to test infrastructure — don't reinvent, replicate.

## Common Pitfalls

### Pitfall 1: Forgetting `deleteMany` Returns Count, Not Rows
**What goes wrong:** Drizzle's `delete().where().returning()` returns deleted rows. Prisma's `deleteMany` returns `{ count: number }`.

**Why it happens:** Direct translation of Drizzle queries without checking return types.

**How to avoid:** E2E test utilities don't currently rely on deleted row data. All cleanup uses `deleteMany` for its OR support. If row data needed, use `findMany` + `delete` (singular) instead.

**Warning signs:** TypeScript errors about accessing `.id` or other fields on deleteMany result.

### Pitfall 2: Schema Drift Between Drizzle and Prisma
**What goes wrong:** Global setup runs `db:push` (Drizzle schema sync), but application uses Prisma schema. If schemas diverge, tests pass locally but fail in production.

**Why it happens:** Phase 29 migrated app to Prisma but left E2E setup unchanged.

**How to avoid:** Replace `db:push` with `prisma migrate deploy` in global-setup.ts. This ensures test database matches production schema exactly.

**Warning signs:** Tests pass but production errors on schema mismatches, or missing columns in test environment.

### Pitfall 3: Using `contains` for Exact Email Match
**What goes wrong:** Drizzle's `like(field, pattern)` with `%@e2e-test.local` finds emails ending in domain. Prisma's `contains` finds substring anywhere.

**Why it happens:** Direct translation without considering semantics.

**How to avoid:** Use `{ email: { endsWith: "@e2e-test.local" } }` for cleanup patterns, or `{ email: "exact@match.com" }` for exact matches.

**Warning signs:** Cleanup finds unintended users, or misses test users.

### Pitfall 4: Assuming Prisma Has Built-in LIKE
**What goes wrong:** Drizzle exposes `like()` as first-class operator. Prisma 7.4 doesn't have direct `like` — must use `contains`, `startsWith`, `endsWith`.

**Why it happens:** SQL muscle memory expecting LIKE operator.

**How to avoid:** Map LIKE patterns to appropriate Prisma filter:
- `LIKE '%foo%'` → `{ contains: "foo" }`
- `LIKE 'foo%'` → `{ startsWith: "foo" }`
- `LIKE '%foo'` → `{ endsWith: "foo" }`
- Complex patterns → use raw SQL via `$queryRaw`

**Warning signs:** TypeScript error "Property 'like' does not exist on type..."

### Pitfall 5: CI Pipeline Missing `prisma generate`
**What goes wrong:** CI builds app successfully but E2E tests fail with "Cannot find module '@prisma/client'".

**Why it happens:** `@prisma/client` is generated from schema at build time. If `prisma generate` doesn't run in CI, the client doesn't exist.

**How to avoid:** Update `.github/workflows/playwright.yml` to run `pnpm exec prisma generate` before `pnpm install` completes, or ensure `postinstall` script includes it.

**Warning signs:** Local tests pass but CI fails with module resolution errors.

## Code Examples

Verified patterns from Phase 29-02 and existing E2E infrastructure:

### Example 1: Migrating Cleanup Utility (deleteMany with OR)
```typescript
// Phase 29-02 pattern — deleteMany for all cleanup
// BEFORE (Drizzle)
const testUsers = await db
  .select({ id: user.id })
  .from(user)
  .where(like(user.email, testEmailPattern));

await db
  .delete(teamAuditLog)
  .where(
    or(
      eq(teamAuditLog.actorId, userId),
      eq(teamAuditLog.targetUserId, userId)
    )
  );

// AFTER (Prisma)
const testUsers = await prisma.user.findMany({
  where: { email: { endsWith: "@e2e-test.local" } },
  select: { id: true },
});

await prisma.teamAuditLog.deleteMany({
  where: {
    OR: [
      { actorId: userId },
      { targetUserId: userId }
    ]
  }
});
```

### Example 2: Migrating Test Fixtures (org-context.ts)
```typescript
// BEFORE (Drizzle)
import { eq } from "drizzle-orm";
import { organization, member, session } from "../../src/server/db/schema/better-auth";
import { teams, teamMembers } from "../../src/server/db/schema/teams";
import { getTestDb } from "../utils/db-helpers";

const db = await getTestDb();
const [testUser] = await db
  .select({ id: user.id })
  .from(user)
  .where(eq(user.email, workerEmail))
  .limit(1);

await db.insert(organization).values({
  id: orgId,
  name: orgData.orgName,
  slug: orgData.orgSlug,
  createdAt: new Date(),
});

// AFTER (Prisma)
import { getTestPrisma } from "../utils/db-helpers";

const prisma = await getTestPrisma();
const testUser = await prisma.user.findFirst({
  where: { email: workerEmail },
  select: { id: true },
});

await prisma.organization.create({
  data: {
    id: orgId,
    name: orgData.orgName,
    slug: orgData.orgSlug,
    createdAt: new Date(),
  },
});
```

### Example 3: Migrating Factory Seeders (alert-factory.ts)
```typescript
// BEFORE (Drizzle)
import { alerts, alertAuditLog } from "../../src/server/db/schema/alerts";
import { integrations } from "../../src/server/db/schema/integrations";
import { getTestDb } from "../utils/db-helpers";

export async function seedAlertTestData(orgId: string, testId: string) {
  const db = await getTestDb();

  await db.insert(integrations).values({
    id: integrationId,
    organizationId: orgId,
    name: `Test Integration ${testId}`,
    type: "generic",
    apiKeyHash: createId(),
    apiKeyPrefix: createId().slice(0, 8),
    isEnabled: true,
  });

  await db.insert(alerts).values([firingAlert, ackedAlert, resolvedAlert]);
}

// AFTER (Prisma)
import { getTestPrisma } from "../utils/db-helpers";

export async function seedAlertTestData(orgId: string, testId: string) {
  const prisma = await getTestPrisma();

  await prisma.integration.create({
    data: {
      id: integrationId,
      organizationId: orgId,
      name: `Test Integration ${testId}`,
      type: "generic",
      apiKeyHash: createId(),
      apiKeyPrefix: createId().slice(0, 8),
      isEnabled: true,
    },
  });

  await prisma.alert.createMany({
    data: [firingAlert, ackedAlert, resolvedAlert],
  });
}
```

### Example 4: Migrating Global Setup (db:push → prisma migrate deploy)
```typescript
// BEFORE (Drizzle)
console.log("📊 Running database migrations...");
execFileSync("pnpm", ["db:push"], {
  env: testEnv,
  stdio: "inherit",
});
console.log("✅ Database migrations complete");

// AFTER (Prisma)
console.log("📊 Running Prisma migrations...");
execFileSync("pnpm", ["exec", "prisma", "migrate", "deploy"], {
  env: testEnv,
  stdio: "inherit",
});
console.log("✅ Prisma migrations complete");
```

### Example 5: Migrating Escalation Helpers (inArray → in)
```typescript
// BEFORE (Drizzle)
import { eq } from "drizzle-orm";
import { notificationPolicies, policyEscalationSteps } from "../../src/server/db/schema/policies";
import { getTestDb } from "./db-helpers";

const db = await getTestDb();
await db.insert(notificationPolicies).values({
  id: policyId,
  organizationId: orgId,
  name: `E2E Escalation Policy ${Date.now()}`,
  position: 0,
  matchingRules: { severity: ["critical"] },
  isActive: true,
});

const verifySteps = await db
  .select()
  .from(policyEscalationSteps)
  .where(eq(policyEscalationSteps.policyId, policyId));

// AFTER (Prisma)
import { getTestPrisma } from "./db-helpers";

const prisma = await getTestPrisma();
await prisma.notificationPolicy.create({
  data: {
    id: policyId,
    organizationId: orgId,
    name: `E2E Escalation Policy ${Date.now()}`,
    position: 0,
    matchingRules: { severity: ["critical"] },
    isActive: true,
  },
});

const verifySteps = await prisma.policyEscalationStep.findMany({
  where: { policyId },
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| E2E tests use Drizzle for all DB operations | E2E tests use Prisma matching production | Phase 29 (Dec 2024) | Test infrastructure mirrors production exactly |
| `db:push` syncs Drizzle schema in CI | `prisma migrate deploy` runs migrations | Phase 30 (current) | Schema consistency between test and production |
| Mixed Drizzle/Prisma in auth-helpers | Pure Prisma in auth-helpers | Phase 29-02 | Eliminated dual-client complexity |
| Drizzle query builder syntax | Prisma's declarative query API | Phase 29 migration | Simpler queries, better type safety |

**Deprecated/outdated:**
- `db:push` for E2E test database setup — replaced by `prisma migrate deploy` to ensure schema matches production migrations
- Drizzle schema imports in E2E test files — replaced by Prisma client calls
- `getTestDb()` for auth operations — replaced by `getTestPrisma()` (Phase 29-02)

## Open Questions

1. **Should `getTestDb()` be removed entirely or kept for transition?**
   - What we know: All application code migrated to Prisma (Phase 29 complete), E2E test utilities still import Drizzle schemas
   - What's unclear: Whether any test utilities have valid reasons to keep Drizzle access
   - Recommendation: Keep `getTestDb()` temporarily during Phase 30 migration, remove in Phase 31 cleanup. Allows incremental validation — if a test breaks after migrating to Prisma, rollback is easy.

2. **Do job-helpers.ts and route-helpers.ts need schema changes?**
   - What we know: `job-helpers.ts` polls BullMQ job status and uses `pollDatabase` with DB queries. `route-helpers.ts` may have no DB imports.
   - What's unclear: Exact DB operations in these files (not fully analyzed)
   - Recommendation: Audit both files — if they import Drizzle schemas, migrate them; if they only use BullMQ APIs, leave unchanged.

3. **Should E2E tests run `prisma generate` in global-setup or rely on CI/package.json?**
   - What we know: `prisma generate` must run before tests. CI could run it in a build step, or global-setup could run it.
   - What's unclear: Best practice for monorepo/E2E separation
   - Recommendation: Run `prisma generate` as a CI pipeline step (before `pnpm install`), not in global-setup. Keeps test setup focused on data/workers, not code generation. Add to `.github/workflows/playwright.yml` after checkout.

## Sources

### Primary (HIGH confidence)
- `/Users/thomasburridge/Projects/Personal/near-irm/e2e/utils/cleanup.ts` — Comprehensive cleanup utility, 334 lines, FK-safe deletion order
- `/Users/thomasburridge/Projects/Personal/near-irm/e2e/utils/auth-helpers.ts` — Phase 29-02 Prisma migration patterns (completed)
- `/Users/thomasburridge/Projects/Personal/near-irm/e2e/utils/db-helpers.ts` — Dual client pattern (getTestDb + getTestPrisma)
- `/Users/thomasburridge/Projects/Personal/near-irm/.planning/phases/29-auth-migration/29-02-PLAN.md` — Drizzle to Prisma query mapping guide
- `/Users/thomasburridge/Projects/Personal/near-irm/.planning/phases/29-auth-migration/29-01-PLAN.md` — Better Auth adapter migration context
- `/Users/thomasburridge/Projects/Personal/near-irm/playwright.config.ts` — Test configuration and webServer setup
- `/Users/thomasburridge/Projects/Personal/near-irm/.github/workflows/playwright.yml` — CI pipeline configuration

### Secondary (MEDIUM confidence)
- Project structure via `Glob e2e/**/*.ts` — 40 test files identified, 17 infrastructure files
- Grep analysis — 11 files with Drizzle imports, 7 files already using Prisma in src/

### Tertiary (LOW confidence)
- None — all research based on local codebase analysis

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all libraries already in use, versions verified via package.json
- Architecture: HIGH — patterns established in Phase 29-02, proven working
- Pitfalls: HIGH — derived from actual Phase 29 migration experience and E2E test infrastructure

**Research date:** 2026-02-12
**Valid until:** 2026-03-12 (30 days — stable migration patterns, Prisma 7.4.0 is current)
