# Testing Patterns

**Analysis Date:** 2026-02-24

## Test Framework

**Runner:**
- Vitest 4.0.18 (unit tests)
- Playwright 1.58.2 (E2E tests)
- Config: `vitest.config.ts` and `playwright.config.ts` in project root

**Assertion Library:**
- Vitest built-in expect API
- Playwright built-in assertions (`await expect(...)`)

**Run Commands:**
```bash
pnpm test              # Run all Vitest tests once
pnpm test:watch       # Vitest watch mode
pnpm test:ui          # Vitest UI dashboard
pnpm test:e2e         # Playwright E2E tests (builds app first)
pnpm test:e2e:ui      # Playwright interactive UI mode
pnpm test:e2e:debug   # Playwright debug mode with inspector
pnpm test:e2e:headed  # Playwright headed mode (visible browser)
pnpm vitest run path/to/file.test.ts        # Single unit test
pnpm playwright test path/to/file.spec.ts   # Single E2E test
```

## Test File Organization

**Location:**
- Unit tests: Co-located with source, same directory as code being tested
- E2E tests: Separate directory structure under `e2e/tests/`
- Fixtures and factories: `e2e/fixtures/`, `e2e/factories/`, `e2e/utils/`
- Test setup: `e2e/setup/global-setup.ts`, `e2e/setup/global-teardown.ts`

**Naming:**
- Unit tests: `{name}.test.ts` (e.g., `resolve.test.ts` in same dir as `resolve.ts`)
- E2E tests: `{feature}.spec.ts` (e.g., `signin.spec.ts`)
- Excluded from TypeScript via `tsconfig.json`: `e2e/`, `**/*.test.ts`

**Structure:**
```
src/
├── lib/
│   ├── schedules/
│   │   ├── resolve.ts          # Implementation
│   │   └── resolve.test.ts     # Tests
│   └── policies/
│       ├── escalation.ts
│       └── (escalation.test.ts would go here if needed)
│
e2e/
├── tests/
│   ├── auth/
│   │   ├── signin.spec.ts
│   │   ├── signup.spec.ts
│   │   └── ...
│   ├── dashboard/
│   │   └── ...
│   ├── marketing/
│   │   └── ...
│   └── docs/
│       └── ...
├── fixtures/
│   ├── base.ts           # Base test fixture
│   ├── unauthenticated.ts
│   ├── authenticated.ts
│   └── ...
├── factories/
│   ├── alert-factory.ts
│   ├── user-factory.ts
│   └── ...
├── utils/
│   ├── auth-helpers.ts
│   ├── db-helpers.ts
│   └── cleanup.ts
├── mocks/
│   ├── polar-server.ts
│   └── waha-server.ts
└── setup/
    ├── global-setup.ts
    └── global-teardown.ts
```

## Test Structure

**Unit Test Suite Organization:**

```typescript
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getCurrentOnCallTeam } from "./resolve";

describe("Schedule Resolution", () => {
  let testOrgId: string;
  let testScheduleId: string;

  beforeEach(async () => {
    // Setup test data
    const timestamp = Date.now();
    const org = await db.organization.create({
      data: { id: `test-org-${timestamp}`, name: "Test Org", ... }
    });
    testOrgId = org.id;
  });

  afterEach(async () => {
    // Cleanup in FK-safe order (children before parents)
    await db.schedule.deleteMany({
      where: { organizationId: testOrgId }
    });
    await db.organization.deleteMany({
      where: { id: testOrgId }
    });
  });

  describe("getCurrentOnCallTeam", () => {
    test("returns null for inactive schedule", async () => {
      const result = await getCurrentOnCallTeam(testScheduleId);
      expect(result).toBeNull();
    });

    test("returns first team when queried before rotation start", async () => {
      const result = await getCurrentOnCallTeam(testScheduleId, queryTime);
      expect(result).toBe(teamAId);
    });
  });

  describe("getScheduleResolution", () => {
    test("returns full resolution with shift times", async () => {
      const result = await getScheduleResolution(testScheduleId);
      expect(result?.teamId).toBe(teamAId);
    });
  });
});
```

**E2E Test Suite Organization:**

