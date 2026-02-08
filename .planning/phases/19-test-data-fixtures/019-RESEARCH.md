# Phase 19: Test Data & Fixtures - Research

**Researched:** 2026-02-08
**Domain:** Playwright test fixtures, test data generation, parallel test execution
**Confidence:** HIGH

## Summary

Phase 19 builds authenticated and organization-scoped Playwright fixtures on top of Phase 18's infrastructure. The goal is to eliminate setup boilerplate from test bodies by providing pre-configured contexts (logged-in user, user with org/team) as fixtures. This requires worker-safe test data generation with unique prefixes, tRPC cache invalidation after database seeding, and schema-aware data factories.

The research confirms that all required patterns are well-established:
1. Playwright's fixture system supports worker-scoped and test-scoped authentication fixtures with established patterns
2. Worker isolation through `testInfo.workerIndex` enables parallel-safe data generation with unique prefixes
3. tRPC cache invalidation is straightforward via `queryClient.invalidateQueries()` or page reload
4. drizzle-seed officially supports MySQL and can handle complex schemas with foreign keys, though manual factories with faker.js remain a reliable fallback
5. Faker.js provides deterministic seeding for reproducible test data

**Primary recommendation:** Use Playwright worker-scoped fixtures for authenticated user context, test-scoped fixtures for organization setup, faker.js with worker-index-based seeds for deterministic data generation, and page reload as the simplest tRPC cache invalidation strategy.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @playwright/test | 1.58.2 (installed) | Test fixture system | Official Playwright testing framework with robust fixture support |
| @faker-js/faker | Latest stable | Realistic test data generation | Industry standard for generating fake data with deterministic seeding |
| drizzle-seed | Latest stable | Schema-aware data seeding | Official Drizzle ecosystem tool for generating test data from schemas |
| @tanstack/react-query | 5.90.18 (installed) | Client-side cache management | Already in use for tRPC, provides `queryClient.invalidateQueries()` |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| drizzle-orm | 0.45.1 (installed) | Database operations in fixtures | Already installed, use for direct DB access in fixtures |
| mysql2 | 3.16.1 (installed) | Database connection | Already installed, used by db-helpers.ts |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| drizzle-seed | Manual factories with faker.js | Manual factories give more control but require more code; drizzle-seed is schema-aware |
| Page reload for cache invalidation | programmatic `queryClient.invalidateQueries()` | Page reload is simpler and guarantees fresh state; programmatic invalidation is more granular |
| Worker-scoped auth fixture | Test-scoped auth fixture | Worker-scoped is faster (one login per worker); test-scoped is more isolated |

**Installation:**
```bash
pnpm add -D @faker-js/faker drizzle-seed
```

## Architecture Patterns

### Recommended Project Structure
```
e2e/
├── fixtures/
│   ├── base.ts                    # Base fixture with auto-cleanup (already exists)
│   ├── unauthenticated.ts        # Empty storage state (already exists)
│   ├── authenticated.ts          # Worker-scoped logged-in user
│   └── org-context.ts            # Test-scoped user + org + team
├── factories/
│   ├── user-factory.ts           # Generate user test data
│   ├── org-factory.ts            # Generate org/team test data
│   └── index.ts                  # Export all factories
├── utils/
│   ├── test-data.ts              # Simple generators (already exists)
│   ├── auth-helpers.ts           # Auth DB helpers (already exists)
│   ├── cleanup.ts                # FK-aware cleanup (already exists)
│   ├── db-helpers.ts             # Database connection (already exists)
│   └── cache-helpers.ts          # tRPC cache invalidation utilities (NEW)
└── tests/
    ├── auth/                     # Unauthenticated tests
    ├── dashboard/                # Authenticated tests
    └── org-settings/             # Org-context tests
```

### Pattern 1: Worker-Scoped Authenticated Fixture

**What:** Create a fixture that logs in once per worker process and stores authentication state in a worker-specific file. All tests in that worker reuse the authenticated session.

**When to use:** For tests that need a logged-in user but don't care about specific user properties or organization membership. Maximizes test speed by avoiding repeated logins.

