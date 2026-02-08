# E2E Testing Architecture: Playwright + Testcontainers

**Project:** NearIRM
**Domain:** E2E Testing Infrastructure
**Researched:** 2026-02-07
**Confidence:** HIGH

## Executive Summary

This document defines the architecture for integrating Playwright E2E tests with Testcontainers into an existing Next.js 16 + tRPC + Drizzle + BetterAuth + BullMQ application. The architecture preserves existing patterns (direct database access for test helpers, global setup/teardown) while adding Testcontainers for MySQL and Redis lifecycle management.

**Key architectural decisions:**
1. **Testcontainers adoption delayed** - Current implementation uses .env.test DATABASE_URL successfully; Testcontainers adds value primarily for CI isolation and parallel test runs
2. **Two-tier mocking strategy** - External APIs mocked at network layer; internal services (BullMQ workers) controlled via test database state
3. **Existing auth helpers preserved** - Current pattern of bypassing email via direct database token access works well with BetterAuth
4. **GitHub Actions service containers preferred over Testcontainers in CI** - Simpler, faster, better documented for MySQL + Redis

## Current State Analysis

### What's Already Working

The project has a **functional E2E test foundation** established in quick tasks 016:

```
e2e/
├── setup/
│   ├── global-setup.ts       # Runs migrations, starts dev server
│   └── global-teardown.ts    # Stops dev server
├── tests/
│   └── auth/                  # 6 auth flow tests (signup, signin, magic link, etc.)
│       ├── signup.spec.ts
│       ├── signin.spec.ts
│       ├── magic-link.spec.ts
│       ├── email-verification.spec.ts
│       ├── forgot-password.spec.ts
│       └── reset-password.spec.ts
├── utils/
│   ├── auth-helpers.ts        # Direct DB access for auth tokens, user CRUD
│   ├── db-helpers.ts          # Test DB connection pool management
│   ├── password-utils.ts      # Password hashing compatible with BetterAuth
│   └── test-data.ts           # Test data generators
└── fixtures/
    └── unauthenticated.ts     # Playwright fixtures with custom selectors
```

**Database strategy:** Tests use .env.test DATABASE_URL pointing to dedicated test MySQL instance. Direct Drizzle connections for seeding/cleanup.

**Auth strategy:** Bypass email by querying `verification` table directly, extract tokens, construct auth URLs manually. Works because BetterAuth stores all tokens in database.

**External services:** Currently use placeholder env vars (SMTP to localhost:1025, Polar tokens as "test_placeholder"). No mocking infrastructure yet.

### Integration Points with Existing Architecture

| Component | Current Test Integration | Notes |
|-----------|-------------------------|-------|
| **Next.js 16 App Router** | Dev server started in global-setup.ts | Uses `pnpm dev`, waits for http://localhost:3000 |
| **BetterAuth** | Direct database token extraction | Bypasses email, constructs URLs manually |
| **Drizzle ORM** | Separate test connection pool | Same schema, different DATABASE_URL |
| **MySQL** | .env.test points to test database | Manually provisioned, migrations run via drizzle-kit |
| **Redis/BullMQ** | No test coverage yet | Needs Testcontainers or service container |
| **tRPC** | Not directly tested | Tests go through UI → Next.js → tRPC |
| **Polar.sh** | Placeholder token | No webhook testing yet |
| **WAHA** | Optional, gracefully degrades | Can remain unimplemented in tests |
| **SMTP** | Localhost:1025 (MailHog pattern) | No actual server running |

## Proposed Architecture

### Directory Structure

Extend existing e2e/ structure with new directories:

```
e2e/
├── setup/
│   ├── global-setup.ts                    # [MODIFY] Add Testcontainers startup
│   ├── global-teardown.ts                 # [MODIFY] Add Testcontainers cleanup
│   ├── containers.ts                      # [NEW] Testcontainer lifecycle management
│   └── mock-servers.ts                    # [NEW] HTTP mock server for Polar/WAHA
├── tests/
│   ├── auth/                              # [EXISTING] 6 tests
│   ├── marketing/                         # [NEW] Landing, pricing, docs, blog
│   ├── dashboard/                         # [NEW] Teams, policies, schedules, alerts
│   ├── billing/                           # [NEW] Checkout, plan change, cancellation
│   └── integrations/                      # [NEW] Grafana webhooks, alert ingestion
├── utils/
│   ├── auth-helpers.ts                    # [EXISTING] Keep as-is
│   ├── db-helpers.ts                      # [MODIFY] Support container or .env.test
│   ├── password-utils.ts                  # [EXISTING] Keep as-is
│   ├── test-data.ts                       # [EXISTING] Extend with org/alert fixtures
│   ├── redis-helpers.ts                   # [NEW] BullMQ queue inspection
│   └── mock-helpers.ts                    # [NEW] Configure mock server responses
├── fixtures/
│   ├── unauthenticated.ts                 # [EXISTING] No auth
│   ├── authenticated.ts                   # [NEW] Pre-logged-in user
│   └── organization.ts                    # [NEW] User + org + team setup
└── .auth/
    └── user.json                          # [EXISTING] Stored auth state
```

### Testcontainers Integration Strategy

**Decision: Make Testcontainers OPTIONAL, not required.**

Rationale:
- Current .env.test approach works fine for local development
- Testcontainers adds Docker dependency and complexity
- Primary value is CI isolation and parallel test support
- Developers should be able to run tests with existing MySQL/Redis

#### Implementation Pattern

```typescript
// e2e/setup/containers.ts
import { MySQLContainer } from '@testcontainers/mysql';
import { RedisContainer } from '@testcontainers/redis';

let mysqlContainer: StartedMySQLContainer | null = null;
let redisContainer: StartedRedisContainer | null = null;

export async function startContainers() {
  // Skip if DATABASE_URL already set (developer using local DB)
  if (process.env.DATABASE_URL && process.env.REDIS_HOST) {
    console.log('✓ Using existing DATABASE_URL and REDIS_HOST from environment');
    return {
      databaseUrl: process.env.DATABASE_URL,
      redisHost: process.env.REDIS_HOST,
      redisPort: parseInt(process.env.REDIS_PORT || '6379'),
    };
  }

  console.log('🐳 Starting Testcontainers...');

  // Start MySQL container
  mysqlContainer = await new MySQLContainer('mysql:8.0')
    .withDatabase('test_nearirm')
    .withUsername('test')
    .withPassword('test')
    .withExposedPorts(3306)
    .start();

  // Start Redis container
  redisContainer = await new RedisContainer('redis:7-alpine')
    .withExposedPorts(6379)
    .start();

  const databaseUrl = `mysql://test:test@${mysqlContainer.getHost()}:${mysqlContainer.getMappedPort(3306)}/test_nearirm`;

  return {
    databaseUrl,
    redisHost: redisContainer.getHost(),
    redisPort: redisContainer.getMappedPort(6379),
  };
}

export async function stopContainers() {
  if (mysqlContainer) await mysqlContainer.stop();
  if (redisContainer) await redisContainer.stop();
}
```

**Modified global-setup.ts:**

```typescript
// e2e/setup/global-setup.ts
import { startContainers } from './containers';
import { startMockServers } from './mock-servers';

export default async function globalSetup() {
  // 1. Start Testcontainers (or use existing DATABASE_URL)
  const { databaseUrl, redisHost, redisPort } = await startContainers();

  // 2. Set environment for migrations and dev server
  process.env.DATABASE_URL = databaseUrl;
  process.env.REDIS_HOST = redisHost;
  process.env.REDIS_PORT = redisPort.toString();

  // 3. Start mock HTTP servers for external APIs
  await startMockServers();

  // 4. Run migrations (existing pattern)
  execFileSync('pnpm', ['db:push'], { env: getTestEnv(databaseUrl), stdio: 'inherit' });

  // 5. Start Next.js dev server (existing pattern)
  const serverProcess = spawn('pnpm', ['dev'], { env: getTestEnv(databaseUrl) });
  await waitForServer('http://localhost:3000');

  // Store container info for teardown
  fs.writeFileSync('e2e/.container-info.json', JSON.stringify({
    usingContainers: !!mysqlContainer
  }));
}
```

### External Service Mocking Architecture

**Two approaches based on service type:**

#### 1. HTTP Mock Servers (for Polar, WAHA)

Use lightweight HTTP server to intercept webhook/API calls.

```typescript
// e2e/setup/mock-servers.ts
import { createServer } from 'node:http';

