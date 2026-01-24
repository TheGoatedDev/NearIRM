# Testing Patterns

**Analysis Date:** 2026-01-24

## Test Framework

**Runner:**
- Framework: Playwright Test v1.57.0
- Config: `playwright.config.ts`
- Test location: `e2e/tests/` directory
- Test output: `e2e/playwright-report/` and `e2e/test-results/`

**Assertion Library:**
- Playwright's built-in expect API (`@playwright/test`)
- Type-safe matchers with IntelliSense

**Run Commands:**
```bash
pnpm test:e2e              # Run all E2E tests
pnpm test:e2e:ui          # Run with UI mode (interactive)
pnpm test:e2e:debug       # Run in debug mode
pnpm test:e2e:headed      # Run with visible browser
pnpm test:e2e:chromium    # Run Chromium project only
pnpm test:e2e:report      # View HTML report
```

## Test File Organization

**Location:**
- Separate from source code in `e2e/` directory
- Mirror application structure: `e2e/tests/auth/`, `e2e/tests/{feature}/`
- Test files use `.spec.ts` extension (e.g., `signin.spec.ts`)

**Naming:**
- Descriptive names matching feature being tested (e.g., `signup.spec.ts`, `signin.spec.ts`)
- Plural form for collections (e.g., `auth/signup.spec.ts`)

**Structure:**
```
e2e/
├── tests/
│   └── auth/
│       ├── signin.spec.ts
│       ├── signup.spec.ts
│       ├── email-verification.spec.ts
│       ├── forgot-password.spec.ts
│       ├── reset-password.spec.ts
│       └── magic-link.spec.ts
├── fixtures/
│   └── unauthenticated.ts
├── utils/
│   ├── auth-helpers.ts
│   ├── db-helpers.ts
│   ├── password-utils.ts
│   └── test-data.ts
├── setup/
│   ├── global-setup.ts
│   └── global-teardown.ts
└── .auth/
    └── user.json (authentication state cache)
```

## Test Structure

**Suite Organization:**

From `signin.spec.ts`:
```typescript
/**
 * Signin flow E2E tests.
 *
 * Tests the email/password signin process including:
 * - Form display
 * - Successful signin with verified user
 * - Invalid credentials handling
 * - Unverified user redirect
 * - Forgot password link
 */

import { authSelectors, expect, test } from "../../fixtures/unauthenticated";
import { cleanupTestUser, createTestUser } from "../../utils/auth-helpers";
import { generateAuthTestCredentials } from "../../utils/test-data";

test.describe("Signin Flow", () => {
  test("displays signin form on auth page", async ({ page }) => {
    // test implementation
  });

  test("successful signin redirects to dashboard", async ({ page }) => {
    // test implementation
  });
});
```

**Patterns:**
- File-level JSDoc describing test suite purpose
- Imports organized: fixtures → helpers → test data
- `test.describe()` to group related tests with descriptive name
- Individual `test()` calls with clear names matching user workflows
- Async test functions receiving `{ page }` from Playwright fixture

## Mocking

**Framework:** Database fixtures with direct data insertion (no HTTP mocking)

**Patterns:**
- Tests bypass email delivery by querying database directly
- Helper functions in `e2e/utils/auth-helpers.ts` provide direct database access
- Test data created through SQL insertion via Drizzle ORM
- No Testcontainers or mock servers for email

**Database Approach:**

From `auth-helpers.ts`:
```typescript
/**
 * Create a test user directly in the database.
 * Bypasses the signup flow for faster test setup.
 */
export async function createTestUser(
  email: string,
  password: string,
  name: string,
  verified = false,
): Promise<{ userId: string }> {
  const db = await getTestDb();
  // Direct INSERT using Drizzle ORM
  await db.insert(user).values({...});
  await db.insert(account).values({...});
  return { userId };
}
```

**What to Mock:**
- Email delivery (use database queries instead of waiting for SMTP)
- Verification tokens (create directly in database)
- User creation (insert test data via database)
- Database state (create, modify, delete test data before/after tests)

**What NOT to Mock:**
- UI interactions (use page.goto, page.click, page.fill)
- Form submissions (let actual endpoints handle them)
- Authentication flows (let Better Auth process them)
- Redirects (verify with page.waitForURL)

## Fixtures and Factories

**Test Data:**