**Example:**
```typescript
// e2e/fixtures/authenticated.ts
// Source: https://playwright.dev/docs/auth (worker-scoped authentication)
import { test as base, expect } from './base';
import fs from 'node:fs';
import path from 'node:path';
import { createTestUser } from '../utils/auth-helpers';
import { generateUserData } from '../factories/user-factory';

export const test = base.extend<{}, { workerStorageState: string }>({
  // Use the same storage state for all tests in this worker
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  // Authenticate once per worker
  workerStorageState: [async ({ browser }, use) => {
    const id = test.info().parallelIndex;
    const fileName = path.resolve(test.info().project.outputDir, `.auth/worker-${id}.json`);

    if (fs.existsSync(fileName)) {
      await use(fileName);
      return;
    }

    // Create unique user for this worker
    const userData = generateUserData(id);
    const { userId } = await createTestUser(
      userData.email,
      userData.password,
      userData.name,
      true // verified
    );

    // Perform login via UI
    const page = await browser.newPage({ storageState: undefined });
    await page.goto('/auth');
    await page.fill('#email', userData.email);
    await page.fill('#password', userData.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('/');

    // Save authentication state
    await page.context().storageState({ path: fileName });
    await page.close();
    await use(fileName);
  }, { scope: 'worker' }],
});

export { expect };
```

### Pattern 2: Test-Scoped Organization Context Fixture

**What:** Create a fixture that provides a fresh user + organization + team for each test. Uses database seeding for speed, then invalidates tRPC cache.

**When to use:** For tests that need multi-tenant context (user belonging to an organization with teams). Each test gets isolated data.

**Example:**
```typescript
// e2e/fixtures/org-context.ts
import { test as authenticatedTest, expect } from './authenticated';
import { generateOrgData } from '../factories/org-factory';
import { seedOrgContext } from '../utils/seed-helpers';
import { invalidateAllQueries } from '../utils/cache-helpers';

interface OrgContext {
  userId: string;
  orgId: string;
  teamId: string;
  orgName: string;
}

export const test = authenticatedTest.extend<{ orgContext: OrgContext }>({
  orgContext: async ({ page, testId }, use) => {
    // Generate unique org data for this test
    const orgData = generateOrgData(testId);

    // Seed database directly (faster than UI interactions)
    const context = await seedOrgContext(orgData);

    // Invalidate tRPC cache - simplest: reload page
    await page.reload();
    // Alternative: await invalidateAllQueries(page);

    await use(context);

    // Cleanup handled by base fixture's auto-cleanup
  },
});

export { expect };
```

### Pattern 3: Worker-Safe Test Data Generation with Faker

**What:** Generate deterministic, unique test data using faker.js with worker-index-based seeds. Each worker gets a different seed, preventing data collisions in parallel execution.

**When to use:** For all test data generation to ensure reproducibility and parallel safety.

**Example:**
```typescript
// e2e/factories/user-factory.ts
// Source: https://github.com/faker-js/faker (seeded tests)
import { faker } from '@faker-js/faker';

/**
 * Generate user test data with worker-specific seed for parallel safety.
 *
 * @param workerIndex - Playwright worker index (from testInfo.workerIndex)
 * @param suffix - Optional unique suffix for multiple users per worker
 */
export function generateUserData(workerIndex: number, suffix?: string) {
  // Deterministic seed: worker index + optional suffix
  const seed = workerIndex * 1000 + (suffix ? parseInt(suffix, 10) : 0);
  faker.seed(seed);

  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();

  return {
    email: `worker${workerIndex}${suffix ? `-${suffix}` : ''}@e2e-test.local`,
    name: `${firstName} ${lastName}`,
    password: 'TestPassword123!',
    firstName,
    lastName,
  };
}

/**
 * Generate multiple users for a worker.
 */
export function generateUsers(workerIndex: number, count: number) {
  return Array.from({ length: count }, (_, i) =>
    generateUserData(workerIndex, i.toString())
  );
}
```

### Pattern 4: tRPC Cache Invalidation After Database Seeding

**What:** After seeding data directly into the database, ensure the browser's tRPC/React Query cache is invalidated so queries refetch fresh data.

