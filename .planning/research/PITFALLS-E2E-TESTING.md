# E2E Testing Pitfalls

**Domain:** E2E Testing for Next.js 16 SaaS Application
**Researched:** 2026-02-07
**Confidence:** HIGH
**Context:** Adding comprehensive E2E test suite to existing multi-tenant Next.js app with tRPC, Better Auth, MySQL, BullMQ, and external service integrations

## Executive Summary

Adding E2E tests to an existing Next.js SaaS application presents unique challenges compared to greenfield test setup. The pitfalls below are specific to **extending an existing production system** with comprehensive test coverage while maintaining velocity and avoiding common mistakes that lead to flaky tests, data leakage, and CI failures.

**Critical observation from existing codebase:** The project already has basic E2E tests running against a **dev server with GitHub Actions service containers**. This approach avoids Testcontainers but introduces other pitfalls around test isolation, database cleanup, and external service mocking.

## Critical Pitfalls

Mistakes that cause rewrites, abandoned test suites, or major production issues.

---

### Pitfall 1: Testing Against Dev Server Instead of Production Build

**What goes wrong:** Tests run against `next dev` pass locally but fail in production, or worse, miss critical bugs because the dev server behavior differs from production.

**Why it happens:**
- Dev server includes hot reloading, debug logs, and source maps
- Hydration timing differs between dev and production
- Production builds enable optimizations that change behavior (React compiler, minification, code splitting)
- Next.js 16's turbopack in dev vs webpack in production creates divergent build outputs

**Consequences:**
- False positives: Tests pass but production breaks
- Flaky tests due to dev server hot reload interference
- Performance characteristics don't match user experience
- Hard-to-debug issues that only appear in production

**Prevention:**
```typescript
// playwright.config.ts - WRONG
export default defineConfig({
  webServer: {
    command: 'pnpm dev',  // ❌ Testing dev server
    port: 3000,
  },
});

// playwright.config.ts - CORRECT
export default defineConfig({
  webServer: {
    command: 'pnpm build && pnpm start',  // ✅ Testing production build
    port: 3000,
  },
});
```

**Current state:** The existing codebase runs tests against dev server (`pnpm dev` in global-setup.ts). This needs migration to production builds.

**Detection:**
- Tests pass locally but CI fails mysteriously
- Build-time environment variable issues only appear in tests
- Performance timing assumptions break between environments

**Phase to address:**
Phase 1 (Test Infrastructure Foundation) — Migrate from dev server to production build testing. This is foundational and affects all subsequent test development.

---

### Pitfall 2: Database Cleanup Strategies That Don't Scale with Multi-Tenancy

**What goes wrong:** Tests leak data between runs, causing intermittent failures. In multi-tenant systems, org_id scoping means incomplete cleanup corrupts subsequent tests.

**Why it happens:**
- Cleanup code only deletes from obvious tables (users, orgs) but misses foreign key dependencies
- Test helpers create data in multiple tables but cleanup is incomplete
- Parallel tests share the same database without isolation
- Better Auth creates records in 15+ tables per user (verification tokens, sessions, accounts)

**Current implementation analysis:**
The existing `cleanupTestUser()` function in `e2e/utils/auth-helpers.ts` deletes:
1. Accounts (FK to user)
2. Verification tokens (by email and userId)
3. User record

**What's missing:**
- Sessions (FK to user)
- Organization memberships (FK to user)
- Organization invitations (FK to user via email)
- Organization-owned data (tasks, workflows, schedules, etc.)
- BullMQ jobs referencing user/org IDs
- Any domain-specific multi-tenant data

**Consequences:**
- Test A creates user → Test B reuses same email → constraint violation
- Test A creates org → Test B finds unexpected org data → assertions fail
- Parallel workers collide on shared test data
- Database grows unbounded during test runs

**Prevention:**

**Strategy 1: Test-specific namespacing (current approach)**
```typescript
// Generate unique test data per worker
const credentials = generateAuthTestCredentials(`test-${testInfo.workerIndex}-${Date.now()}`);
```

**Pros:** Simple, works with existing schema
**Cons:** Requires comprehensive cleanup, easy to miss tables