From `test-data.ts`:
```typescript
/**
 * Generate unique test email with timestamp suffix.
 * Ensures no collisions across test runs.
 */
export function generateTestEmail(prefix = "test"): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}+${timestamp}${random}@e2e-test.local`;
}

/**
 * Generate auth test credentials with unique email.
 */
export function generateAuthTestCredentials(prefix = "auth") {
  return {
    email: generateTestEmail(prefix),
    password: "TestPassword123!",
    name: `Test User ${Date.now()}`,
  };
}

// Standard test user for authenticated tests
export const STANDARD_TEST_USER = {
  email: "e2e-standard@test.local",
  password: "E2ETestPassword123!",
  name: "E2E Standard User",
};
```

**Custom Fixtures:**

From `fixtures/unauthenticated.ts`:
```typescript
/**
 * Unauthenticated test fixture.
 * Extends the base Playwright test with an empty storage state,
 * ensuring no authentication cookies are present.
 */
export const test = base.extend({
  storageState: async ({}, use) => {
    await use({ cookies: [], origins: [] });
  },
});

export const authSelectors = {
  nameInput: "#name",
  emailInput: "#email",
  passwordInput: "#password",
  confirmPasswordInput: "#confirmPassword",
  submitButton: 'button[type="submit"]',
  errorMessage: ".bg-destructive\\/10",
  // ... more selectors
};
```

**Location:**
- Test data generators: `e2e/utils/test-data.ts`
- Database helpers: `e2e/utils/db-helpers.ts`
- Auth helpers: `e2e/utils/auth-helpers.ts`
- Custom fixtures: `e2e/fixtures/unauthenticated.ts`
- Setup/teardown: `e2e/setup/global-setup.ts`, `e2e/setup/global-teardown.ts`

## Coverage

**Requirements:** No coverage enforcement (not configured)

**View Coverage:** Coverage not integrated (no command available)

**Testing Focus:** End-to-end user workflows rather than code coverage metrics

## Test Types

**Unit Tests:**
- Not used in this project
- All testing is E2E focused

**Integration Tests:**
- Not separate category; E2E tests serve as integration tests
- Tests interact with real database and application server
- No mock APIs or isolated components

**E2E Tests:**
- Primary testing approach
- Framework: Playwright Test
- Scope: User workflows from browser UI to backend
- Database: Real test MySQL instance
- Auth: Better Auth with email verification flows
- Examples:
  - `signin.spec.ts` - Email/password signin
  - `signup.spec.ts` - Account creation and validation
  - `email-verification.spec.ts` - Email verification flows
  - `magic-link.spec.ts` - Passwordless auth via magic links
  - `forgot-password.spec.ts` - Password reset flows
  - `reset-password.spec.ts` - Password reset completion

## Setup and Teardown

**Global Setup:** `e2e/setup/global-setup.ts`

Runs once before all tests:
1. Load DATABASE_URL from environment/config files (priority: env var → `.env.test` → `.env`)
2. Run database migrations with `pnpm db:push`
3. Start Next.js dev server in detached mode
4. Poll server health (wait for response at `http://localhost:3000`)
5. Save server PID to `e2e/.server-info.json` for teardown
6. Set environment variables for SMTP (MailHog), auth secrets, Stripe test keys

**Global Teardown:** `e2e/setup/global-teardown.ts`

Runs once after all tests:
1. Read server PID from `e2e/.server-info.json`
2. Kill the dev server process
3. Close database connections with `closeTestDb()`

**Database Configuration:**
```typescript
// From global-setup.ts
function getTestEnv(databaseUrl: string): NodeJS.ProcessEnv {
  return {
    ...process.env,
    DATABASE_URL: databaseUrl,
    NODE_ENV: "test",
    BETTER_AUTH_SECRET: "e2e-test-secret-at-least-32-chars-long",
    BETTER_AUTH_URL: "http://localhost:3000",
    SMTP_HOST: "localhost",
    SMTP_PORT: "1025",
    SMTP_USER: "test",
    SMTP_PASS: "test",
    SMTP_FROM: "test@e2e-test.local",
    SMTP_SECURE: "false",
    // Plus Stripe and Web Push test keys
  };
}
```