**When to use:** Whenever a fixture seeds data via database helpers and the test will navigate to a page that displays that data.

**Example:**
```typescript
// e2e/utils/cache-helpers.ts
// Source: https://github.com/tanstack/query (invalidateQueries)
import type { Page } from '@playwright/test';

/**
 * Invalidate all tRPC queries by reloading the page.
 * Simplest and most reliable approach for E2E tests.
 */
export async function invalidateByReload(page: Page): Promise<void> {
  await page.reload();
  // Wait for hydration to ensure tRPC queries have refetched
  await page.waitForSelector('[data-hydration-marker="hydrated"]', { timeout: 10_000 });
}

/**
 * Programmatically invalidate specific tRPC queries via browser console.
 * More granular but requires access to queryClient.
 *
 * Alternative approach - less common for E2E tests.
 */
export async function invalidateQueries(page: Page, queryKey?: string[]): Promise<void> {
  await page.evaluate((key) => {
    // Access global queryClient if exposed
    const queryClient = (window as any).__REACT_QUERY_CLIENT__;
    if (queryClient) {
      if (key) {
        queryClient.invalidateQueries({ queryKey: key });
      } else {
        queryClient.invalidateQueries(); // Invalidate all
      }
    }
  }, queryKey);

  // Wait for refetch to complete
  await page.waitForTimeout(500);
}

/**
 * Clear all React Query cache.
 * Nuclear option - use when you want truly fresh state.
 */
export async function clearCache(page: Page): Promise<void> {
  await page.evaluate(() => {
    const queryClient = (window as any).__REACT_QUERY_CLIENT__;
    if (queryClient) {
      queryClient.clear();
    }
  });
}
```

**Recommendation:** Use `invalidateByReload()` as the default strategy. It's simple, reliable, and guarantees fresh tRPC state. Only use programmatic invalidation if you need to preserve page state.

### Pattern 5: Schema-Aware Data Seeding with drizzle-seed

**What:** Use drizzle-seed to generate realistic test data that respects schema constraints (foreign keys, unique constraints, data types).

**When to use:** For complex data setup that involves multiple related tables. Falls back to manual factories with faker.js if drizzle-seed doesn't handle edge cases.

**Example:**
```typescript
// e2e/utils/seed-helpers.ts
// Source: https://orm.drizzle.team/docs/seed-overview
import { seed } from 'drizzle-seed';
import { getTestDb } from './db-helpers';
import * as schema from '../../src/server/db/schema';

/**
 * Seed organization context: user + org + team
 */
export async function seedOrgContext(data: {
  userId: string;
  email: string;
  name: string;
  orgName: string;
  teamName: string;
}) {
  const db = await getTestDb();

  // Option 1: Use drizzle-seed for complex scenarios
  await seed(db, {
    organizations: schema.organization,
    teams: schema.teams,
    members: schema.member,
  }).refine((funcs) => ({
    organizations: {
      count: 1,
      columns: {
        name: funcs.default({ defaultValue: data.orgName }),
        slug: funcs.default({ defaultValue: data.orgName.toLowerCase() }),
      },
    },
    teams: {
      count: 1,
      columns: {
        name: funcs.default({ defaultValue: data.teamName }),
      },
    },
  }));

  // Option 2: Manual insert with Drizzle (simpler for single records)
  const [org] = await db.insert(schema.organization).values({
    name: data.orgName,
    slug: data.orgName.toLowerCase(),
  }).returning();

  const [team] = await db.insert(schema.teams).values({
    name: data.teamName,
    organizationId: org.id,
  }).returning();

  await db.insert(schema.member).values({
    userId: data.userId,
    organizationId: org.id,
    role: 'owner',
  });

  return {
    userId: data.userId,
    orgId: org.id,
    teamId: team.id,
    orgName: org.name,
  };
}
```

### Anti-Patterns to Avoid