```typescript
import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import { cleanupTestUser, createTestUser } from "../../utils/auth-helpers";

test.describe("Signin Flow", () => {
  test("displays signin form on login page", async ({ page }) => {
    await page.goto("/login");
    await expect(page.locator(authSelectors.emailInput)).toBeVisible();
  });

  test("successful signin redirects to dashboard", async ({ page }) => {
    const credentials = generateAuthTestCredentials("signin-success");
    await cleanupTestUser(credentials.email);
    await createTestUser(
      credentials.email,
      credentials.password,
      credentials.name,
      true
    );

    await page.goto("/login");
    await page.fill(authSelectors.emailInput, credentials.email);
    await page.fill(authSelectors.passwordInput, credentials.password);
    await page.click(authSelectors.submitButton);

    await page.waitForURL("**/dashboard**", { timeout: 10000 });
    await expect(page).toHaveURL(/\/dashboard/);

    // Cleanup
    await cleanupTestUser(credentials.email);
  });
});
```

**Patterns:**
- `beforeEach()` / `afterEach()` for setup and cleanup
- `describe()` for grouping related tests
- `test()` for individual test cases
- Clear test names that describe the behavior being tested
- Cleanup in reverse dependency order (FK constraints)

## Mocking

**Framework:** Vitest `vi` object (similar to Jest)

**Patterns:**

```typescript
// Mock entire modules
vi.mock("@opentelemetry/sdk-node", () => ({
  NodeSDK: nodeSdkConstructorMock,
}));

// Mock functions within mocked modules
const sdkStartMock = vi.fn();
const nodeSdkConstructorMock = vi.fn(function NodeSDKMock() {
  return { start: sdkStartMock, shutdown: vi.fn() };
});

// Assert mock calls
expect(getNodeAutoInstrumentationsMock).toHaveBeenCalledTimes(1);
expect(nodeSdkConstructorMock).toHaveBeenCalledWith(
  expect.objectContaining({
    instrumentations: autoInstrumentations,
    logRecordProcessors: [batchLogRecordProcessorInstance],
  })
);

// Clear mocks between tests
beforeEach(() => {
  vi.clearAllMocks();
  vi.resetModules();
});
```

**What to Mock:**
- External SDK constructors (NodeSDK, OTLPExporter, etc.)
- External services (OpenTelemetry, Pino)
- Expensive operations that can be stubbed

**What NOT to Mock:**
- Database operations (use real test database with transactions/cleanup)
- Prisma client (use real instance, test data isolation via organization IDs)
- Business logic functions (test the actual behavior)
- Router procedures (test tRPC routers against real database to catch integration issues)

## Fixtures and Factories

**Test Data Creation Pattern:**

Database cleanup happens in `beforeEach`/`afterEach` using timestamps for isolation:

```typescript
beforeEach(async () => {
  const timestamp = Date.now();
  const orgId = `test-org-${timestamp}`;
  const org = await db.organization.create({
    data: {
      id: orgId,
      name: "Test Org",
      slug: `test-org-${timestamp}`,
      createdAt: new Date(),
    },
  });
  testOrgId = org.id;
});

afterEach(async () => {
  if (testOrgId) {
    // Delete children before parents
    await db.schedule.deleteMany({ where: { organizationId: testOrgId } });
    await db.team.deleteMany({ where: { organizationId: testOrgId } });
    await db.organization.deleteMany({ where: { id: testOrgId } });
  }
});
```

**E2E Factories:**

Factory functions for creating test data in E2E tests:

```typescript
// e2e/factories/user-factory.ts
export async function createTestUser(
  email: string,
  password: string,
  name: string,
  isVerified: boolean
): Promise<User> {
  return db.user.create({
    data: { email, password, name, emailVerified: isVerified, ... }
  });
}

// e2e/factories/alert-factory.ts
export async function createTestAlert(
  organizationId: string,
  summary: string
): Promise<Alert> {
  return db.alert.create({
    data: { organizationId, summary, ... }
  });
}
```

**E2E Test Data Helpers:**

Located in `e2e/utils/`:
- `auth-helpers.ts` - Create/cleanup users, get verification tokens
- `db-helpers.ts` - Get test Prisma client, database URL resolution
- `cleanup.ts` - Bulk cleanup of stale test data between test runs
- `test-data.ts` - Generate test credentials with unique IDs

**Location:**
- Factories: `e2e/factories/`
- Utils: `e2e/utils/`
- Cleanup logic: `e2e/utils/cleanup.ts`
- Test data generation: `e2e/utils/test-data.ts`

## Coverage

**Requirements:** Not enforced (no minimum coverage threshold)

**View Coverage:**
```bash
pnpm vitest run --coverage  # Generate coverage report (if coverage tool configured)
```

**Current Coverage:** 17 unit tests (all passing), extensive E2E test suite (20+ test files)

**Coverage Approach:**
- Focus on critical paths: alert acknowledgment, escalation, schedule rotation
- E2E tests provide integration coverage
- Unit tests focus on pure business logic (schedule calculations, policy matching)