**Strategy 2: Database per worker (recommended for Testcontainers)**
```typescript
// In global setup, create isolated database per worker
const dbName = `test_${workerIndex}`;
await mysql.execute(`CREATE DATABASE ${dbName}`);
process.env[`DATABASE_URL_${workerIndex}`] = `mysql://user:pass@localhost/${dbName}`;
```

**Pros:** Perfect isolation, parallel-safe, cleanup = DROP DATABASE
**Cons:** Slower startup, requires Testcontainers or service containers

**Strategy 3: Transaction rollback (not feasible for E2E)**
Transaction rollback only works for API/integration tests where server and test share the same database connection. E2E tests run server and browser as separate processes, so transactions can't be shared.

**Comprehensive cleanup implementation:**
```typescript
export async function cleanupTestUser(email: string): Promise<void> {
  const db = await getTestDb();

  // Find user
  const users = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (users.length === 0) return;
  const userId = users[0].id;

  // Find orgs owned by user
  const ownedOrgs = await db
    .select({ organizationId: member.organizationId })
    .from(member)
    .where(and(eq(member.userId, userId), eq(member.role, 'owner')));

  // Delete org-scoped data in reverse FK order
  for (const { organizationId } of ownedOrgs) {
    // Delete schedules, workflows, tasks, etc. (org-specific tables)
    await db.delete(schedule).where(eq(schedule.organizationId, organizationId));
    await db.delete(workflow).where(eq(workflow.organizationId, organizationId));
    // ... more domain tables

    // Delete org members
    await db.delete(member).where(eq(member.organizationId, organizationId));

    // Delete org itself
    await db.delete(organization).where(eq(organization.id, organizationId));
  }

  // Delete user-scoped data
  await db.delete(session).where(eq(session.userId, userId));
  await db.delete(account).where(eq(account.userId, userId));
  await db.delete(verification).where(eq(verification.value, email));
  await db.delete(verification).where(eq(verification.value, userId));
  await db.delete(invitation).where(eq(invitation.email, email));

  // Delete user
  await db.delete(user).where(eq(user.id, userId));
}
```

**Detection:**
- Run tests twice: `pnpm test:e2e && pnpm test:e2e` - second run fails
- Check database size growth during test runs
- Tests pass individually but fail when run together

**Phase to address:**
Phase 2 (Database Isolation & Cleanup) — Implement comprehensive cleanup before scaling test suite.

---

### Pitfall 3: Hydration Race Conditions in Server Component Tests

**What goes wrong:** Tests click buttons that appear interactive but clicks are ignored because React hydration hasn't completed. Tests pass inconsistently depending on machine speed.

**Why it happens:**
- Next.js 16 App Router defaults to Server Components
- Server renders HTML → browser displays it → React hydrates → interactive
- Playwright sees visible button and clicks immediately, before hydration
- Slow CI machines have longer hydration time = more failures

**Real example from Next.js hydration errors (2026):**
> "App Router makes the rendering pipeline more explicit and paradoxically easier to break if you ignore the boundaries. Server Components render by default, Client Components opt in with 'use client'. Hydration errors are almost always a contract violation between what the server rendered and what the browser rendered on the first client pass."

**Consequences:**
- Flaky tests: 90% pass rate locally, 60% on CI
- Hard-to-reproduce failures in CI logs
- Increasing test retry counts masks the problem
- False confidence in test suite

**Prevention:**

**Anti-pattern: Naive wait for visibility**
```typescript
await page.waitForSelector('button'); // ❌ Button visible but not hydrated
await page.click('button'); // Click ignored
```

**Correct: Wait for hydration indicators**
```typescript
// Option 1: Wait for client-side state change
await page.waitForSelector('[data-hydrated="true"]'); // Custom attribute set post-hydration

// Option 2: Wait for network idle (conservative)
await page.goto('/dashboard', { waitUntil: 'networkidle' });

// Option 3: Wait for specific interactive behavior
await expect(page.locator('button')).toBeEnabled();
await page.waitForFunction(() => {
  const btn = document.querySelector('button');
  return btn && !btn.hasAttribute('data-pending');
});
```

**Application-level fix:**
```typescript
// app/layout.tsx - Add hydration marker
'use client';