- **Sharing auth state across workers:** Each worker should have its own auth state file. Use `parallelIndex` not a global state file.
- **Hard-coded test data without worker prefix:** Always include worker index in data identifiers to prevent parallel collisions.
- **Relying on tRPC cache after DB seeding:** Always invalidate or reload after direct database changes.
- **Creating users via UI in every test:** Use worker-scoped fixtures or database seeding for speed.
- **Not cleaning up test data:** Base fixture auto-cleanup handles this, but fixtures should document any special cleanup needs.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Test data generation with realistic values | Custom random string generators | faker.js | Faker provides hundreds of realistic data generators (names, emails, addresses) with locale support and deterministic seeding |
| Worker-scoped authentication | Custom session management | Playwright's worker-scoped fixtures | Built-in fixture scoping handles setup/teardown lifecycle and worker isolation automatically |
| tRPC cache invalidation | Custom cache management | Page reload or queryClient.invalidateQueries() | Simple, reliable patterns already proven in production apps |
| Database seeding with FK relationships | Manual insert ordering logic | drizzle-seed or manual Drizzle queries | drizzle-seed analyzes schema for correct order; manual Drizzle gives explicit control |
| Parallel-safe unique identifiers | Random UUIDs | workerIndex-based prefixes | Deterministic worker-based prefixes prevent collisions and make debugging easier |

**Key insight:** Test infrastructure patterns are mature and well-documented. The Playwright ecosystem provides battle-tested solutions for authentication, fixtures, and parallel execution. Don't reinvent these wheels.

## Common Pitfalls

### Pitfall 1: Stale tRPC Cache After Database Seeding

**What goes wrong:** A fixture seeds data directly into the database, but when the test navigates to a page, it shows stale data because tRPC queries are still cached from a previous test or initial page load.

**Why it happens:** React Query (used by tRPC) caches query results in memory. Direct database changes don't automatically invalidate the client-side cache.

**How to avoid:**
1. Always reload the page after database seeding: `await page.reload()`
2. Wait for hydration to complete: `await page.waitForSelector('[data-hydration-marker="hydrated"]')`
3. Alternative: Programmatically invalidate queries if you've exposed queryClient globally

**Warning signs:**
- Tests show "no data" or old data after fixture setup
- Tests pass individually but fail when run in parallel
- Flaky tests that depend on cache state from previous tests

### Pitfall 2: Data Collisions in Parallel Execution

**What goes wrong:** Multiple test workers create users or organizations with the same email/name, causing unique constraint violations or tests reading each other's data.

**Why it happens:** Test data generators use random values or timestamps without considering worker isolation.

**How to avoid:**
1. Always include `workerIndex` in unique identifiers: `worker${workerIndex}@e2e-test.local`
2. Use deterministic seeds based on worker index: `faker.seed(workerIndex * 1000)`
3. Verify parallel safety by running tests with `--workers=4` in CI

**Warning signs:**
- Tests pass with `--workers=1` but fail with multiple workers
- Database unique constraint errors in test logs
- Intermittent failures that are hard to reproduce

### Pitfall 3: Worker-Scoped Fixture Runs for Every Test

**What goes wrong:** A fixture intended to run once per worker actually runs for every test, causing slow test execution and excessive database operations.

**Why it happens:** Forgetting to add `{ scope: 'worker' }` option when defining the fixture.

**How to avoid:**
```typescript
// ❌ Wrong - runs per test
workerStorageState: async ({ browser }, use) => { ... }

// ✅ Correct - runs per worker
workerStorageState: [async ({ browser }, use) => { ... }, { scope: 'worker' }]
```

**Warning signs:**
- Slow test execution even with parallel workers
- Multiple "Creating test user" log messages per worker
- Unnecessary database cleanup between tests

### Pitfall 4: drizzle-seed Doesn't Handle Edge Cases

**What goes wrong:** drizzle-seed fails with complex schema patterns (self-referencing FKs, cyclic dependencies, MySQL-specific types).

**Why it happens:** drizzle-seed is relatively new and may not handle all edge cases, especially with MySQL schemas.

**How to avoid:**
1. Test drizzle-seed with your actual schema in a spike
2. Have a fallback plan: manual Drizzle insert queries with faker.js
3. Document which tables use drizzle-seed vs. manual factories