**Playwright Configuration:**
```typescript
// From playwright.config.ts
export default defineConfig({
  testDir: "./e2e/tests",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 4 : 4,
  reporter: [["html", { outputFolder: "e2e/playwright-report" }], ["list"]],
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  globalSetup: path.resolve(__dirname, "./e2e/setup/global-setup.ts"),
  globalTeardown: path.resolve(__dirname, "./e2e/setup/global-teardown.ts"),
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        storageState: "e2e/.auth/user.json",
      },
    },
  ],
});
```

## Common Patterns

**Async Testing:**

From `auth-helpers.ts`:
```typescript
export async function waitForVerificationToken(
  email: string,
  type?: TokenType,
  timeout = 5000,
  interval = 200,
): Promise<string> {
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const token = await getVerificationToken(email, type);
    if (token) {
      return token;
    }
    await new Promise((resolve) => setTimeout(resolve, interval));
  }

  throw new Error(
    `Verification token not found for ${email} within ${timeout}ms`,
  );
}
```

**Error Testing:**

From `signup.spec.ts`:
```typescript
test("shows error when passwords do not match", async ({ page }) => {
  await page.goto("/auth");
  await page.click(authSelectors.signUpLink);

  // Fill form with mismatched passwords
  const credentials = generateAuthTestCredentials();
  await page.fill(authSelectors.nameInput, credentials.name);
  await page.fill(authSelectors.passwordInput, credentials.password);
  await page.fill(authSelectors.confirmPasswordInput, "DifferentPassword123!");

  // Submit and expect error
  await page.click(authSelectors.submitButton);

  // Check for error message
  await expect(page.locator(authSelectors.errorMessage)).toContainText(
    "Passwords do not match",
  );
});
```

**Navigation and Redirect Testing:**

From `signin.spec.ts`:
```typescript
test("successful signin redirects to dashboard", async ({ page }) => {
  const credentials = generateAuthTestCredentials("signin-success");

  // Create test user in DB
  await cleanupTestUser(credentials.email);
  await createTestUser(
    credentials.email,
    credentials.password,
    credentials.name,
    true,
  );

  await page.goto("/auth");
  await page.fill(authSelectors.emailInput, credentials.email);
  await page.fill(authSelectors.passwordInput, credentials.password);
  await page.click(authSelectors.submitButton);

  // Wait for redirect and verify URL
  await page.waitForURL("/", { timeout: 10000 });
  await expect(page).toHaveURL("/");

  // Clean up
  await cleanupTestUser(credentials.email);
});
```

**Token Extraction Pattern:**

From `auth-helpers.ts`:
```typescript
export async function getVerificationToken(
  email: string,
  type?: TokenType,
): Promise<string | null> {
  const db = await getTestDb();

  // Different token types have different storage patterns
  switch (type) {
    case "email-verification":
      // Search by value (email) and extract token from identifier
      records = await db
        .select({ identifier: verification.identifier, value: verification.value })
        .from(verification)
        .where(
          and(
            eq(verification.value, email),
            gt(verification.expiresAt, new Date()),
          ),
        )
        .orderBy(desc(verification.createdAt))
        .limit(1);
      // Token is in identifier field after "email-verification:" prefix
      if (records.length === 0) return null;
      return records[0].identifier.replace("email-verification:", "");
    // ... other token types
  }
}
```

**Test Cleanup Pattern:**

All tests clean up after themselves:
```typescript
// From signup.spec.ts
test("successful signup redirects to verify-email page", async ({ page }) => {
  const credentials = generateAuthTestCredentials("signup-test");

  // Clean up any existing user with this email BEFORE test
  await cleanupTestUser(credentials.email);

  // ... test code ...

  // Clean up AFTER test
  await cleanupTestUser(credentials.email);
});
```

## Environment Configuration

**Required env vars for tests:**
- `DATABASE_URL` - MySQL test database connection string
- `BETTER_AUTH_SECRET` - Auth secret (set by global-setup)
- `BETTER_AUTH_URL` - Base URL (http://localhost:3000)
- `SMTP_*` - Email config (MailHog localhost:1025)
- `STRIPE_*` - Stripe test keys
- `WEB_PUSH_*` - Web Push test keys

**CI Configuration:**
- GitHub Actions uses service containers for MySQL and MailHog
- Tests run with 4 workers in parallel on CI
- 2 retries on CI (0 retries locally)

---

*Testing analysis: 2026-01-24*