export default function RootLayout({ children }) {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return (
    <html>
      <body data-hydrated={hydrated}>
        {children}
      </body>
    </html>
  );
}
```

**Detection:**
- Tests fail with "click had no effect" or timeout waiting for navigation
- Failures only on CI or slower machines
- Adding `page.waitForTimeout(1000)` fixes tests (symptom, not solution)

**Current state:** Existing tests use naive `waitForSelector` and `isVisible()`. Need systematic hydration awareness.

**Phase to address:**
Phase 1 (Test Infrastructure Foundation) — Add global hydration markers, update all interactive test assertions.

---

### Pitfall 4: External Service Integration Without Proper Mocking

**What goes wrong:** Tests fail randomly due to external service rate limits, network issues, or API changes. Tests are slow and brittle.

**External services in this stack:**
- **BullMQ + Redis:** Async job processing
- **WAHA:** WhatsApp messaging API
- **Polar.sh:** Billing/subscriptions
- **SMTP (Mailhog in tests):** Email delivery
- **Better Auth:** OAuth providers (GitHub, Google, etc.)

**Why it happens:**
- Tests hit real external APIs during development
- "It works on my machine" because developer has valid API keys
- CI doesn't have API keys or network access
- External services have rate limits or test mode restrictions

**Consequences:**
- Tests fail in CI but pass locally (or vice versa)
- Slow test runs (waiting for external HTTP calls)
- Flaky tests due to network timeouts
- API costs for test runs
- Pollution of production/sandbox data in external services

**Prevention strategies by service:**

**BullMQ/Redis:**
```typescript
// WRONG: Share production Redis with tests
const queue = new Queue('emails', {
  connection: { host: 'localhost', port: 6379 } // ❌ Same Redis as dev
});

// CORRECT: Isolated Redis per test worker
const queue = new Queue('emails', {
  connection: {
    host: 'localhost',
    port: 6379,
    db: testInfo.workerIndex, // ✅ Separate Redis DB per worker
  }
});

// BETTER: In-memory Redis mock for unit tests
import { Queue } from 'bullmq';
import IORedis from 'ioredis-mock';

const queue = new Queue('emails', {
  connection: new IORedis(),
});
```

**WAHA (WhatsApp):**
```typescript
// Use Playwright's route mocking for HTTP APIs
test.beforeEach(async ({ page }) => {
  await page.route('**/api/waha/**', (route) => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({ success: true, messageId: 'test-msg-123' }),
    });
  });
});
```

**Polar.sh billing:**
```typescript
// Use webhook event replay for E2E
test('handles subscription upgrade', async ({ page }) => {
  // Trigger test webhook instead of real Polar API
  await fetch('http://localhost:3000/api/webhooks/polar', {
    method: 'POST',
    headers: { 'x-polar-signature': 'test-sig' },
    body: JSON.stringify(polarTestEvents.subscriptionUpgraded),
  });

  // Assert UI updates
  await expect(page.locator('[data-plan="pro"]')).toBeVisible();
});
```

**Better Auth OAuth:**
```typescript
// Mock OAuth callbacks in tests
test('GitHub login flow', async ({ page }) => {
  // Don't actually redirect to GitHub
  await page.route('**/api/auth/callback/github', (route) => {
    // Simulate successful OAuth callback
    route.fulfill({
      status: 302,
      headers: {
        'Location': '/dashboard',
        'Set-Cookie': 'session=test-session-token; Path=/; HttpOnly',
      },
    });
  });
});
```

**Detection:**
- Tests timeout waiting for external HTTP calls
- Environment variable errors in CI (missing API keys)
- Tests fail on network issues unrelated to application code
- External service shows test traffic in production dashboards

**Phase to address:**
Phase 3 (External Service Mocking) — Audit all external service calls, implement route mocking, create fixture data library.

---

### Pitfall 5: CI Environment Testcontainers Gotchas

**What goes wrong:** Tests pass locally with Testcontainers but fail in CI with Docker-in-Docker timeouts, image pull errors, or resource exhaustion.

**Why it happens:**
- GitHub Actions uses Docker-in-Docker, not native Docker
- Image pulls are slow on CI runners (no cache, slower network)
- CI runners have limited CPU/RAM vs developer machines
- Port binding conflicts in parallel CI jobs

**Current state:** The project uses GitHub Actions service containers instead of Testcontainers. This avoids Docker-in-Docker but limits flexibility.

**Consequences if migrating to Testcontainers:**
- Tests timeout during container startup (5+ minutes)
- "Cannot connect to Docker daemon" errors
- Port 3306 already in use (MySQL service container vs Testcontainers)
- Out of memory errors when running multiple containers

**Prevention:**

**Strategy 1: Pre-pull images in CI**
```yaml
# .github/workflows/playwright.yml
steps:
  - name: Pre-pull container images
    run: |
      docker pull mysql:8.0
      docker pull redis:7-alpine
      docker pull mailhog/mailhog:latest