**Warning signs:**
- drizzle-seed throws foreign key constraint errors
- Generated data doesn't match expected types
- Schema analysis takes unusually long or hangs

**Mitigation:** The blocker concern mentions drizzle-seed maturity. Research shows it officially supports MySQL, but manual factories remain a solid fallback. Start with drizzle-seed for tables with simple relationships, use manual factories for complex cases.

### Pitfall 5: Fixture Cleanup Doesn't Run

**What goes wrong:** Test data accumulates in the database because fixture cleanup logic never executes.

**Why it happens:**
- Forgetting that auto-fixtures run cleanup even if tests fail
- Not understanding fixture teardown order (test fixtures clean up before worker fixtures)

**How to avoid:**
1. Use base fixture's auto-cleanup for email-pattern-based deletion (already implemented)
2. Worker-scoped fixtures should clean up their user in teardown (after `use()` call)
3. Test that cleanup runs by checking database after test suite

**Warning signs:**
- Database grows indefinitely during test development
- Tests fail due to "user already exists" errors on retry
- Cleanup errors in test output

## Code Examples

Verified patterns from official sources:

### Worker-Scoped Authentication with Storage State
```typescript
// Source: https://playwright.dev/docs/auth
import { test as base, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

export const test = base.extend<{}, { workerStorageState: string }>({
  storageState: ({ workerStorageState }, use) => use(workerStorageState),

  workerStorageState: [async ({ browser }, use) => {
    const id = test.info().parallelIndex;
    const fileName = path.resolve(test.info().project.outputDir, `.auth/worker-${id}.json`);

    if (fs.existsSync(fileName)) {
      await use(fileName);
      return;
    }

    const page = await browser.newPage({ storageState: undefined });

    // Acquire unique account (database helper)
    const account = await acquireAccount(id);

    // Perform login
    await page.goto('http://localhost:3000/auth');
    await page.fill('#email', account.email);
    await page.fill('#password', account.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('http://localhost:3000/');

    await page.context().storageState({ path: fileName });
    await page.close();
    await use(fileName);
  }, { scope: 'worker' }],
});
```

### Deterministic Faker Data with Worker-Based Seed
```typescript
// Source: https://github.com/faker-js/faker (seeded tests)
import { faker } from '@faker-js/faker';

export function generateUserData(workerIndex: number, suffix = '') {
  // Seed ensures same worker always gets same data
  faker.seed(workerIndex * 1000 + (suffix ? parseInt(suffix, 10) : 0));

  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();

  return {
    email: `worker${workerIndex}${suffix}@e2e-test.local`,
    name: `${firstName} ${lastName}`,
    password: 'TestPassword123!',
    firstName,
    lastName,
  };
}
```

### Invalidate All Queries with TanStack Query
```typescript
// Source: https://github.com/tanstack/query (invalidateQueries)
import { Page } from '@playwright/test';

export async function invalidateAllQueries(page: Page): Promise<void> {
  // Simplest approach: reload page
  await page.reload();

  // Alternative: programmatic invalidation
  await page.evaluate(() => {
    const queryClient = (window as any).__REACT_QUERY_CLIENT__;
    if (queryClient) {
      queryClient.invalidateQueries(); // Invalidate all cached queries
    }
  });
}

export async function invalidateSpecificQuery(page: Page, queryKey: string[]): Promise<void> {
  await page.evaluate((key) => {
    const queryClient = (window as any).__REACT_QUERY_CLIENT__;
    if (queryClient) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  }, queryKey);
}
```

