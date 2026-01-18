# Testing

Comprehensive guide to testing in NEAR IRM.

---

## ⚠️ Current State & Limitations

**Last Updated:** 2026-01-17

### Test Coverage Status: Smoke Tests Only

The current E2E test suite (12 tests) **does NOT test actual functionality**. Tests verify only that:
- Pages load without errors
- JavaScript executes
- Content exists (any content)

### What's NOT Tested

**Critical gaps:**
- ❌ No user interactions (clicks, form submissions, navigation)
- ❌ No alert creation/editing/deletion workflows
- ❌ No target management workflows
- ❌ No delivery testing
- ❌ No billing/subscription workflows
- ❌ No authentication flows (comments admit this)
- ❌ No multi-tenancy isolation
- ❌ No error handling
- ❌ No form validation

### Known Issues

1. **Database Disconnection** - Test database and dev server use different databases
   - Global setup creates test user in Testcontainer MySQL
   - Dev server reads from local `.env` DATABASE_URL
   - Auth state references non-existent user in dev server's database

2. **Weak Assertions** - Tests use generic checks that always pass
   - `expect(body).toBeTruthy()` passes for error pages
   - `expect(content.length).toBeGreaterThan(100)` passes for broken UI
   - No specific element or workflow verification

3. **Reliability Issues**
   - `waitForTimeout(2000)` causes flakiness on slow systems
   - Parallel execution risks race conditions (not currently an issue since tests don't modify data)
   - CI uses placeholder DATABASE_URL

### Test Suite Value: 2/10

**What current tests catch:**
- Server fails to start
- Critical JavaScript errors
- 404 errors

**What current tests miss:**
- Everything else (features broken, forms don't work, data doesn't save, auth fails, etc.)

### Improvement Plan

See plan file for comprehensive improvement strategy. Immediate priorities:
1. ✅ Document current limitations (this section)
2. 🔄 Fix database connection and reliability issues
3. 🔄 Implement 3-5 critical path tests with real workflows
4. 📋 Expand to comprehensive coverage

**Note:** Until improvements are implemented, treat test passes as "app starts successfully" not "app works correctly."

---

## Philosophy

Testing is critical for maintaining confidence in a multi-tenant application where data isolation bugs could be catastrophic. Our testing strategy focuses on:

1. **E2E Testing with Playwright** - Verify the entire application works correctly
2. **Database Isolation with Testcontainers** - True test isolation without manual setup
3. **CI/CD Integration** - Automated testing on every push

We prioritize E2E tests over unit tests because:
- **Integration is critical** - Most bugs occur at integration points (auth, database, API)
- **Better ROI** - E2E tests verify actual user workflows
- **Confidence in deployment** - If E2E tests pass, the app works

---

## Why E2E Testing?

### The Problem with Unit Tests Alone

Unit tests are valuable, but they miss critical issues:

```typescript
// ✅ Unit test passes
test("getUserById returns user", () => {
  const user = getUserById("123");
  expect(user).toBeDefined();
});

// ❌ But in production...
// - Database connection fails
// - Session expires mid-request
// - Organization scoping is bypassed
// - Frontend can't parse the response
```

### What E2E Tests Catch

E2E tests verify the **entire stack**:

1. **Frontend renders correctly**
2. **User interactions work** (clicks, forms, navigation)
3. **API calls succeed**
4. **Database queries return correct data**
5. **Authentication/authorization works**
6. **Organization scoping is enforced**

### Real-World Example

A unit test might verify that `createAlert()` inserts a database row. But only an E2E test will catch:

- The "Create Alert" button is invisible due to CSS bug
- Form validation prevents submission with valid data
- API returns 500 due to missing environment variable
- Alert appears in wrong organization (multi-tenancy bug)
- Page doesn't refresh after creation

---

## Testcontainers: Zero-Config Database Testing

### The Traditional Approach (Manual Test Database)

**Problems:**
```bash
# 1. Developer needs to set up test database manually
mysql -u root -p
CREATE DATABASE test_db;

# 2. Configure .env.test with connection details
DATABASE_URL="mysql://root:password@localhost:3306/test_db"

# 3. Run migrations
pnpm db:push

# 4. Tests run, leaving behind test data
pnpm test

# 5. Cleanup required (often forgotten)
mysql -u root -p test_db -e "TRUNCATE TABLE users;"
```

**Issues:**
- Manual setup required for every developer
- Test data pollution between runs
- Flaky tests due to shared state
- Forgot to clean up? Next test run breaks
- CI needs separate database provisioning

### The Testcontainers Approach

**Automatic:**
```bash
# Just run tests. That's it.
pnpm test:e2e

# Behind the scenes:
# 1. Docker starts MySQL 8.0 container (5-10s)
# 2. Schema automatically pushed
# 3. Tests run against fresh database
# 4. Container destroyed after tests
# 5. Zero cleanup needed
```

**Benefits:**
- ✅ **Zero manual setup** - Just run `pnpm test:e2e`
- ✅ **True isolation** - Fresh database every run
- ✅ **Safe parallel execution** - Each run gets own container
- ✅ **Automatic cleanup** - Container destroyed after tests
- ✅ **CI-friendly** - GitHub Actions has Docker by default
- ✅ **Production parity** - Uses same MySQL version

### How Testcontainers Works

```typescript
// e2e/utils/container.ts
export async function startMySqlContainer() {
  // Start MySQL 8.0 in Docker
  const container = await new MySqlContainer("mysql:8.0")
    .withDatabase("test_db")
    .withExposedPorts(3306)  // Random port to avoid conflicts
    .start();
  
  return container;
}

// e2e/setup/global-setup.ts
async function globalSetup() {
  // 1. Start container
  const container = await startMySqlContainer();
  
  // 2. Push schema
  await execAsync(`DATABASE_URL="${databaseUrl}" npx drizzle-kit push`);
  
  // 3. Create test data
  await createTestUser();
  
  // Tests run...
}

// e2e/setup/global-teardown.ts
async function globalTeardown() {
  // Container destroyed automatically
  await stopMySqlContainer();
}
```

**Test Lifecycle:**

```
Test Run Start
     ↓
🐳 Docker starts MySQL container (~5-10s)
     ↓
📦 drizzle-kit push creates tables
     ↓
👤 Test user + organization created
     ↓
🔐 Auth state stored
     ↓
✅ Tests execute (parallel safe!)
     ↓
🛑 Container stops & destroyed
     ↓
Test Run Complete
```

---

## Our E2E Test Setup

### Architecture

```
e2e/
├── fixtures/
│   ├── test-helpers.ts      # Custom Playwright fixtures
│   └── auth.setup.ts         # Authentication state setup
├── setup/
│   ├── global-setup.ts       # Start container + migrations
│   └── global-teardown.ts    # Stop container
├── tests/
│   ├── ✅ alert-workflows.spec.ts      # Alert creation & management (6 tests)
│   ├── ✅ target-workflows.spec.ts     # Target CRUD operations (13 tests)
│   ├── ✅ dashboard-integration.spec.ts # Full dashboard workflows (9 tests)
│   ├── ✅ alert-sending.spec.ts        # Alert delivery workflows (7 tests)
│   ├── ✅ error-handling.spec.ts       # Edge cases & errors (12 tests)
│   ├── ⚠️ auth.spec.ts                # Smoke tests only (deprecated)
│   ├── ⚠️ dashboard.spec.ts           # Smoke tests only (deprecated)
│   └── ⚠️ billing.spec.ts             # Smoke tests only (deprecated)
└── utils/
    ├── container.ts          # Testcontainers MySQL setup
    ├── db-helpers.ts         # Database utilities
    └── test-data.ts          # Test data generators
```

**Legend:**
- ✅ Real E2E tests with user workflows and specific assertions
- ⚠️ Smoke tests only (verify pages load, no actual functionality tested)

### Test Files Overview

#### Active Test Files (47 real E2E tests)

**alert-workflows.spec.ts** (6 tests)
- Display dashboard and empty states
- Create alerts with title, body, and severity
- Form validation (disable submit when empty)
- Alert count badge updates
- Severity level selection

**target-workflows.spec.ts** (13 tests)
- Display empty state for targets
- Create email, Slack, and webhook targets
- Form validation and input labels
- Target count badge updates
- Delete target with confirmation dialog
- Cancel deletion workflow

**dashboard-integration.spec.ts** (9 tests)
- Display authenticated dashboard layout
- Stats cards with correct labels
- Stats update when creating alerts/targets
- Navigate between sections
- Complete full workflows (alert + target creation)
- Data persistence after page reload
- Handle rapid successive actions

**alert-sending.spec.ts** (7 tests)
- Send alerts to targets
- View deliveries section
- View deliveries for specific alert
- Display severity colors
- Minimum required fields
- Alert creation timestamps

**error-handling.spec.ts** (12 tests)
- Handle empty form submissions
- Handle very long inputs (titles, bodies)
- Handle special characters (XSS prevention)
- Invalid email addresses
- Whitespace-only inputs
- Rapid button clicking (prevent duplicates)
- Network-like delays (loading states)
- UI recovery after errors
- Page reload without losing auth
- No sensitive data in console

#### Deprecated Test Files (12 smoke tests)

**auth.spec.ts, dashboard.spec.ts, billing.spec.ts**
- Only verify pages load without errors
- No user interactions tested
- Generic assertions that always pass
- Kept for backward compatibility
- See new test files for real E2E tests

### Configuration

**playwright.config.ts:**
```typescript
export default defineConfig({
  testDir: "./e2e/tests",
  fullyParallel: true,
  workers: 4,  // Safe with Testcontainers!
  
  globalSetup: "./e2e/setup/global-setup.ts",
  globalTeardown: "./e2e/setup/global-teardown.ts",
  
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
});
```

### Test Structure

**Example Test:**
```typescript
// e2e/tests/dashboard.spec.ts
import { test, expect } from "../fixtures/test-helpers";

test.describe("Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("should display alerts", async ({ page }) => {
    // Test actual user workflow
    await page.click('button:has-text("Create Alert")');
    await page.fill('[name="title"]', "Test Alert");
    await page.fill('[name="body"]', "Test Body");
    await page.click('button[type="submit"]');
    
    // Verify in UI
    await expect(page.locator('text=Test Alert')).toBeVisible();
  });
});
```

---

## Running Tests

### Local Development

**Prerequisites:**
- Docker Desktop running
- Dev server running on `http://localhost:3000`

**Commands:**
```bash
# Run all E2E tests (59 total: 47 real + 12 smoke)
pnpm test:e2e

# Run specific test file
pnpm test:e2e alert-workflows    # Alert creation tests
pnpm test:e2e target-workflows   # Target management tests
pnpm test:e2e dashboard-integration # Dashboard workflow tests
pnpm test:e2e alert-sending      # Alert delivery tests
pnpm test:e2e error-handling     # Edge case tests

# Run with interactive UI
pnpm test:e2e:ui

# Run in headed mode (see browser)
pnpm test:e2e:headed

# Debug a specific test
pnpm test:e2e:debug

# Run only Chromium tests
pnpm test:e2e:chromium

# View last test report
pnpm test:e2e:report
```

### What Happens When You Run Tests

```bash
$ pnpm test:e2e

🐳 Starting MySQL Testcontainer...
✅ MySQL Testcontainer started
📍 Connection: localhost:55001

📦 Running database schema push...
✅ Schema pushed to database

🔐 Setting up authentication state...
✅ Test user created: test-xyz@example.com
✅ Test organization created: test-org-abc
✅ User linked to organization

Running 59 tests using 4 workers

✓ [chromium] › alert-workflows.spec.ts:9:2 › should display dashboard (0.8s)
✓ [chromium] › alert-workflows.spec.ts:18:2 › should create new alert (2.1s)
✓ [chromium] › target-workflows.spec.ts:9:2 › should create email target (1.9s)
✓ [chromium] › dashboard-integration.spec.ts:9:2 › should display layout (0.9s)
...

47 passed, 12 deprecated (45.2s)

🛑 Stopping MySQL Testcontainer...
✅ MySQL Testcontainer stopped
```

**Note:** The 12 "deprecated" tests are the old smoke tests (auth, dashboard, billing). They still run but only verify pages load.

### Debugging Failed Tests

When a test fails, Playwright captures:

1. **Screenshot** - Visual state when failure occurred
2. **Video** - Recording of the entire test
3. **Trace** - Timeline of all actions and network requests

**View artifacts:**
```bash
# Open HTML report
pnpm test:e2e:report

# View trace for specific test
pnpm exec playwright show-trace e2e/test-results/.../trace.zip
```

---

## CI/CD Integration

### GitHub Actions

Tests run automatically on:
- Push to `main` branch
- Pull requests

**Workflow:** `.github/workflows/playwright.yml`

```yaml
- name: Run Playwright tests
  run: pnpm test:e2e
  # Testcontainers automatically starts MySQL
  # GitHub Actions provides Docker by default
```

**Artifacts uploaded on failure:**
- Test reports (HTML)
- Screenshots
- Videos
- Trace files

---

## Writing New Tests

### Guidelines for Good E2E Tests

**✅ Good E2E Test:**
- Tests complete user workflows
- Uses specific assertions with role-based selectors
- Verifies actual UI elements and text
- Handles async operations properly
- Would catch real bugs if feature breaks

**❌ Bad E2E Test (Smoke Test):**
- Only checks page loads
- Uses generic assertions (`toBeTruthy()`)
- Would pass even if feature is broken
- Doesn't test user interactions
- False sense of security

### Examples from Our Test Suite

#### Good Example: Alert Creation Workflow

```typescript
// e2e/tests/alert-workflows.spec.ts
test("should create a new alert with title and body", async ({ page }) => {
  // Navigate to create form
  await page.getByRole("tab", { name: "Create" }).click();
  
  // Fill form with specific data
  const alertTitle = "Test Production Outage";
  const alertBody = "API service is experiencing high latency";
  
  await page.locator("#alert-title").fill(alertTitle);
  await page.locator("#alert-body").fill(alertBody);
  
  // Select severity
  await page.locator("#alert-severity").click();
  await page.getByRole("option", { name: /high/i }).click();
  
  // Submit form
  await page.getByRole("button", { name: "Create alert" }).click();
  
  // Verify success with specific assertion
  await expect(page.getByText("Alert created successfully")).toBeVisible();
  
  // Verify alert appears in list with correct data
  await page.getByRole("tab", { name: "All Alerts" }).click();
  await expect(page.getByRole("cell", { name: alertTitle })).toBeVisible();
  await expect(page.getByRole("row").filter({ hasText: alertTitle }).getByText("high")).toBeVisible();
});
```

**Why this is good:**
- Tests complete workflow (navigate → fill → submit → verify)
- Uses specific selectors (`getByRole`, `getByText`)
- Verifies exact UI elements appear
- Would fail if any step breaks

#### Bad Example: Smoke Test

```typescript
// DON'T DO THIS (from old deprecated tests)
test("should display auth form", async ({ page }) => {
  await page.goto("/auth");
  await page.waitForLoadState("networkidle");

  const body = await page.textContent("body");
  expect(body).toBeTruthy();
  expect(body!.length).toBeGreaterThan(100);
});
```

**Why this is bad:**
- Only checks page has content (any content)
- Would pass if page showed error message
- Doesn't verify form actually exists
- Provides no value for catching bugs

### Test Structure Best Practices

**1. Use Descriptive Test Names**
```typescript
// ✅ Good
test("should create email target and display in list", ...)
test("should disable submit button when fields are empty", ...)
test("should show validation error for invalid email", ...)

// ❌ Bad
test("should work", ...)
test("test target creation", ...)
test("check form", ...)
```

**2. Use Role-Based Selectors**
```typescript
// ✅ Good (semantic, accessible)
await page.getByRole("button", { name: "Create alert" }).click();
await page.getByRole("heading", { name: "Dashboard" }).toBeVisible();
await page.getByLabel("Title").fill("Test");

// ⚠️ Acceptable (specific enough)
await page.locator("#alert-title").fill("Test");

// ❌ Bad (fragile, not semantic)
await page.locator("div > button.btn-primary").click();
await page.locator("body > div:nth-child(2)").toBeVisible();
```

**3. Wait Properly for Async Operations**
```typescript
// ✅ Good
await page.getByRole("button", { name: "Create" }).click();
await expect(page.getByText("Created successfully")).toBeVisible();

// ⚠️ Acceptable for specific cases
await page.waitForLoadState("networkidle");

// ❌ Bad (flaky, arbitrary time)
await page.waitForTimeout(2000);
```

**4. Test Complete Workflows**
```typescript
// ✅ Good (tests end-to-end workflow)
test("should complete full alert creation and sending workflow", async ({ page }) => {
  // 1. Create target
  await createEmailTarget(page, "Engineering Team", "eng@example.com");
  
  // 2. Create alert
  await createAlert(page, "System Overload", "CPU usage exceeded 90%");
  
  // 3. Send alert
  await sendAlert(page, "System Overload");
  
  // 4. Verify delivery
  await expect(page.getByText("Alert sent to all targets")).toBeVisible();
});

// ❌ Bad (only tests one step)
test("should display alert form", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#alerts")).toBeVisible();
});
```

### Common Patterns from Our Tests

**Pattern 1: Create and Verify**
```typescript
// Create something and verify it appears
await page.getByRole("button", { name: "Add target" }).click();
await page.locator("#target-name").fill("Test Target");
await page.locator("#target-value").fill("test@example.com");
await page.getByRole("dialog").getByRole("button", { name: "Add target" }).click();

await expect(page.getByText("Target added successfully")).toBeVisible();
await expect(page.getByRole("cell", { name: "Test Target" })).toBeVisible();
```

**Pattern 2: Form Validation**
```typescript
// Verify button disabled when form invalid
await page.getByRole("tab", { name: "Create" }).click();
const createButton = page.getByRole("button", { name: "Create alert" });

// Empty form - button disabled
await expect(createButton).toBeDisabled();

// Fill required fields - button enabled
await page.locator("#alert-title").fill("Test");
await page.locator("#alert-body").fill("Body");
await expect(createButton).toBeEnabled();
```

**Pattern 3: Count Badge Updates**
```typescript
// Verify UI updates after actions
const badge = page.locator("#alerts").getByRole("status");
const initialCount = Number.parseInt(await badge.textContent() || "0", 10);

// Perform action
await createAlert(page, "Test Alert", "Test Body");

// Verify count incremented
await expect(badge).toHaveText(String(initialCount + 1));
```

### Test File Template

```typescript
import { test, expect } from "../fixtures/test-helpers";

test.describe("Feature Name", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
  });

  test("should perform main workflow successfully", async ({ page }) => {
    // 1. Navigate to feature
    
    // 2. Interact with UI
    
    // 3. Verify outcome with specific assertions
    
    // Use role-based selectors
    // Wait for async operations properly
    // Test complete user workflow
  });

  test("should handle validation errors", async ({ page }) => {
    // Test error cases
  });

  test("should handle edge cases", async ({ page }) => {
    // Test boundary conditions
  });
});
```

---

## Test Coverage

### Current Test Suites (59 Total Tests)

**Real E2E Tests (47 tests)**

**Alert Workflows (6 tests)** ✅
- Display dashboard and empty states
- Create alerts with validation
- Severity selection
- Count badge updates

**Target Workflows (13 tests)** ✅
- Create email/Slack/webhook targets
- Form validation
- Delete with confirmation
- Count badge updates

**Dashboard Integration (9 tests)** ✅
- Display authenticated layout
- Stats cards and updates
- Complete workflows
- Data persistence
- Rapid actions handling

**Alert Sending (7 tests)** ✅
- Send alerts to targets
- View deliveries
- Severity colors
- Timestamps
- Minimum required fields

**Error Handling (12 tests)** ✅
- Empty form submissions
- Long inputs
- Special characters (XSS prevention)
- Invalid email addresses
- Whitespace inputs
- Rapid clicking
- Loading states
- UI recovery after errors
- Page reload
- No sensitive data in console

**Deprecated Smoke Tests (12 tests)** ⚠️
- Authentication (3 tests) - pages load only
- Dashboard (5 tests) - pages load only  
- Billing (4 tests) - pages load only

### Test Coverage Gaps

**Not Yet Tested:**
1. **Multi-tenancy isolation** - Requires database connection fix
2. **Billing workflows** - Requires Stripe test integration
3. **Authentication flows** - Login, signup, magic link
4. **Organization switching** - Multiple org contexts
5. **Delivery details** - Full delivery tracking workflows
6. **Target testing** - Test button to verify targets work
7. **Alert editing** - Modify existing alerts
8. **Bulk operations** - Select multiple items

**Next Priority:**
1. Fix database connection (dev server + Testcontainer)
2. Add multi-tenancy isolation tests
3. Add organization switching tests
4. Add alert editing workflows

---

## Troubleshooting

### Docker Not Running

**Error:**
```
❌ Failed to start container: Cannot connect to Docker daemon
```

**Solution:**
```bash
# Start Docker Desktop
# macOS: Open Docker Desktop app
# Linux: sudo systemctl start docker
```

### Port Conflicts

**Error:**
```
❌ Port 3306 already in use
```

**Solution:**
Testcontainers uses random ports, so this shouldn't happen. If it does:
```bash
# Stop conflicting MySQL
brew services stop mysql
# or
sudo systemctl stop mysql
```

### Dev Server Not Running

**Error:**
```
❌ Error: connect ECONNREFUSED 127.0.0.1:3000
```

**Solution:**
```bash
# Start dev server in another terminal
pnpm dev
```

### Tests Timeout

**Error:**
```
❌ Test timeout of 30000ms exceeded
```

**Possible causes:**
1. Dev server is slow to respond
2. Database query is hanging
3. Network request is failing

**Debug:**
```bash
# Run with headed mode to see what's happening
pnpm test:e2e:headed

# Or debug mode
pnpm test:e2e:debug
```

### Flaky Tests

If tests pass locally but fail in CI:

1. **Check timing issues** - Add `waitForLoadState("networkidle")`
2. **Verify selectors** - Use stable selectors (data-testid)
3. **Check logs** - View GitHub Actions output
4. **View artifacts** - Download screenshots/videos from CI

---

## Performance

### Test Execution Time

**Typical times:**
- Container startup: 5-10 seconds
- Schema push: 2-3 seconds
- Per test: 1-2 seconds
- Total suite: ~20 seconds

**Optimization tips:**
- Tests run in parallel (4 workers)
- Container reused across all tests (single startup)
- No cleanup needed (container destroyed at end)

---

## Future Improvements

### Potential Enhancements

1. **Visual Regression Testing**
   - Screenshot comparison
   - Detect UI changes

2. **Performance Testing**
   - Lighthouse integration
   - Load time assertions

3. **Accessibility Testing**
   - axe-core integration
   - ARIA compliance checks

4. **API Testing**
   - Dedicated API test suite
   - Schema validation

5. **Mobile Testing**
   - Test on mobile viewports
   - Touch interactions

---

## Resources

### Documentation

- [Playwright Docs](https://playwright.dev)
- [Testcontainers Docs](https://testcontainers.com)
- [Testing Best Practices](https://kentcdodds.com/blog/write-tests)

### Internal Documentation

- [`README.md`](../README.md) - Quick start guide
- [`LEARNINGS.md`](./LEARNINGS.md) - Testing learnings
- [`DECISIONS_LOG.md`](./DECISIONS_LOG.md) - Why we chose this approach

---

## Summary

**Our testing philosophy:**

1. ✅ **E2E tests provide the most value** - They test real user workflows
2. ✅ **Testcontainers eliminates setup friction** - Just run `pnpm test:e2e`
3. ✅ **True isolation prevents flaky tests** - Fresh database every run
4. ✅ **CI integration catches issues early** - Automated testing on every push

**Result:** Confidence in deployment without manual testing overhead.