```

**Strategy 2: Use service containers instead of Testcontainers (RECOMMENDED)**
```yaml
# Current approach - works well for this project
services:
  mysql:
    image: mysql:8.0
    ports: [3306:3306]
    options: --health-cmd="mysqladmin ping"
```

**Pros:** Faster startup, GitHub-managed, parallel-safe
**Cons:** Less flexible than Testcontainers, harder to test locally

**Strategy 3: Increase timeouts for container startup**
```typescript
// global-setup.ts
const container = await new MySQLContainer('mysql:8.0')
  .withStartupTimeout(120000) // 2 minutes instead of default 60s
  .start();
```

**Strategy 4: Database per worker with service containers**
```typescript
// In global setup
const workerCount = process.env.CI ? 4 : 4;
for (let i = 0; i < workerCount; i++) {
  await executeRawQuery(`CREATE DATABASE IF NOT EXISTS test_worker_${i}`);
}

// In test fixture
const dbUrl = `mysql://test:pass@localhost/test_worker_${testInfo.workerIndex}`;
```

**Detection:**
- CI shows "Timeout waiting for container health check"
- CI fails with "docker: Error response from daemon: Conflict"
- Tests run 3x slower in CI than locally
- CI runner runs out of memory

**Phase to address:**
Phase 1 (Test Infrastructure Foundation) — Keep GitHub Actions service containers. Only migrate to Testcontainers if you need different database versions per test or complex container orchestration.

---

## Moderate Pitfalls

Mistakes that cause delays, technical debt, or maintenance burden.

---

### Pitfall 6: tRPC Query Invalidation in Tests

**What goes wrong:** After creating test data via database helpers, tRPC queries return stale cached data, causing assertions to fail.

**Why it happens:**
- tRPC uses React Query for client-side caching
- Test creates user via direct DB insert → tRPC cache unaware
- Test navigates to page → tRPC returns cached "no users" → test fails

**Example:**
```typescript
test('shows newly invited member', async ({ page }) => {
  await createTestUser('newmember@test.com', 'pass', 'New Member');

  await page.goto('/dashboard/settings/members');

  // ❌ Fails: tRPC cache still shows old member list
  await expect(page.getByText('New Member')).toBeVisible();
});
```

**Prevention:**

**Option 1: Force page reload to bypass cache**
```typescript
await page.goto('/dashboard/settings/members', { waitUntil: 'networkidle' });
await page.reload(); // ✅ Clears React Query cache
```

**Option 2: Use tRPC mutations instead of DB helpers**
```typescript
// Instead of direct DB insert, use tRPC API
await page.request.post('/api/trpc/members.invite', {
  data: { json: { email: 'newmember@test.com' } }
});
// tRPC automatically invalidates related queries
```

**Option 3: Wait for background refetch**
```typescript
// React Query refetches on window focus by default
await page.goto('/dashboard/settings/members');
await page.evaluate(() => window.dispatchEvent(new Event('focus')));
await page.waitForResponse(resp => resp.url().includes('members.list'));
```

**Detection:**
- Test assertions fail with "expected X but got Y" where Y is stale data
- Adding `page.reload()` fixes the test
- Tests pass when run individually but fail in suite

**Phase to address:**
Phase 2 (Database Isolation & Cleanup) — Establish patterns for cache invalidation in test helpers.

---

### Pitfall 7: Authentication State Reuse Without Proper Scoping

**What goes wrong:** Tests reuse shared authentication state (storageState file) but tests modify user data, causing cascading failures.

**Current implementation:**
```typescript
// playwright.config.ts
use: {
  storageState: 'e2e/.auth/user.json', // ✅ Reuse auth state
},
```

**Why this can break:**
- Test A changes user's name → Test B expects original name → fails
- Test A deletes user's org → Test C expects org to exist → fails
- Parallel tests share same authenticated user → race conditions

**Prevention:**

**Strategy 1: Read-only auth user (recommended)**
```typescript
// Create auth user in global setup
export default async function globalSetup() {
  // ... start server

  // Create dedicated test user for auth state only
  await createTestUser('auth-user@test.com', 'password', 'Auth User', true);

  // Login and save state
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('http://localhost:3000/auth');
  await page.fill('#email', 'auth-user@test.com');
  await page.fill('#password', 'password');
  await page.click('button[type="submit"]');
  await page.waitForURL('/');
  await page.context().storageState({ path: 'e2e/.auth/user.json' });
  await browser.close();
}