### Complex Data Seeding with drizzle-seed
```typescript
// Source: https://orm.drizzle.team/docs/seed-overview
import { seed } from 'drizzle-seed';
import * as schema from './schema';

await seed(db, schema).refine((funcs) => ({
  users: {
    count: 10,
    columns: {
      name: funcs.fullName(),
      email: funcs.email(),
    },
  },
  organizations: {
    count: 5,
    columns: {
      name: funcs.companyName(),
      slug: funcs.valuesFromArray({
        values: ['org-1', 'org-2', 'org-3', 'org-4', 'org-5']
      }),
    },
  },
  teams: {
    count: 15,
    columns: {
      name: funcs.jobTitle(),
    },
  },
}));
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Global auth state file | Worker-scoped storage state files | Playwright 1.20+ (2022) | Each worker has isolated auth, preventing race conditions |
| Manual cache clearing | queryClient.invalidateQueries() | React Query v3+ (2021) | Declarative cache management with granular control |
| Hard-coded test data | faker.js with deterministic seeds | Established practice (2020+) | Reproducible tests with realistic data |
| UI-driven test setup | Database seeding with fixtures | Modern E2E best practice (2023+) | 10-100x faster test execution |
| Sequential test execution | Parallel workers with data isolation | Playwright default (2020+) | Faster CI feedback with proper isolation patterns |

**Deprecated/outdated:**
- **Per-test authentication:** Worker-scoped fixtures are now standard for auth state
- **Random test data without seeds:** Deterministic seeding is the new baseline for reproducible tests
- **Manual cache management:** React Query's invalidation APIs replaced manual workarounds
- **Ignoring parallel execution:** All modern E2E frameworks expect parallel by default

## Open Questions

1. **drizzle-seed MySQL maturity with complex schemas**
   - What we know: drizzle-seed officially supports MySQL and handles foreign keys
   - What's unclear: Whether it handles all edge cases in near-irm's schema (self-referencing FKs, cyclic dependencies, MySQL-specific types)
   - Recommendation: Spike drizzle-seed with actual schema, fall back to manual factories with faker.js if needed. Both approaches are valid.

2. **Optimal cache invalidation strategy**
   - What we know: Page reload is simplest and most reliable; programmatic invalidation is more granular
   - What's unclear: Whether programmatic invalidation provides meaningful benefits for E2E tests
   - Recommendation: Start with page reload (simple, works), only use programmatic if tests need to preserve page state across seeding operations.

3. **Worker-scoped vs. test-scoped org context**
   - What we know: Worker-scoped is faster (one setup per worker), test-scoped is more isolated
   - What's unclear: Whether org context tests benefit from shared org data across tests
   - Recommendation: Use test-scoped for org context (each test gets fresh org/team) to maximize isolation and prevent test interdependencies.

## Sources

### Primary (HIGH confidence)
- [Playwright Test Fixtures](https://playwright.dev/docs/test-fixtures) - Fixture system, worker-scoped patterns
- [Playwright Authentication](https://playwright.dev/docs/auth) - Worker-scoped storage state pattern
- [Faker.js Seeded Tests](https://github.com/faker-js/faker) - Deterministic data generation
- [TanStack Query Invalidation](https://github.com/tanstack/query) - Cache invalidation APIs
- [drizzle-seed Overview](https://orm.drizzle.team/docs/seed-overview) - Schema-aware seeding
- [Playwright Parallelism](https://playwright.dev/docs/test-parallel) - Worker isolation, workerIndex

### Secondary (MEDIUM confidence)
- [Ultimate QA: Test Data Strategy for Parallel Automation](https://ultimateqa.com/a-test-data-strategy-for-parallel-automation-in-playwright/) - Parallel data patterns
- [Checkly: Playwright Parallel Testing](https://www.checklyhq.com/docs/learn/playwright/testing-in-parallel/) - Worker-based isolation strategies
- [BrowserStack: Playwright Parallel Tests](https://www.browserstack.com/guide/playwright-parallel-test) - Best practices for parallel execution

### Tertiary (LOW confidence)
- tRPC cache invalidation discussions (Discord, GitHub issues) - Community patterns, not official docs
- drizzle-seed with MySQL discussions - Anecdotal evidence of MySQL support, no comprehensive production reports

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries are well-established with mature APIs
- Architecture: HIGH - Patterns verified from official Playwright and TanStack Query docs
- Pitfalls: HIGH - Common issues documented in official best practices guides
- drizzle-seed maturity: MEDIUM - Official MySQL support confirmed, but edge case handling needs validation

**Research date:** 2026-02-08
**Valid until:** 2026-03-08 (30 days - stable domain, patterns unlikely to change)