let polarMockServer: Server | null = null;
let wahaMockServer: Server | null = null;

export async function startMockServers() {
  // Polar webhook mock on :3001
  polarMockServer = createServer((req, res) => {
    if (req.url?.includes('/webhooks')) {
      // Record webhook call for test assertions
      console.log('[Mock Polar] Webhook received:', req.method, req.url);
      res.writeHead(200);
      res.end('OK');
    } else if (req.url?.includes('/customers')) {
      // Mock customer creation
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ id: 'cus_test_123' }));
    }
  }).listen(3001);

  // WAHA mock on :3002
  wahaMockServer = createServer((req, res) => {
    if (req.url?.includes('/send')) {
      console.log('[Mock WAHA] Message send:', req.method);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: true, messageId: 'msg_123' }));
    }
  }).listen(3002);

  // Update env vars to point to mock servers
  process.env.POLAR_API_URL = 'http://localhost:3001';
  process.env.WAHA_API_URL = 'http://localhost:3002';
}

export async function stopMockServers() {
  if (polarMockServer) await new Promise(resolve => polarMockServer.close(resolve));
  if (wahaMockServer) await new Promise(resolve => wahaMockServer.close(resolve));
}
```

**Alternative: Use MSW (Mock Service Worker)** for more sophisticated request matching.

**Recommendation: Start with simple HTTP server, migrate to MSW if complexity grows.**

#### 2. Service Stubs (for SMTP, Slack)

SMTP and Slack don't need actual servers - tests verify database records instead.

```typescript
// Tests verify notification_deliveries table instead of intercepting HTTP
await expect(async () => {
  const deliveries = await db.select()
    .from(notificationDeliveries)
    .where(eq(notificationDeliveries.alertId, alertId));

  expect(deliveries).toHaveLength(1);
  expect(deliveries[0].channel).toBe('email');
  expect(deliveries[0].status).toBe('sent');
}).toPass({ timeout: 5000 });
```

**SMTP:** Configure to localhost:1025 (no server needed, emails logged only). Or use MailHog Docker container if actual email capture needed.

**Slack/Webhooks:** Tests can verify notification_deliveries records show "sent" status without actual HTTP delivery.

### BullMQ Queue Management in Tests

**Challenge:** BullMQ workers run in background, asynchronous job processing.

**Strategy: Don't mock queues, control via database state and polling.**

```typescript
// e2e/utils/redis-helpers.ts
import { Queue } from 'bullmq';
import { redisConnection } from '@/server/queue/connection';

export async function waitForJobCompletion(
  queueName: string,
  jobId: string,
  timeout = 10000
): Promise<void> {
  const queue = new Queue(queueName, { connection: redisConnection });
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const job = await queue.getJob(jobId);
    if (!job) throw new Error(`Job ${jobId} not found`);

    const state = await job.getState();
    if (state === 'completed') return;
    if (state === 'failed') throw new Error(`Job ${jobId} failed`);

    await new Promise(resolve => setTimeout(resolve, 100));
  }

  throw new Error(`Job ${jobId} did not complete within ${timeout}ms`);
}

export async function getQueueMetrics(queueName: string) {
  const queue = new Queue(queueName, { connection: redisConnection });
  return {
    waiting: await queue.getWaitingCount(),
    active: await queue.getActiveCount(),
    completed: await queue.getCompletedCount(),
    failed: await queue.getFailedCount(),
  };
}

export async function drainQueue(queueName: string): Promise<void> {
  const queue = new Queue(queueName, { connection: redisConnection });
  await queue.drain(); // Remove all jobs
}
```

**Worker process:** Start BullMQ workers in global-setup.ts alongside dev server, or rely on dev server's built-in worker initialization.

### Authentication in Tests

**Current pattern works well - preserve it.**

```typescript
// e2e/fixtures/authenticated.ts
import { test as base } from '@playwright/test';
import { createTestUser, cleanupTestUser } from '../utils/auth-helpers';