// Tests must not modify auth-user@test.com
test('create task', async ({ page }) => {
  // ✅ Create separate data, don't touch auth user
  const org = await createTestOrg(`test-org-${Date.now()}`);
  // ...
});
```

**Strategy 2: Per-test auth user**
```typescript
// Test fixture that creates unique auth per test
export const authenticatedTest = base.extend({
  authenticatedPage: async ({ browser }, use) => {
    const email = `test-${Date.now()}@test.com`;
    await createTestUser(email, 'password', 'Test User', true);

    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('/auth');
    await page.fill('#email', email);
    await page.fill('#password', 'password');
    await page.click('button[type="submit"]');
    await page.waitForURL('/');

    await use(page);

    await cleanupTestUser(email);
    await context.close();
  },
});
```

**Detection:**
- Tests pass individually but fail when run in parallel
- Test failures show unexpected user data ("expected 'Auth User' but got 'Modified Name'")
- Tests interfere with each other in non-obvious ways

**Phase to address:**
Phase 1 (Test Infrastructure Foundation) — Establish read-only auth user convention.

---

### Pitfall 8: BullMQ Job Processing Timing Issues

**What goes wrong:** Test triggers async job (email, webhook, background task) but doesn't wait for completion, causing intermittent failures.

**Example:**
```typescript
test('sends invitation email', async ({ page }) => {
  await page.goto('/dashboard/settings/members');
  await page.click('button:has-text("Invite Member")');
  await page.fill('#email', 'invite@test.com');
  await page.click('button:has-text("Send Invitation")');

  // ❌ BullMQ job queued but not processed yet
  await expect(page.getByText('Invitation sent')).toBeVisible(); // ✅ Passes

  // ❌ Email not sent yet, job still in queue
  const token = await getVerificationToken('invite@test.com', 'invitation'); // ❌ Fails
});
```

**Why it happens:**
- BullMQ processes jobs asynchronously in separate worker process
- Test creates job → continues immediately → job not processed yet
- Worker might not be running in test environment
- Job processing is slow (network calls, database queries)

**Prevention:**

**Strategy 1: Wait for job completion via database polling**
```typescript
async function waitForJobCompletion(email: string, timeout = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const token = await getVerificationToken(email, 'invitation');
    if (token) return token;
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error(`Job not completed within ${timeout}ms`);
}

test('sends invitation email', async ({ page }) => {
  // ... trigger invitation
  await waitForJobCompletion('invite@test.com');
});
```

**Strategy 2: Mock BullMQ in E2E tests**
```typescript
// Don't actually queue jobs, execute immediately
import { Queue } from 'bullmq';
import IORedis from 'ioredis-mock';

const queue = new Queue('emails', {
  connection: new IORedis(),
});

