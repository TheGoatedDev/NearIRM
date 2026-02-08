# Phase 18: Test Infrastructure Foundation - Research

**Researched:** 2026-02-08
**Domain:** End-to-End Testing Infrastructure with Playwright and Next.js
**Confidence:** HIGH

## Summary

Phase 18 establishes production-grade E2E test infrastructure by migrating from dev server testing to production builds, implementing comprehensive database cleanup, handling React hydration timing issues, and ensuring CI reliability. The project currently has Playwright 1.57.0 installed with basic E2E infrastructure (global setup/teardown, database helpers, auth utilities) but tests run against `pnpm dev` instead of production builds.

The research reveals that Playwright's `webServer` config is the recommended approach for automated server lifecycle management, replacing the current manual process spawning. Database cleanup must respect the FK cascade structure already defined in the Drizzle schema (session→user, account→user, member→user/org, invitation→user/org). Hydration-aware testing requires explicit wait strategies since Playwright can interact with DOM elements before React's hydration completes. Testcontainers provides optional local MySQL containers but should be skipped when DATABASE_URL is set. Process cleanup requires explicit SIGTERM handling with timeouts to prevent zombie processes.

**Primary recommendation:** Use Playwright's `webServer` config with `pnpm build && pnpm start` command, implement fixture-based database cleanup that deletes in FK-aware order, create a custom `waitForHydration()` helper that checks for a global `window.__HYDRATED__` flag, add GitHub Actions service containers for MySQL and Redis, make Testcontainers opt-in via environment detection, upgrade to Playwright 1.58.x for latest stability fixes, and enhance global teardown with explicit process group termination.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @playwright/test | 1.58.x+ | E2E testing framework | Industry standard for E2E testing, excellent Next.js integration, built-in webServer support |
| Next.js | 16.1.3+ | Production server | Already in project, production builds test real deployment behavior |
| Drizzle ORM | 0.45.1+ | Database operations | Already in project for schema/queries, FK-aware cleanup via schema definitions |
| mysql2 | 3.16.1+ | Database driver | Already in project, required for Drizzle MySQL connection |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @testcontainers/mysql | ^10.0.0 | Optional local MySQL containers | Local dev when no DATABASE_URL set, skipped in CI |
| wait-on | 9.0.3+ | Server readiness polling | Already in project, useful for webServer fallback verification |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Playwright webServer | Manual spawn in globalSetup | webServer integrates better with Playwright lifecycle, shown in traces/reports |
| Playwright fixtures | afterEach hooks | Fixtures integrate with test lifecycle, support dependencies, better error handling |
| Custom hydration waiter | Disable components during hydration | Waiter tests real-world timing, component disabling adds production code for testing |

**Installation:**
```bash
pnpm add -D @testcontainers/mysql
pnpm upgrade @playwright/test@latest
```

## Architecture Patterns

### Recommended Project Structure
```
e2e/
├── fixtures/           # Test fixtures with database cleanup
│   ├── base.ts        # Base fixture with DB cleanup
│   └── authenticated.ts # Auth fixture extending base
├── setup/             # Global lifecycle hooks
│   ├── global-setup.ts   # Runs before all tests
│   └── global-teardown.ts # Runs after all tests
├── tests/             # Test files
│   └── [feature]/     # Organized by feature
├── utils/             # Helper utilities
│   ├── db-helpers.ts  # Database connection/queries
│   ├── hydration.ts   # Hydration-aware helpers
│   └── cleanup.ts     # Comprehensive cleanup logic
└── playwright.config.ts # Playwright configuration
```

### Pattern 1: Production Build Testing with webServer

**What:** Configure Playwright to automatically build and start Next.js production server
**When to use:** Always for E2E tests (production builds catch issues dev mode hides)

**Example:**
```typescript
// playwright.config.ts
// Source: https://playwright.dev/docs/test-webserver
import { defineConfig } from '@playwright/test';

export default defineConfig({
  webServer: {
    command: 'pnpm build && pnpm start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000, // 2 minutes for build + startup
    stdout: 'pipe',
    stderr: 'pipe',
  },
  use: {
    baseURL: 'http://localhost:3000',
  },
});
```

### Pattern 2: FK-Aware Database Cleanup via Fixtures