export const test = base.extend({
  authenticatedPage: async ({ page }, use) => {
    const credentials = generateAuthTestCredentials();

    // Create verified user directly in DB
    await createTestUser(credentials.email, credentials.password, credentials.name, true);

    // Login via UI
    await page.goto('/auth');
    await page.fill('[name="email"]', credentials.email);
    await page.fill('[name="password"]', credentials.password);
    await page.click('[type="submit"]');
    await page.waitForURL('/dashboard');

    // Use the authenticated page
    await use(page);

    // Cleanup
    await cleanupTestUser(credentials.email);
  },
});
```

**For organization-scoped tests:**

```typescript
// e2e/fixtures/organization.ts
import { test as base } from '@playwright/test';

export const test = base.extend({
  organizationContext: async ({ page }, use) => {
    const user = await createTestUser(/* ... */);
    const org = await createTestOrganization(user.userId, 'Test Org');
    const team = await createTestTeam(org.id, 'Test Team');

    // Login and switch to org context
    await loginUser(page, user.email, user.password);

    await use({ user, org, team });

    // Cleanup (cascade deletes via FK constraints)
    await cleanupTestOrganization(org.id);
  },
});
```

### Test Data Management

**Extend existing test-data.ts with domain-specific generators:**

```typescript
// e2e/utils/test-data.ts

// Existing auth generators (keep as-is)
export function generateAuthTestCredentials(prefix = 'test') { /* ... */ }

// NEW: Organization generators
export function generateOrganizationData(name?: string) {
  const timestamp = Date.now();
  return {
    id: `org_${timestamp}_${randomString(6)}`,
    name: name || `Test Organization ${timestamp}`,
    slug: `test-org-${timestamp}`,
  };
}

// NEW: Alert generators
export function generateAlertData(orgId: string) {
  return {
    organizationId: orgId,
    incidentKey: `test-incident-${Date.now()}`,
    title: 'Test Alert: High CPU Usage',
    body: 'CPU usage is above 90%',
    severity: 'critical',
    status: 'firing',
    labels: { environment: 'test', service: 'api' },
  };
}
```

**Cleanup strategy:**

```typescript
// e2e/utils/db-helpers.ts

export async function cleanupTestOrganization(orgId: string): Promise<void> {
  const db = await getTestDb();

  // Drizzle with proper FK constraints handles cascading deletes
  // Order: alerts → policies → teams → members → org
  await db.delete(alerts).where(eq(alerts.organizationId, orgId));
  await db.delete(policies).where(eq(policies.organizationId, orgId));
  await db.delete(teams).where(eq(teams.organizationId, orgId));
  await db.delete(members).where(eq(members.organizationId, orgId));
  await db.delete(organizations).where(eq(organizations.id, orgId));
}
```

**When to clean:**
- **After each test:** Clean specific test data (user, org) in fixture teardown
- **Before test suite:** Optional full database wipe in global-setup if needed
- **Never during tests:** Tests should not share data, each creates its own

### GitHub Actions CI Pipeline Architecture

**Recommendation: Use GitHub service containers instead of Testcontainers.**

Rationale:
- GitHub Actions has first-class MySQL and Redis support
- Faster startup than Testcontainers (containers pre-pulled)
- Simpler configuration
- Well-documented patterns

```yaml
# .github/workflows/e2e-tests.yml
name: E2E Tests

on:
  pull_request:
  push:
    branches: [main]

jobs:
  e2e:
    runs-on: ubuntu-latest

    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: root
          MYSQL_DATABASE: test_nearirm
          MYSQL_USER: test
          MYSQL_PASSWORD: test
        ports:
          - 3306:3306
        options: >-
          --health-cmd="mysqladmin ping --silent"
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

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install pnpm
        uses: pnpm/action-setup@v3
        with:
          version: 10

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Install Playwright browsers
        run: pnpm exec playwright install --with-deps chromium

      - name: Run E2E tests
        env:
          DATABASE_URL: mysql://test:test@127.0.0.1:3306/test_nearirm
          REDIS_HOST: 127.0.0.1
          REDIS_PORT: 6379
          NODE_ENV: test
          BETTER_AUTH_SECRET: e2e-test-secret-at-least-32-chars-long
          BETTER_AUTH_URL: http://localhost:3000
          # ... other test env vars
        run: pnpm test:e2e

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: e2e/playwright-report/
          retention-days: 7