// Process jobs synchronously in tests
queue.add('send-email', { to: 'test@test.com' });
await queue.worker.processSingleJob(); // Immediate processing
```

**Strategy 3: Disable async processing in test environment**
```typescript
// In server code
if (process.env.NODE_ENV === 'test') {
  // Don't queue, execute directly
  await sendEmail(data);
} else {
  await emailQueue.add('send', data);
}
```

**Detection:**
- Tests fail with "timeout waiting for X" where X is job result
- Adding `await page.waitForTimeout(2000)` fixes test
- Tests pass on slow machines, fail on fast ones

**Phase to address:**
Phase 3 (External Service Mocking) — Implement job completion polling utilities or mock BullMQ.

---

### Pitfall 9: Multi-Tenant Data Isolation in Parallel Tests

**What goes wrong:** Test A creates org → Test B finds Test A's org → assertions fail with "expected 1 org, got 2".

**Why it happens:**
- All tests share same database
- Tests run in parallel without org_id scoping
- Cleanup is incomplete or doesn't run before assertions

**Example:**
```typescript
// Test A (worker 1)
test('shows user orgs', async ({ page }) => {
  const org = await createTestOrg('Org A');
  await page.goto('/dashboard');
  await expect(page.getByText('Org A')).toBeVisible();
  await expect(page.locator('[data-org-card]')).count()).toBe(1); // ❌ Sees Org B too
});

// Test B (worker 2, runs in parallel)
test('switches orgs', async ({ page }) => {
  const org = await createTestOrg('Org B');
  // ... Test A sees this org too
});
```

**Prevention:**

**Strategy 1: Worker-specific org prefixes**
```typescript
export function createTestOrg(name: string, testInfo: TestInfo) {
  const uniqueName = `W${testInfo.workerIndex}-${name}-${Date.now()}`;
  return createOrg(uniqueName);
}

test('shows user orgs', async ({ page }, testInfo) => {
  const org = await createTestOrg('Org A', testInfo);
  // Org name: "W0-Org A-1707353842123"
  // Other workers can't see this
});
```

**Strategy 2: Database per worker**
```typescript
// In test fixture
const dbUrl = `mysql://test:pass@localhost/test_worker_${testInfo.workerIndex}`;
process.env.DATABASE_URL = dbUrl;
```

**Strategy 3: Org filtering in queries**
```typescript
// In application code, always filter by org_id
const tasks = await db
  .select()
  .from(task)
  .where(eq(task.organizationId, currentOrgId)); // ✅ Scoped to current org

// Tests verify this scoping
test('only shows current org tasks', async ({ page }) => {
  const org1 = await createTestOrg('Org 1');
  const org2 = await createTestOrg('Org 2');
  await createTask('Task in Org 1', org1.id);
  await createTask('Task in Org 2', org2.id);

  await switchToOrg(page, org1.id);
  await expect(page.getByText('Task in Org 1')).toBeVisible();
  await expect(page.getByText('Task in Org 2')).not.toBeVisible();
});
```

**Detection:**
- Tests fail with "expected X items, got Y" where Y > X
- Tests pass when run individually, fail in parallel
- Data from other tests appears in assertions

**Phase to address:**
Phase 2 (Database Isolation & Cleanup) — Add worker-specific prefixes to all test data helpers.

---

### Pitfall 10: Incomplete Global Teardown Causing Process Leaks

**What goes wrong:** Test runs finish but dev server process keeps running, consuming ports and memory.

**Current implementation analysis:**
```typescript
// e2e/setup/global-teardown.ts
process.kill(-serverInfo.serverPid, 'SIGTERM'); // ✅ Kills process group
```

**What can go wrong:**
- Server spawns child processes (BullMQ workers, Next.js build) → teardown misses them
- Server doesn't respond to SIGTERM → process hangs
- Teardown fails → subsequent test runs fail with "port 3000 already in use"

**Prevention:**

**Improved teardown with timeout:**
```typescript
async function killProcessWithTimeout(pid: number, timeout = 5000) {
  try {
    process.kill(-pid, 'SIGTERM'); // Try graceful shutdown

    // Wait for process to exit
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        process.kill(pid, 0); // Check if still running
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch {
        return; // Process exited
      }
    }

    // Force kill if still running
    process.kill(-pid, 'SIGKILL');
  } catch (error) {
    // Process already dead
  }
}
```

**Cleanup verification:**
```typescript
// Ensure port is free after teardown
async function waitForPortFree(port: number, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const response = await fetch(`http://localhost:${port}`);
      await new Promise(resolve => setTimeout(resolve, 100));
    } catch {
      return; // Port is free
    }
  }
  throw new Error(`Port ${port} still in use after ${timeout}ms`);
}
```

**Detection:**
- `lsof -i :3000` shows orphaned processes after test run
- Second test run fails with "EADDRINUSE: port 3000 already in use"
- Memory usage grows with each test run

**Phase to address:**
Phase 1 (Test Infrastructure Foundation) — Add process cleanup verification.

---

## Minor Pitfalls

Mistakes that cause annoyance but are easily fixable.

---

### Pitfall 11: Screenshot/Video Noise from Parallelization

**What goes wrong:** Test failures produce 20 nearly identical screenshots because parallel tests all failed at the same time.

**Prevention:**
```typescript
// playwright.config.ts
use: {
  screenshot: 'only-on-failure',
  video: 'retain-on-failure', // ✅ Current config is correct
},
```

**Detection:** CI artifacts contain hundreds of screenshots for a single failure.

**Phase to address:** Already handled correctly in existing config.

---

### Pitfall 12: Hard-Coded Timeouts Instead of Smart Waits

**What goes wrong:**
```typescript
await page.waitForTimeout(2000); // ❌ Flaky
await expect(page.locator('button')).toBeVisible(); // ✅ Auto-waits
```

**Prevention:** Use Playwright's auto-waiting assertions instead of fixed timeouts.

**Phase to address:** Ongoing — Enforce in code review.

---

### Pitfall 13: Testing Implementation Details vs User Behavior

**What goes wrong:**
```typescript
// ❌ Testing implementation
await page.click('#submit-button-id-123');

