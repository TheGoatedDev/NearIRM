# Technology Stack - E2E Testing Infrastructure

**Project:** NearIRM E2E Testing
**Researched:** 2026-02-07
**Overall confidence:** HIGH

## Executive Summary

This stack recommendation focuses exclusively on additions needed for comprehensive Playwright E2E testing with Testcontainers. The existing Next.js 16 + tRPC stack remains unchanged. Key additions include Testcontainers for database isolation, MSW for external API mocking, drizzle-seed for test data generation, and faker.js for realistic test fixtures.

**Critical decision:** Use Testcontainers for MySQL and Redis rather than GitHub Actions service containers. This provides local dev-prod parity and eliminates environment-specific test configurations.

---

## Core Testing Framework

### Playwright (Already Installed)

| Technology | Current Version | Latest Version | Status |
|------------|----------------|----------------|--------|
| @playwright/test | 1.57.0 | 1.58.2 | UPDATE RECOMMENDED |

**Why Playwright:**
- Native TypeScript support with excellent type safety
- Auto-waiting and retry logic built-in
- Trace viewer for debugging failures
- HTML reports with screenshots/videos
- Multi-browser support (Chromium, Firefox, WebKit)
- Works seamlessly with Next.js App Router and Server Components

**Update rationale:** Playwright 1.58.x includes improved trace collection and better performance for CI environments. The update is backward compatible.

**Integration with existing stack:**
- Already configured at `playwright.config.ts`
- Global setup/teardown in `e2e/setup/`
- Uses existing Next.js dev server (started in global-setup.ts)
- Authentication state reuse via `storageState`

**Installation:**
```bash
pnpm update @playwright/test@^1.58.2
npx playwright install --with-deps
```

---

## Database and Service Isolation

### Testcontainers

| Technology | Version | Purpose |
|------------|---------|---------|
| testcontainers | ^11.11.0 | Core library for Docker container management |
| @testcontainers/mysql | ^11.11.0 | MySQL container module |
| @testcontainers/redis | ^11.11.0 | Redis container module |

**Why Testcontainers over GitHub Actions service containers:**

1. **Local dev-prod parity:** Same test infrastructure locally and in CI
2. **Isolation guarantees:** Each test suite gets fresh containers
3. **Zero config differences:** No environment-specific DATABASE_URL logic
4. **Automatic cleanup:** Containers destroyed after test runs
5. **Port collision prevention:** Testcontainers assigns random ports

**Integration approach:**

The global-setup.ts currently expects `DATABASE_URL` from environment. With Testcontainers, the flow becomes:

```typescript
// e2e/setup/global-setup.ts
import { MySQLContainer } from '@testcontainers/mysql';
import { RedisContainer } from '@testcontainers/redis';

export default async function globalSetup() {
  // Start MySQL container
  const mysqlContainer = await new MySQLContainer('mysql:8.0')
    .withDatabase('near_irm_test')
    .start();

  // Start Redis container
  const redisContainer = await new RedisContainer()
    .start();

  // Set env vars for Next.js app
  process.env.DATABASE_URL = mysqlContainer.getConnectionUrl();
  process.env.REDIS_HOST = redisContainer.getHost();
  process.env.REDIS_PORT = redisContainer.getPort().toString();

  // Run migrations (existing db:push logic)
  // Start Next.js dev server (existing logic)

  // Store container references for teardown
  // ...
}
```

**GitHub Actions compatibility:**

Ubuntu-latest runners include Docker pre-installed. No special setup needed. Testcontainers auto-detects CI environments and disables Ryuk (resource cleanup daemon) when appropriate.

**Installation:**
```bash
pnpm add -D testcontainers@^11.11.0 @testcontainers/mysql@^11.11.0 @testcontainers/redis@^11.11.0
```