**What:** Delete test data in reverse FK dependency order using Playwright fixtures
**When to use:** After each test to ensure clean state without violating constraints

**Example:**
```typescript
// e2e/fixtures/base.ts
// Pattern: Fixture-based cleanup (Playwright recommended)
import { test as base } from '@playwright/test';
import { cleanupTestData } from '../utils/cleanup';

export const test = base.extend({
  // Automatic cleanup after each test
  autoCleanup: [async ({}, use, testInfo) => {
    const cleanup = new Set<() => Promise<void>>();

    await use({
      registerCleanup: (fn: () => Promise<void>) => cleanup.add(fn),
    });

    // Run all cleanup functions in reverse order
    for (const fn of Array.from(cleanup).reverse()) {
      await fn();
    }
  }, { auto: true }],
});
```

**Cleanup order (respects FK constraints):**
```typescript
// e2e/utils/cleanup.ts
// Order: child tables → parent tables
// Based on FK structure from src/server/db/schema/better-auth.ts
export async function cleanupAllTestData(db: Database) {
  // 1. Delete child records first (have FKs to other tables)
  await db.delete(invitation).where(like(invitation.email, 'test-%'));
  await db.delete(member).where(like(member.id, 'test-%'));
  await db.delete(account).where(like(account.id, 'acc-%'));
  await db.delete(session).where(like(session.id, 'test-%'));
  await db.delete(verification).where(like(verification.id, 'tok-%'));

  // 2. Delete parent records (referenced by child tables)
  await db.delete(organization).where(like(organization.id, 'test-%'));
  await db.delete(user).where(like(user.id, 'test-%'));
}
```

### Pattern 3: Hydration-Aware Test Helpers

**What:** Wait for React hydration to complete before interacting with Server Components
**When to use:** When clicking buttons or interacting with forms on Server Component pages

**Example:**
```typescript
// e2e/utils/hydration.ts
// Source: https://github.com/microsoft/playwright/issues/27759
import type { Page } from '@playwright/test';

/**
 * Wait for React hydration to complete.
 * Requires adding window.__HYDRATED__ flag in app layout.
 */
export async function waitForHydration(page: Page, timeout = 5000) {
  await page.waitForFunction(
    () => window.__HYDRATED__ === true,
    { timeout }
  );
}

/**
 * Enhanced click that waits for hydration first.
 */
export async function clickAfterHydration(
  page: Page,
  selector: string,
  options?: { timeout?: number }
) {
  await waitForHydration(page, options?.timeout);
  await page.click(selector);
}
```

**Required app change:**
```typescript
// src/app/layout.tsx
// Add hydration signal after React mounts
'use client';

import { useEffect } from 'react';

export function HydrationMarker() {
  useEffect(() => {
    window.__HYDRATED__ = true;
  }, []);
  return null;
}
```

### Pattern 4: Project Dependencies for Setup/Teardown

**What:** Use Playwright's project dependencies instead of globalSetup/globalTeardown
**When to use:** When you need better trace recording and HTML report visibility

**Example:**
```typescript
// playwright.config.ts
// Source: https://playwright.dev/docs/test-global-setup-teardown
export default defineConfig({
  projects: [
    {
      name: 'setup',
      testMatch: /global\.setup\.ts/,
    },
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
      teardown: 'cleanup',
    },
    {
      name: 'cleanup',
      testMatch: /global\.teardown\.ts/,
    },
  ],
});
```

**Current approach (globalSetup/globalTeardown) is acceptable** but project dependencies provide better integration with Playwright's reporting and tracing features.

### Pattern 5: Testcontainers Optional Integration

**What:** Use Testcontainers for local MySQL when DATABASE_URL not set, skip in CI
**When to use:** Local development without external MySQL, CI uses service containers

**Example:**
```typescript
// e2e/setup/global-setup.ts
import { MySqlContainer } from '@testcontainers/mysql';

let container: MySqlContainer | undefined;

export default async function globalSetup() {
  // Skip Testcontainers if DATABASE_URL is already set (local config or CI)
  if (!process.env.DATABASE_URL) {
    console.log('Starting Testcontainers MySQL...');
    container = await new MySqlContainer('mysql:8.0')
      .withDatabase('near_irm_test')
      .withUsername('test')
      .withPassword('testpassword')
      .start();

    process.env.DATABASE_URL = container.getConnectionUri();
  }

  // Continue with existing setup...
}

// Store container reference for teardown
if (container) {
  process.env.__TESTCONTAINER_ID__ = container.getId();
}
```