## Test Types

**Unit Tests:**
- Scope: Single function or module in isolation
- Location: Co-located with source in `src/`
- Example: `src/lib/schedules/resolve.test.ts` tests schedule rotation logic with real database
- Pattern: Create minimal test data, test function behavior, verify results
- Database: Uses real test database (not mocked), cleaned up after each test

**Integration Tests:**
- Scope: Multiple modules working together
- Location: Within `src/` as `*.test.ts` files
- Example: tRPC router procedures tested against real database
- Pattern: Set up full data context, invoke procedures, verify side effects
- Database: Uses real test database with organization/FK scoping

**E2E Tests:**
- Scope: User-facing workflows end-to-end
- Location: `e2e/tests/`
- Example: `e2e/tests/auth/signin.spec.ts` - user signs in via web UI
- Pattern: Navigate pages, fill forms, click buttons, verify redirects
- Database: Uses real test database, data created via API or direct DB access
- Browser: Chrome (Chromium), configured for parallel execution with 4 workers
- Cleanup: Global cleanup in `setup/global-setup.ts` removes stale data before test run

**E2E Infrastructure:**
- Global setup (`e2e/setup/global-setup.ts`):
  - Loads `DATABASE_URL` from environment or `.env`/`.env.test`
  - Runs `prisma migrate deploy` to sync schema
  - Cleans stale auth state files and test data
  - Starts mock servers (Polar, WAHA)
  - Spawns BullMQ worker process
- Global teardown (`e2e/setup/global-teardown.ts`):
  - Shuts down mock servers
  - Kills worker process
- Web server: Playwright automatically builds and starts production app via `pnpm build && pnpm start`
- Parallelization: 4 workers in CI, configurable locally

## Test Patterns: Common Scenarios

**Async Testing:**

```typescript
test("waits for condition and then asserts", async () => {
  await page.waitForURL("**/dashboard**", { timeout: 10000 });
  await expect(page).toHaveURL(/\/dashboard/);
});

test("schedules auto-resolution correctly", async () => {
  const result = await getScheduleResolution(testScheduleId);
  expect(result?.nextHandoff).toBeInstanceOf(Date);
});
```

**Error Testing:**

```typescript
test("throws TRPCError for not found", async () => {
  const nonExistentId = createId();
  expect(async () => {
    await getScheduleResolution(nonExistentId);
  }).rejects.toThrow();
});

test("returns error result on acknowledgment failure", async () => {
  const result = await acknowledgeAlert("invalid-id", userId);
  expect(result.success).toBe(false);
  expect(result.error).toBeDefined();
});
```

**Database Transaction Testing:**

```typescript
test("rolls back on error in transaction", async () => {
  await expect(
    db.$transaction([
      db.alert.update({ ... }),
      db.escalation.create({ ... }), // Throws
    ])
  ).rejects.toThrow();

  // Verify alert was not updated
  const alert = await db.alert.findUnique({ where: { id: alertId } });
  expect(alert.status).toBe("pending");
});
```

**Selector Testing (E2E):**

```typescript
test("verifies multiple form elements", async ({ page }) => {
  await expect(page.locator(authSelectors.emailInput)).toBeVisible();
  await expect(page.locator(authSelectors.passwordInput)).toBeVisible();
  await expect(page.locator(authSelectors.submitButton)).toBeVisible();

  // Should NOT be visible in signin mode
  await expect(page.locator(authSelectors.nameInput)).not.toBeVisible();
});
```

**Token-Based Testing (E2E):**

```typescript
test("uses verification token to bypass email", async ({ page }) => {
  await createTestUser("test@e2e-test.local", "password", "Test User", false);

  // Get token directly from database (bypasses email)
  const token = await getVerificationToken("test@e2e-test.local", "email-verification");
  expect(token).toBeDefined();

  // Use token in URL
  await page.goto(`/auth/verify-email?token=${token}`);
});
```

## Test Organization Best Practices

1. **Group by feature:** Use `describe()` blocks to organize tests by function/feature
2. **Clear naming:** Test names should describe the behavior, not implementation
3. **Isolated setup:** Each test should have minimal setup (avoid shared state)
4. **Cleanup in reverse:** Delete child records before parents (FK constraints)
5. **Deterministic data:** Use timestamps for unique IDs, avoid randomness where possible
6. **Fail fast:** Unit tests should fail immediately on assertion failure
7. **Logging:** Unit tests log to stdout, E2E tests preserve worker output for debugging