// ✅ Testing user-facing behavior
await page.click('button:has-text("Submit")');
```

**Prevention:** Use role-based selectors and user-facing text.

**Phase to address:** Ongoing — Enforce in code review.

---

### Pitfall 14: Missing Test Data Factories

**What goes wrong:** Every test duplicates `createTestUser()` with same boilerplate.

**Prevention:**
```typescript
// Create factories in e2e/utils/factories.ts
export function makeTestUser(overrides?: Partial<User>) {
  return {
    email: `user-${Date.now()}@test.com`,
    password: 'TestPassword123!',
    name: 'Test User',
    verified: true,
    ...overrides,
  };
}
```

**Phase to address:** Phase 2 (Database Isolation & Cleanup) — Create comprehensive test data factories.

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|---------------|------------|
| Test Infrastructure Foundation | Dev server vs production build | Migrate to production builds, add hydration markers |
| Test Infrastructure Foundation | Auth state mutation | Establish read-only auth user convention |
| Test Infrastructure Foundation | Process cleanup | Add timeout-based cleanup with verification |
| Database Isolation & Cleanup | Incomplete cleanup | Implement comprehensive cleanup covering all FK relationships |
| Database Isolation & Cleanup | Parallel test collisions | Add worker-specific prefixes or database-per-worker |
| Database Isolation & Cleanup | tRPC cache staleness | Use API mutations instead of direct DB inserts |
| External Service Mocking | Real API calls in tests | Implement Playwright route mocking for all external services |
| External Service Mocking | BullMQ job timing | Add polling utilities or disable async processing in tests |
| Authenticated Feature Tests | Multi-tenant data leaking | Verify org_id scoping in all queries |

---

## Testcontainers vs Service Containers Decision Matrix

| Factor | Testcontainers | GitHub Actions Service Containers | Recommendation |
|--------|---------------|-----------------------------------|----------------|
| **Local dev parity** | ✅ Same containers everywhere | ⚠️ Requires local Docker Compose | Service Containers |
| **CI startup time** | ❌ 2-5 min (image pull + start) | ✅ 30-60 sec (pre-pulled) | Service Containers |
| **Flexibility** | ✅ Version per test, dynamic config | ❌ Fixed versions per workflow | Service Containers (good enough) |
| **Database per worker** | ✅ Easy with `startContainer()` per worker | ⚠️ Requires manual `CREATE DATABASE` | Tie |
| **Docker-in-Docker issues** | ❌ Complex in CI | ✅ Native GitHub support | Service Containers |
| **Current state** | Not used | ✅ Already implemented | Service Containers |

**Verdict:** Keep GitHub Actions service containers for this project. The current setup is working and avoids major Testcontainers pitfalls.

---

## Sources

**Next.js and Playwright Best Practices:**
- [Unit and E2E Tests with Vitest & Playwright](https://strapi.io/blog/nextjs-testing-guide-unit-and-e2e-tests-with-vitest-and-playwright)
- [Testing: Playwright | Next.js](https://nextjs.org/docs/app/guides/testing/playwright)
- [Test Next.js Apps with Playwright - 5 Best Practices](https://jsmastery.com/blogs/test-next-js-apps-with-playwright-5-best-practices)
- [Prevent flaky tests with Playwright - DEV Community](https://dev.to/spo0q/prevent-flaky-tests-with-playwright-l2k)
- [Mastering Playwright Test Automation: From Flaky Tests to Confident Deployments | Medium](https://medium.com/@rajasekaran.parthiban7/mastering-playwright-test-automation-from-flaky-tests-to-confident-deployments-10261f1459c9)

**Hydration Issues in Next.js 16:**
- [Next.js Hydration Errors in 2026: The Real Causes, Fixes, and Prevention Checklist | Medium](https://medium.com/@blogs-world/next-js-hydration-errors-in-2026-the-real-causes-fixes-and-prevention-checklist-4a8304d53702)
- [Text content does not match server-rendered HTML | Next.js](https://nextjs.org/docs/messages/react-hydration-error)
- [Fixing Hydration Mismatch Errors in Next.js for Better SSR Performance | Medium](https://medium.com/@mohantaankit2002/fixing-hydration-mismatch-errors-in-next-js-for-better-ssr-performance-cfc5bf1c5ad6)

**Testcontainers and CI:**
- [Testcontainers Best Practices | Docker](https://www.docker.com/blog/testcontainers-best-practices/)
- [E2E-Testing in CI Environment With Testcontainers | Medium](https://medium.com/javarevisited/e2e-testing-in-ci-environment-with-testcontainers-ea7537697bd9)
- [Getting Started with Testcontainers for Node.js](https://testcontainers.com/guides/getting-started-with-testcontainers-for-nodejs/)
- [MySQL - Testcontainers for NodeJS](https://node.testcontainers.org/modules/mysql/)

**Test Isolation and Parallelization:**
- [How to Run Playwright Tests in Parallel | BrowserStack](https://www.browserstack.com/guide/playwright-parallel-test)
- [Scaling Your Playwright Tests: A Fixture for Multi-User, Multi-Context Worlds - DEV Community](https://dev.to/gustavomeilus/scaling-your-playwright-tests-a-fixture-for-multi-user-multi-context-worlds-53i4)
- [Isolation | Playwright](https://playwright.dev/docs/browser-contexts)
- [The Green Report | Database Rollback Strategies in Playwright](https://www.thegreenreport.blog/articles/database-rollback-strategies-in-playwright/database-rollback-strategies-in-playwright.html)

**BullMQ and Redis Testing:**
- [How to Integration Test BullMQ Queues and Workers](https://oneuptime.com/blog/post/2026-01-21-bullmq-integration-testing/view)
- [Is there a way to run BullMQ solely in memory for integration testing? | GitHub](https://github.com/taskforcesh/bullmq/issues/3363)

**Drizzle ORM Testing:**
- [Mock database in Svelte e2e tests with drizzle and playwright fixtures | Mainmatter](https://mainmatter.com/blog/2025/08/21/mock-database-in-svelte-tests/)
- [Unit Testing with Transactions - Drizzle Team](https://www.answeroverflow.com/m/1190344881965633566)

**Authentication Testing:**
- [Authentication | Playwright](https://playwright.dev/docs/auth)
- [Test authenticated flows - Playwright | Clerk Docs](https://clerk.com/docs/guides/development/testing/playwright/test-authenticated-flows)

---

*Pitfalls research for: E2E Testing with Playwright*
*Project: NearIRM E2E Testing Milestone*
*Researched: 2026-02-07*