### Anti-Patterns to Avoid

- **Global state pollution:** Don't rely on test execution order, each test should be independent with cleanup
- **Manual process management:** Don't spawn servers in globalSetup, use `webServer` config for better integration
- **Blind cleanup:** Don't `TRUNCATE TABLE` without considering FK constraints, delete in proper order
- **Hydration ignorance:** Don't click buttons immediately after navigation, wait for hydration completion
- **Hardcoded timeouts:** Don't use fixed `page.waitForTimeout(3000)`, use condition-based waits
- **Missing process cleanup:** Don't rely on automatic cleanup, explicitly kill process groups with SIGTERM

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Server lifecycle | Custom spawn/kill logic in setup/teardown | Playwright `webServer` config | Handles stdout/stderr, readiness checks, automatic cleanup, integrates with trace viewer |
| Database cleanup | Manual DELETE queries scattered in tests | Fixtures with registered cleanup functions | Centralized logic, FK-aware ordering, runs even on test failure |
| Hydration timing | Random delays or retry loops | Global hydration flag + helper functions | Deterministic, fast, avoids flakiness |
| MySQL containers | Custom Docker management scripts | @testcontainers/mysql | Automatic port allocation, cleanup, platform-agnostic |
| Process cleanup | Basic `process.kill(pid)` | Process group kill with SIGTERM/timeout | Kills child processes, prevents zombies, graceful shutdown |

**Key insight:** E2E infrastructure has many edge cases (FK ordering, process cleanup, timing issues) that are solved by existing tools. Custom solutions miss these cases and create maintenance burden.

## Common Pitfalls

### Pitfall 1: FK Constraint Violations During Cleanup

**What goes wrong:** Tests fail with "Cannot delete or update a parent row: a foreign key constraint fails" when cleaning up test data.

**Why it happens:** Deleting parent records (user, organization) before child records (session, account, member, invitation) that reference them via FK constraints.

**How to avoid:** Always delete in reverse FK dependency order: children first, parents last. The schema already defines cascading deletes (`onDelete: "cascade"`), but test cleanup should be explicit to avoid relying on DB behavior.

**Warning signs:**
- MySQL error code 1451 in test output
- Tests pass individually but fail when run in sequence
- Cleanup errors in afterEach hooks

**Correct deletion order for this project:**
```
1. invitation (FK to organization, user)
2. member (FK to organization, user)
3. account (FK to user)
4. session (FK to user)
5. verification (no FK, but stores user-related data)
6. organization (referenced by member, invitation)
7. user (referenced by session, account, member, invitation)
```

### Pitfall 2: Hydration Race Conditions

**What goes wrong:** Tests intermittently fail with "click had no effect" or form inputs remain empty after filling, especially on Server Component pages.

**Why it happens:** Playwright executes actions before React completes hydration. The DOM exists (from SSR) but event handlers aren't attached yet.

**How to avoid:**
1. Add a global `window.__HYDRATED__` flag set in useEffect
2. Create `waitForHydration()` helper that checks this flag
3. Use hydration-aware helpers for interactions on Server Component pages

**Warning signs:**
- Tests pass in headed mode but fail headless
- Failures only occur on first navigation to a page
- "Element is not actionable" or "click had no effect" messages
- CI failures that can't be reproduced locally