**Sources:**
- [Testcontainers for Node.js](https://node.testcontainers.org/)
- [Running Testcontainers Tests Using GitHub Actions](https://www.docker.com/blog/running-testcontainers-tests-using-github-actions/)
- [How to Run Integration Tests with GitHub Service Containers](https://www.freecodecamp.org/news/how-to-run-integration-tests-with-github-service-containers/)

---

## Test Data Generation

### Drizzle Seed

| Technology | Version | Purpose |
|------------|---------|---------|
| drizzle-seed | ^0.3.1 | Database seeding with realistic test data |

**Why drizzle-seed:**

1. **Schema awareness:** Analyzes Drizzle schema for foreign keys, unique constraints
2. **Deterministic data:** Seeded PRNG ensures reproducible test data
3. **Relationship handling:** Automatically resolves cyclic dependencies
4. **Type-safe:** Full TypeScript support with existing Drizzle schema

**Use case in testing:**

```typescript
// e2e/fixtures/seed-database.ts
import { seed } from 'drizzle-seed';
import { db, schema } from '@/server/db';

export async function seedTestData() {
  // Seed users, organizations, teams, policies
  await seed(db, schema).refine((f) => ({
    users: {
      count: 10,
      with: {
        organizations: {
          count: 2,
        },
      },
    },
  }));
}
```

**Alternative considered:** `@faker-js/faker` for manual fixture creation. Rejected because drizzle-seed provides better integration with existing Drizzle ORM schema and handles relationships automatically.

**Installation:**
```bash
pnpm add -D drizzle-seed@^0.3.1
```

**Sources:**
- [Drizzle ORM - Seeding Overview](https://orm.drizzle.team/docs/seed-overview)
- [Simplifying Test Data Generation with Drizzle ORM](https://dev.to/karibash/simplifying-test-data-generation-with-drizzle-orm-pe3)

---

### Faker.js (Supplementary)

| Technology | Version | Purpose |
|------------|---------|---------|
| @faker-js/faker | ^10.3.0 | Generate realistic user data for edge cases |

**Why faker.js as supplement:**

While drizzle-seed handles schema-driven data generation, faker.js excels at:
- Custom edge case data (very long names, special characters)
- Email addresses for notification testing
- Phone numbers for WhatsApp integration tests
- Realistic user-generated content

**Use case:**
```typescript
import { faker } from '@faker-js/faker';

// Test edge cases drizzle-seed doesn't cover
const edgeCaseUser = {
  email: faker.internet.email(),
  name: 'a'.repeat(255), // Max length test
  phone: faker.phone.number('+1##########'),
};
```

**Installation:**
```bash
pnpm add -D @faker-js/faker@^10.3.0
```

---

## External API Mocking

### Mock Service Worker (MSW)

| Technology | Version | Purpose |
|------------|---------|---------|
| msw | ^2.12.9 | Intercept and mock HTTP requests |

**Why MSW:**

1. **Consistent across environments:** Same mocks work in tests, Storybook, local dev
2. **Service worker based:** No code changes in application layer
3. **Request observation:** Can verify outgoing requests without stubbing
4. **Network-level mocking:** Intercepts fetch/XHR at browser level

**Use cases in NearIRM:**

```typescript
// e2e/mocks/handlers.ts
import { http, HttpResponse } from 'msw';

export const handlers = [
  // Mock Polar.sh payment API
  http.post('https://api.polar.sh/v1/subscriptions', () => {
    return HttpResponse.json({
      id: 'sub_test_123',
      status: 'active',
    });
  }),

  // Mock WAHA WhatsApp API
  http.post('*/api/sendText', () => {
    return HttpResponse.json({ sent: true });
  }),

  // Mock SMTP (if needed)
  // Note: For SMTP, consider using smtp-server package instead
];
```

**Integration with Playwright:**

MSW runs in the browser context, not Node.js test context. For Playwright, use `page.route()` API instead:

```typescript
// Better approach for Playwright
await page.route('**/api.polar.sh/**', (route) => {
  route.fulfill({
    status: 200,
    body: JSON.stringify({ id: 'sub_test_123' }),
  });
});
```

**Revised recommendation:** Use Playwright's native `page.route()` for E2E tests instead of MSW. MSW is better suited for component testing with Vitest.

**For E2E: DO NOT install MSW.** Use Playwright's built-in route mocking.

**Sources:**
- [Mock Service Worker](https://mswjs.io/)
- [Network | Playwright](https://playwright.dev/docs/network)
- [GitHub: MSW Playwright binding](https://github.com/mswjs/playwright)

---

## Test Utilities

### Additional Libraries

| Library | Version | Purpose | Priority |
|---------|---------|---------|----------|
| dotenv-cli | ^11.0.0 | Load .env.test in CI | OPTIONAL |
| wait-on | ^9.0.3 | Wait for services (already installed) | EXISTING |

**dotenv-cli rationale:**

Currently installed: `wait-on@^9.0.3` for server readiness polling.

NOT needed: dotenv-cli. Global-setup.ts already handles environment variable loading with custom logic.

---

## Configuration Patterns

### Playwright Configuration Updates

**Current config:** `playwright.config.ts` uses `globalSetup` and `globalTeardown`.

**Recommended enhancement:** Switch to project dependencies pattern for better tracing and HTML report integration.

```typescript
// playwright.config.ts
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
    },
  ],
});
```

**Why project dependencies:**
- Setup appears in HTML reports
- Traces recorded for setup failures
- Better parallelization support
- Fixtures work in setup code

**Sources:**
- [Global Setup and Teardown | Playwright](https://playwright.dev/docs/test-global-setup-teardown)

---

### Environment Variable Strategy

**Current:** DATABASE_URL loaded from .env.test or .env

**With Testcontainers:** Dynamic DATABASE_URL from container

**Strategy:**
1. Testcontainers generates connection URL at runtime
2. Global setup sets process.env.DATABASE_URL
3. Next.js app (started by global setup) uses dynamic URL
4. No .env.test file needed for DATABASE_URL

**Required .env.test variables:**
```bash
# Static config (not container-dependent)
BETTER_AUTH_SECRET="e2e-test-secret-at-least-32-chars-long"
BETTER_AUTH_URL="http://localhost:3000"
SMTP_HOST="localhost"
SMTP_PORT="1025"
POLAR_ACCESS_TOKEN="pat_test_placeholder"
POLAR_WEBHOOK_SECRET="whsec_test_placeholder"
BYPASS_SUBSCRIPTION_CHECK="true"

# Dynamic (set by global-setup.ts from Testcontainers)
# DATABASE_URL (from MySQLContainer)
# REDIS_HOST (from RedisContainer)
# REDIS_PORT (from RedisContainer)
```

---

## GitHub Actions Runner Configuration

### Required Workflow Setup

```yaml
name: E2E Tests

on:
  push:
    branches: [main]
  pull_request:

jobs:
  e2e:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v2
        with:
          version: 10

      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'pnpm'

      - name: Install dependencies
        run: pnpm install --frozen-lockfile

      - name: Install Playwright browsers
        run: npx playwright install --with-deps chromium

      - name: Run E2E tests
        run: pnpm test:e2e

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: e2e/playwright-report/
          retention-days: 30

      - name: Upload traces
        if: failure()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-traces
          path: e2e/test-results/
          retention-days: 7
```

**Key points:**

1. **ubuntu-latest:** Includes Docker Engine pre-installed (required for Testcontainers)
2. **Chromium only in CI:** Faster than multi-browser, sufficient for CI
3. **Conditional artifact uploads:** Reports always, traces only on failure
4. **Retention:** 30 days for reports, 7 days for traces (traces can be large)
5. **--frozen-lockfile:** Prevents CI from modifying pnpm-lock.yaml

**Docker-in-Docker:** NOT required. Ubuntu-latest provides Docker socket access.

**Sources:**
- [Setting up CI | Playwright](https://playwright.dev/docs/ci-intro)
- [Playwright Test Report GitHub Action](https://github.com/marketplace/actions/playwright-test-report)

---

## Testing BullMQ Workers

### Approach: Integration Testing with Real Redis

**Problem:** BullMQ requires Redis. Mocking breaks queue behavior testing.

**Solution:** Testcontainers Redis container + worker lifecycle management

```typescript
// e2e/setup/global-setup.ts (extended)
import { startAlertWorker } from '@/server/alerts/worker';

export default async function globalSetup() {
  // Start Redis container
  const redisContainer = await new RedisContainer().start();

  // Set Redis env vars
  process.env.REDIS_HOST = redisContainer.getHost();
  process.env.REDIS_PORT = redisContainer.getPort().toString();

  // Start BullMQ workers
  const alertWorker = startAlertWorker();

  // Store worker reference for teardown
  globalThis.__WORKERS__ = { alertWorker };
}
```

**Why this works:**
- Workers process jobs during E2E tests
- Tests can trigger alerts and verify notifications
- Real Redis ensures queue behavior accuracy
- Isolated per test run (fresh container)

**Sources:**
- [How to Integration Test BullMQ Queues and Workers](https://oneuptime.com/blog/post/2026-01-21-bullmq-integration-testing/view)

---

## Authentication Testing

### Playwright Storage State (Already Configured)

**Current setup:** `storageState: "e2e/.auth/user.json"`

**Best practice:** Worker-scoped authentication for performance

```typescript
// playwright/fixtures.ts
import { test as base } from '@playwright/test';

export const test = base.extend({
  storageState: async ({ browser }, use, testInfo) => {
    const fileName = `e2e/.auth/user-${testInfo.parallelIndex}.json`;

    if (!fs.existsSync(fileName)) {
      const page = await browser.newPage();
      // Perform authentication
      await page.goto('/auth/signin');
      await page.fill('[name="email"]', 'test@example.com');
      await page.fill('[name="password"]', 'password');
      await page.click('[type="submit"]');
      await page.context().storageState({ path: fileName });
      await page.close();
    }

    await use(fileName);
  },
});
```

**Performance impact:** 60-80% faster than authenticating per test

**Sources:**
- [Authentication | Playwright](https://playwright.dev/docs/auth)
- [Fixtures in Playwright 2026](https://www.browserstack.com/guide/fixtures-in-playwright)

---

## tRPC Testing Strategy

### End-to-End: No Mocking Required

**Key insight:** tRPC procedures execute server-side during E2E tests. No need to mock the tRPC layer.

**What to test:**
- UI interactions trigger tRPC calls
- Server-side validation works
- Database operations succeed
- Error states render correctly

**What NOT to do:**
- Mock tRPC procedures (defeats purpose of E2E)
- Stub React Query hooks
- Intercept tRPC HTTP calls

**What TO mock:**
- External APIs (Polar, WAHA, SMTP)
- Third-party webhooks

**Example test:**
```typescript
test('creating a team calls tRPC and updates UI', async ({ page }) => {
  await page.goto('/dashboard/teams');
  await page.click('[data-testid="create-team"]');
  await page.fill('[name="name"]', 'Test Team');
  await page.click('[type="submit"]');

  // tRPC mutation executes server-side
  // Database insert happens
  // UI updates via React Query invalidation

  await expect(page.locator('text=Test Team')).toBeVisible();
});
```

**Sources:**
- [tRPC Examples: Next.js Prisma Starter with E2E](https://github.com/trpc/examples-next-prisma-starter)
- [Intercepting server-actions during E2E tests - Next.js Discussion](https://github.com/vercel/next.js/discussions/67136)

---

## Page Object Model

### Recommended Structure

```
e2e/
├── pages/
│   ├── auth/
│   │   ├── signin.page.ts
│   │   └── signup.page.ts
│   ├── dashboard/
│   │   ├── teams.page.ts
│   │   ├── policies.page.ts
│   │   └── alerts.page.ts
│   └── base.page.ts
├── tests/
│   ├── auth/
│   ├── teams/
│   └── alerts/
└── setup/
    ├── global-setup.ts
    └── global-teardown.ts
```

**Best practices:**

1. **Use getByRole locators:** Accessibility-focused, resilient to UI changes
2. **Single responsibility:** One page object per route/component
3. **Async/await:** All Playwright actions are async
4. **Type safety:** Leverage TypeScript for method signatures

**Example page object:**
```typescript
// e2e/pages/dashboard/teams.page.ts
import { Page, Locator } from '@playwright/test';

export class TeamsPage {
  readonly page: Page;
  readonly createButton: Locator;
  readonly nameInput: Locator;

  constructor(page: Page) {
    this.page = page;
    this.createButton = page.getByRole('button', { name: /create team/i });
    this.nameInput = page.getByLabel('Team name');
  }

  async goto() {
    await this.page.goto('/dashboard/teams');
  }

  async createTeam(name: string) {
    await this.createButton.click();
    await this.nameInput.fill(name);
    await this.page.getByRole('button', { name: /save/i }).click();
  }
}
```

**Sources:**
- [Page Object Model in Playwright with TypeScript](https://medium.com/@anandpak108/page-object-model-in-playwright-with-typescript-best-practices-133fb349c462)
- [Page object models | Playwright](https://playwright.dev/docs/pom)

---

## What NOT to Add

### Rejected Libraries and Why

| Library | Why NOT |
|---------|---------|
| MSW | Playwright's `page.route()` is simpler and more reliable for E2E |
| supertest | E2E tests run through browser, not direct HTTP |
| jest | Vitest already installed for unit tests |
| cypress | Playwright provides better TypeScript support and trace debugging |
| @testing-library/react | For component tests, not E2E (use Vitest) |
| docker-compose | Testcontainers programmatic API is more flexible |
| dotenv-cli | Global setup handles env loading |

---

## Installation Summary

### New Dependencies to Install

```bash
# Update Playwright to latest
pnpm update @playwright/test@^1.58.2
npx playwright install --with-deps

# Add Testcontainers
pnpm add -D testcontainers@^11.11.0 \
  @testcontainers/mysql@^11.11.0 \
  @testcontainers/redis@^11.11.0

# Add test data generation
pnpm add -D drizzle-seed@^0.3.1 \
  @faker-js/faker@^10.3.0
```

### Verify Installation

```bash
# Check Playwright browsers
npx playwright --version

# Verify Docker (required for Testcontainers)
docker --version

# Run a simple test
pnpm test:e2e --grep "smoke"
```

---

## Integration Checklist

- [ ] Update @playwright/test to 1.58.2
- [ ] Install Playwright browsers with dependencies
- [ ] Install Testcontainers core + MySQL + Redis modules
- [ ] Install drizzle-seed and faker.js
- [ ] Modify global-setup.ts to use Testcontainers
- [ ] Modify global-teardown.ts to stop containers
- [ ] Update playwright.config.ts to use project dependencies pattern
- [ ] Create .env.test with static test config
- [ ] Implement worker-scoped authentication fixtures
- [ ] Add external API mocking with page.route()
- [ ] Create seed-database.ts helper
- [ ] Implement Page Object Model structure
- [ ] Configure GitHub Actions workflow
- [ ] Add artifact upload for reports and traces
- [ ] Test locally with: pnpm test:e2e
- [ ] Verify CI run with Docker-in-Docker

---

## Confidence Assessment

| Area | Level | Reason |
|------|-------|--------|
| Playwright | HIGH | Official docs verified, version checked via npm registry |
| Testcontainers | HIGH | Official Node.js docs, GitHub Actions compatibility confirmed |
| Drizzle Seed | MEDIUM | Official Drizzle docs, limited real-world examples |
| GitHub Actions | HIGH | Playwright CI docs, Docker-in-Docker patterns verified |
| BullMQ Testing | HIGH | Testcontainers Redis integration well-documented |

---

## Sources

**Official Documentation:**
- [Playwright Documentation](https://playwright.dev/docs/intro)
- [Testcontainers for Node.js](https://node.testcontainers.org/)
- [Drizzle ORM - Seeding](https://orm.drizzle.team/docs/seed-overview)

**Integration Guides:**
- [Testing: Playwright | Next.js](https://nextjs.org/docs/pages/guides/testing/playwright)
- [Running Testcontainers Tests Using GitHub Actions](https://www.docker.com/blog/running-testcontainers-tests-using-github-actions/)
- [Setting up CI | Playwright](https://playwright.dev/docs/ci-intro)

**Best Practices:**
- [Page Object Model in Playwright with TypeScript](https://medium.com/@anandpak108/page-object-model-in-playwright-with-typescript-best-practices-133fb349c462)
- [Authentication | Playwright](https://playwright.dev/docs/auth)
- [How to Integration Test BullMQ Queues and Workers](https://oneuptime.com/blog/post/2026-01-21-bullmq-integration-testing/view)

**Community Resources:**
- [tRPC E2E Testing Examples](https://github.com/trpc/examples-next-prisma-starter)
- [Mock database in Svelte E2E tests with Drizzle](https://mainmatter.com/blog/2025/08/21/mock-database-in-svelte-tests/)
- [15 Best Practices for Playwright testing in 2026](https://www.browserstack.com/guide/playwright-best-practices)