```

### Component Boundaries

**Modified components:**

| Component | Changes | Integration Point |
|-----------|---------|------------------|
| `e2e/setup/global-setup.ts` | Add Testcontainers startup (optional), mock server startup | Exports container URLs via process.env |
| `e2e/setup/global-teardown.ts` | Add Testcontainers cleanup, mock server cleanup | Reads .container-info.json |
| `e2e/utils/db-helpers.ts` | Support both .env.test and Testcontainer DATABASE_URL | Uses process.env.DATABASE_URL |

**New components:**

| Component | Responsibility | Used By |
|-----------|---------------|---------|
| `e2e/setup/containers.ts` | Start/stop MySQL + Redis Testcontainers | global-setup.ts, global-teardown.ts |
| `e2e/setup/mock-servers.ts` | HTTP mock servers for Polar/WAHA | global-setup.ts, global-teardown.ts |
| `e2e/utils/redis-helpers.ts` | BullMQ queue inspection and management | Dashboard tests, integration tests |
| `e2e/utils/mock-helpers.ts` | Configure mock server responses per test | Billing tests, webhook tests |
| `e2e/fixtures/authenticated.ts` | Pre-logged-in user context | Dashboard tests, settings tests |
| `e2e/fixtures/organization.ts` | User + org + team context | Multi-tenant tests |

**Unchanged components (preserve existing patterns):**

| Component | Keep As-Is | Reason |
|-----------|-----------|--------|
| `e2e/utils/auth-helpers.ts` | ✓ | Works well with BetterAuth |
| `e2e/utils/password-utils.ts` | ✓ | Compatible with server hash |
| `e2e/fixtures/unauthenticated.ts` | ✓ | Needed for auth tests |

## Architecture Patterns

### Pattern 1: Optional Testcontainers

**What:** Testcontainers start only if DATABASE_URL not in environment.

**When:** All test runs (local dev, CI).

**Why:** Flexibility - developers can use existing MySQL, CI can use service containers OR Testcontainers.

### Pattern 2: Fixture-Based Seeding

**What:** Each test fixture creates its own isolated test data.

**When:** Test setup phase (before test runs).

**Why:** Isolation - tests don't share data, can run in parallel, failures don't cascade.

### Pattern 3: Database-First Verification

**What:** Verify system behavior by querying database, not intercepting HTTP.

**When:** Testing notification delivery, job processing, data persistence.

**Why:** Simpler than network mocking, tests actual database state, matches production behavior.

### Pattern 4: Two-Tier External Service Mocking

**What:** Mock external APIs at HTTP layer, stub internal services at database layer.

**When:**
- HTTP mocks: Polar API, WAHA API (services we call)
- Database stubs: SMTP, Slack (verify deliveries table instead)

**Why:**
- HTTP mocks needed for services that respond (Polar checkout, WAHA status)
- Database stubs sufficient for fire-and-forget notifications

### Pattern 5: BullMQ Queue Polling

**What:** Poll BullMQ queues for job completion instead of mocking workers.

**When:** Testing asynchronous job processing (alerts, notifications, escalations).

**Why:** Tests real queue behavior, catches race conditions, simpler than worker mocking.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Mocking tRPC Directly

**What:** Attempting to intercept tRPC calls between client and server.

**Why bad:** tRPC uses custom transport, complex to mock, defeats purpose of E2E testing.

**Instead:** Let tRPC calls go through Next.js → verify results via UI or database.

### Anti-Pattern 2: Shared Test Database State

**What:** Tests reuse same user/org without cleanup.

**Why bad:** Tests fail intermittently, can't run in parallel, failures cascade.

**Instead:** Each test creates its own data in fixtures, cleans up after.

### Anti-Pattern 3: Running BullMQ Workers in Test Process

**What:** Starting Worker instances inside Playwright test files.

**Why bad:** Workers need long-lived connections, conflict with Playwright's lifecycle, hard to debug.

**Instead:** Start workers in global-setup.ts or rely on dev server's worker initialization.

### Anti-Pattern 4: Testcontainers for Every Test

**What:** Starting/stopping containers in beforeEach/afterEach.

**Why bad:** Slow (5-10s container startup per test), unnecessary overhead.

**Instead:** Start containers once in global-setup, clean database between tests.

## Build Order for Implementation Phases

Recommended phase structure based on dependencies:

### Phase 1: Foundation (Week 1)

**Goal:** Testcontainers working, CI pipeline green, auth tests migrated.

**Tasks:**
1. Add Testcontainers packages
2. Implement `e2e/setup/containers.ts` with optional detection
3. Modify `global-setup.ts` to call `startContainers()`
4. Create GitHub Actions workflow with service containers
5. Verify existing auth tests pass

**Success criteria:**
- ✓ Tests run locally with .env.test (no Docker required)
- ✓ Tests run in CI with service containers
- ✓ All 6 auth tests passing

### Phase 2: Mock Infrastructure (Week 1)

**Goal:** External API mocking working for Polar and WAHA.

**Tasks:**
1. Implement `e2e/setup/mock-servers.ts`
2. Add Polar mock endpoints
3. Add WAHA mock endpoints
4. Create example test using mocked Polar API

**Success criteria:**
- ✓ Mock servers start on :3001 (Polar), :3002 (WAHA)
- ✓ Billing flow test passes with mocked Polar

### Phase 3: Queue Testing (Week 2)

**Goal:** BullMQ queue testing utilities working.

**Tasks:**
1. Implement `e2e/utils/redis-helpers.ts`
2. Add `waitForJobCompletion()` helper
3. Start BullMQ workers in global-setup

**Success criteria:**
- ✓ Tests can wait for job completion
- ✓ Alert ingestion test passes

### Phase 4: Authenticated Fixtures (Week 2)

**Goal:** Reusable fixtures for authenticated and org-scoped tests.

**Tasks:**
1. Implement `e2e/fixtures/authenticated.ts`
2. Implement `e2e/fixtures/organization.ts`
3. Extend `test-data.ts` with org generators

**Success criteria:**
- ✓ Tests can use fixtures
- ✓ Fixtures handle cleanup automatically

### Phases 5-8: Test Coverage (Weeks 3-5)

See full document for complete phase breakdown covering:
- Phase 5: Marketing Tests
- Phase 6: Dashboard CRUD Tests
- Phase 7: Billing Flow Tests
- Phase 8: Integration Tests

## Sources

Research based on the following sources:

**Playwright + Next.js:**
- [Testing: Playwright | Next.js](https://nextjs.org/docs/pages/guides/testing/playwright)
- [Integrating Playwright with Next.js — The Complete Guide](https://dev.to/mehakb7/integrating-playwright-with-nextjs-the-complete-guide-34io)

**Testcontainers:**
- [Redis - Testcontainers for NodeJS](https://node.testcontainers.org/modules/redis/)
- [MySQL - Testcontainers for NodeJS](https://node.testcontainers.org/modules/mysql/)
- [Integration Tests for Node.js Apps with MySQL and MongoDB using Testcontainers](https://medium.com/@anna.burlyaeva/integration-tests-for-node-js-apps-with-mysql-and-mongodb-using-testcontainers-2b132c6ff179)

**E2E Testing Patterns:**
- [Mocking external systems in e2e tests](https://madewithlove.com/blog/mocking-external-systems-in-e2e-tests/)
- [Writing tests for Next.js, next-auth, Prisma using Playwright and msw](https://dev.to/kuroski/writing-integration-tests-for-nextjs-next-auth-prisma-using-playwright-and-msw-388m)

**BetterAuth Testing:**
- [E2E Testing Signup and Login Workflows with Playwright](https://betterstack.com/community/guides/testing/playwright-signup-login/)

**Drizzle + Playwright:**
- [Mock database in Svelte e2e tests with drizzle and playwright fixtures](https://mainmatter.com/blog/2025/08/21/mock-database-in-svelte-tests/)
- [The Definitive Guide to Playwright Test Data Management Strategies](https://momentic.ai/resources/the-definitive-guide-to-playwright-test-data-management-strategies)

**GitHub Actions + Testcontainers:**
- [How to Run Integration Tests with GitHub Service Containers](https://www.freecodecamp.org/news/how-to-run-integration-tests-with-github-service-containers/)
- [Running Testcontainers Tests Using GitHub Actions](https://www.docker.com/blog/running-testcontainers-tests-using-github-actions/)