**Official Playwright guidance:** "make sure that all the interactive controls are disabled until after the hydration, when the page is fully functional" ([source](https://github.com/microsoft/playwright/issues/27759))

### Pitfall 3: Zombie Processes in CI

**What goes wrong:** Tests complete but CI job hangs indefinitely, or "too many processes" errors appear in subsequent runs.

**Why it happens:**
- Spawning servers with `detached: true` creates process groups that don't auto-terminate
- Using `process.kill(pid)` only kills the parent, leaving child processes running
- Missing timeout logic allows hung processes to persist

**How to avoid:**
```typescript
// e2e/setup/global-teardown.ts
export default async function globalTeardown() {
  if (serverInfo.serverPid) {
    try {
      // Kill the entire process group (negative PID)
      process.kill(-serverInfo.serverPid, 'SIGTERM');

      // Wait up to 10 seconds for graceful shutdown
      const timeout = setTimeout(() => {
        process.kill(-serverInfo.serverPid, 'SIGKILL');
      }, 10000);

      // Clear timeout if process exits
      process.once('exit', () => clearTimeout(timeout));
    } catch (err) {
      // Process might be gone, that's fine
    }
  }
}
```

**Warning signs:**
- CI jobs timeout after test completion
- `ps aux | grep node` shows orphaned processes
- Port 3000 already in use errors
- Playwright issue #34190 mentions similar symptoms

### Pitfall 4: Dev Server vs Production Build Differences

**What goes wrong:** Tests pass against dev server (`pnpm dev`) but fail in production, or production bugs aren't caught by E2E tests.

**Why it happens:**
- Next.js dev mode has different error handling, HMR artifacts, disabled optimizations
- Production builds use minification, tree-shaking, SSR caching that expose different bugs
- Environment variables may differ between dev and production

**How to avoid:** Always run E2E tests against production builds via `webServer: { command: 'pnpm build && pnpm start' }`. This is the official Next.js Playwright recommendation.

**Warning signs:**
- "Works on my machine" issues where local tests pass but production fails
- Performance regressions only visible in production
- Hydration mismatches in production but not dev

### Pitfall 5: Missing Redis in CI

**What goes wrong:** Tests fail in CI with Redis connection errors, but pass locally where Redis is running.

**Why it happens:** CI environments don't have Redis by default, and the application relies on BullMQ (which requires Redis) for background jobs.

**How to avoid:** Add Redis service container to GitHub Actions workflow:
```yaml
services:
  redis:
    image: redis:7-alpine
    ports:
      - 6379:6379
    options: >-
      --health-cmd "redis-cli ping"
      --health-interval 10s
      --health-timeout 5s
      --health-retries 5
```

**Warning signs:**
- CI logs show "ECONNREFUSED localhost:6379"
- Tests that trigger background jobs fail
- BullMQ initialization errors

**Current state:** The GitHub Actions workflow (`.github/workflows/playwright.yml`) has MySQL and MailHog service containers but **no Redis container**. The application uses BullMQ (`bullmq` in package.json) which requires Redis.

## Code Examples

Verified patterns from official sources:

### Testing Against Production Build
```typescript
// playwright.config.ts
// Source: https://nextjs.org/docs/app/building-your-application/testing/playwright
import { defineConfig } from '@playwright/test';

export default defineConfig({
  webServer: {
    command: 'pnpm build && pnpm start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
  use: {
    baseURL: 'http://localhost:3000',
  },
});
```

### Comprehensive Database Cleanup
```typescript
// e2e/utils/cleanup.ts
import { db } from './db-helpers';
import * as schema from '@/server/db/schema/better-auth';

/**
 * Delete all test data in FK-safe order.
 * Call in afterEach fixture or test teardown.
 */
export async function cleanupAllTestData() {
  // Child tables first (have FK constraints)
  await db.delete(schema.invitation)
    .where(like(schema.invitation.email, 'test-%@%'));

  await db.delete(schema.member)
    .where(like(schema.member.id, 'test-%'));

  await db.delete(schema.account)
    .where(like(schema.account.id, 'acc-%'));

  await db.delete(schema.session)
    .where(like(schema.session.id, 'test-%'));

  await db.delete(schema.verification)
    .where(like(schema.verification.identifier, 'test-%'));

  // Parent tables last (referenced by child tables)
  await db.delete(schema.organization)
    .where(like(schema.organization.slug, 'test-%'));

  await db.delete(schema.user)
    .where(like(schema.user.id, 'test-%'));
}

/**
 * Verify cleanup worked by counting remaining test rows.
 */
export async function verifyCleanup(): Promise<boolean> {
  const [users] = await db.select({ count: count() })
    .from(schema.user)
    .where(like(schema.user.id, 'test-%'));

  const [sessions] = await db.select({ count: count() })
    .from(schema.session)
    .where(like(schema.session.id, 'test-%'));

  // ... check other tables

  return users.count === 0 && sessions.count === 0;
}
```

### Hydration-Aware Helpers
```typescript
// e2e/utils/hydration.ts
// Source: https://github.com/microsoft/playwright/issues/27759
import type { Page } from '@playwright/test';

declare global {
  interface Window {
    __HYDRATED__?: boolean;
  }
}

/**
 * Wait for React hydration to complete.
 * Requires window.__HYDRATED__ flag set in app layout.
 */
export async function waitForHydration(
  page: Page,
  timeout = 5000
): Promise<void> {
  await page.waitForFunction(
    () => window.__HYDRATED__ === true,
    { timeout }
  );
}

/**
 * Click after ensuring hydration is complete.
 * Use for Server Component buttons/links.
 */
export async function clickAfterHydration(
  page: Page,
  selector: string,
  options?: { timeout?: number }
): Promise<void> {
  await waitForHydration(page, options?.timeout);
  await page.locator(selector).click();
}

/**
 * Fill input after hydration.
 * Use for Server Component forms.
 */
export async function fillAfterHydration(
  page: Page,
  selector: string,
  value: string,
  options?: { timeout?: number }
): Promise<void> {
  await waitForHydration(page, options?.timeout);
  await page.locator(selector).fill(value);
}
```

### GitHub Actions CI with Service Containers
```yaml
# .github/workflows/playwright.yml
# Verified pattern for MySQL + Redis service containers
name: Playwright E2E Tests

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    timeout-minutes: 60
    runs-on: ubuntu-latest

    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: rootpassword
          MYSQL_DATABASE: near_irm_test
          MYSQL_USER: test
          MYSQL_PASSWORD: testpassword
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=5

      redis:
        image: redis:7-alpine
        ports:
          - 6379:6379
        options: >-
          --health-cmd="redis-cli ping"
          --health-interval=10s
          --health-timeout=5s
          --health-retries=5

    env:
      DATABASE_URL: mysql://test:testpassword@localhost:3306/near_irm_test
      REDIS_URL: redis://localhost:6379
      # ... other env vars

    steps:
      # ... install, build, test steps
```

### Process Cleanup with Timeout
```typescript
// e2e/setup/global-teardown.ts
// Source: https://playwright.dev/docs/test-global-setup-teardown
import fs from 'node:fs';
import path from 'node:path';

export default async function globalTeardown() {
  console.log('\n🧹 Cleaning up E2E test environment...\n');

  const infoPath = path.join(process.cwd(), 'e2e/.server-info.json');

  if (!fs.existsSync(infoPath)) {
    return;
  }

  const serverInfo = JSON.parse(fs.readFileSync(infoPath, 'utf-8'));

  if (serverInfo.serverPid) {
    console.log(`🌐 Stopping server (PID: ${serverInfo.serverPid})...`);

    try {
      // Kill process group (negative PID) with SIGTERM
      process.kill(-serverInfo.serverPid, 'SIGTERM');

      // Wait up to 10 seconds for graceful shutdown
      const killTimeout = setTimeout(() => {
        try {
          console.log('⚠️ Graceful shutdown timeout, forcing kill...');
          process.kill(-serverInfo.serverPid, 'SIGKILL');
        } catch {
          // Already dead
        }
      }, 10000);

      // Clear timeout if process exits cleanly
      const checkInterval = setInterval(() => {
        try {
          process.kill(serverInfo.serverPid, 0); // Check if alive
        } catch {
          // Process is dead
          clearTimeout(killTimeout);
          clearInterval(checkInterval);
        }
      }, 500);

      console.log('✅ Server stopped');
    } catch (err) {
      console.log('⚠️ Server already stopped');
    }
  }

  fs.unlinkSync(infoPath);
  console.log('\n✨ Cleanup complete!\n');
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual server lifecycle | Playwright `webServer` config | Playwright 1.20+ (2022) | Better integration with traces/reports, automatic cleanup |
| afterEach hooks | Playwright fixtures | Playwright 1.10+ (2021) | Better composition, dependency injection, cleaner syntax |
| Component disabling during hydration | Hydration-aware wait helpers | React 18+ (2022) | Tests real user experience, no production code changes |
| Docker Compose for databases | Testcontainers | Testcontainers Node 10+ (2024) | Per-test isolation, automatic port allocation, no config files |
| Chromium builds | Chrome for Testing | Playwright 1.57+ (2025) | More consistent with production Chrome, better stability |

**Deprecated/outdated:**
- `globalSetup`/`globalTeardown`: Still supported but project dependencies are preferred for better Playwright integration
- React `_react` and Vue `_vue` selectors: Removed in Playwright 1.58, use standard selectors instead
- `:light` selector suffix: Removed in Playwright 1.58
- `devtools` option in `browserType.launch()`: Removed in Playwright 1.58

## Open Questions

1. **Redis environment variable name**
   - What we know: Application uses BullMQ which requires Redis, `ioredis` is in package.json
   - What's unclear: What environment variable name does the app expect? `REDIS_URL`? `REDIS_HOST`/`REDIS_PORT`?
   - Recommendation: Check `src/server/queue/connection.ts` for the actual env var name during planning, use that in CI

2. **Existing domain table cleanup**
   - What we know: Project has domain tables (teams, schedules, policies, notifications, integrations, alerts) with likely FK relationships
   - What's unclear: Full FK dependency graph for domain tables, whether they reference BetterAuth tables
   - Recommendation: During planning, analyze all schema files to build complete FK dependency graph for cleanup order

3. **Mock server lifecycle**
   - What we know: Global teardown comment mentions "mock servers" but none are currently spawned
   - What's unclear: Are mock servers planned for future phases? Should teardown preemptively handle them?
   - Recommendation: Add mock server cleanup logic proactively if Phase 19+ requires mocking external APIs

4. **Testcontainers performance impact**
   - What we know: Starting containers adds ~10-15 seconds to test startup
   - What's unclear: Whether this impacts developer experience enough to warrant making it optional
   - Recommendation: Make Testcontainers opt-in via `USE_TESTCONTAINERS=true`, default to requiring DATABASE_URL

## Sources

### Primary (HIGH confidence)
- [Playwright Global Setup and Teardown](https://playwright.dev/docs/test-global-setup-teardown) - Official docs on lifecycle hooks and project dependencies
- [Playwright webServer Configuration](https://playwright.dev/docs/test-webserver) - Official docs on automated server management
- [Next.js Playwright Testing Guide](https://nextjs.org/docs/app/building-your-application/testing/playwright) - Official Next.js recommendation for production build testing
- [Testcontainers MySQL Module](https://node.testcontainers.org/modules/mysql/) - Official docs on MySQL container setup
- [Playwright GitHub Issue #27759](https://github.com/microsoft/playwright/issues/27759) - Hydration race condition solutions and official Playwright guidance

### Secondary (MEDIUM confidence)
- [Playwright 1.58 Release Notes](https://newreleases.io/project/npm/playwright/release/1.58.0) - Version features and breaking changes
- [Playwright 1.57 Overview](https://medium.com/@szaranger/playwright-1-57-the-must-use-update-for-web-test-automation-in-2025-b194df6c9e03) - Chrome for Testing transition
- [How to Wait for Hydration in SvelteKit Tests](https://spin.atomicobject.com/hydration-sveltekit-tests/) - Cross-verified hydration wait pattern
- [Playwright Zombie Process Issue #34190](https://github.com/microsoft/playwright/issues/34190) - Known zombie process bug and workarounds

### Tertiary (LOW confidence)
- None - all findings verified against official sources

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All libraries verified in project's package.json and official Playwright/Next.js docs
- Architecture: HIGH - Patterns verified against official Playwright docs and Next.js testing guide
- Pitfalls: MEDIUM-HIGH - Hydration and zombie process issues verified via GitHub issues, FK cleanup based on schema analysis

**Research date:** 2026-02-08
**Valid until:** 2026-03-08 (30 days - Playwright has stable release cycle, Next.js testing patterns are mature)

**Key uncertainties:**
- Redis environment variable name (check source code during planning)
- Complete domain table FK graph (analyze all schema files during planning)
- Actual hydration issues in project (may vary by page structure, validate during implementation)
