# Testing

Comprehensive guide to testing in NEAR IRM.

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
│   ├── auth.spec.ts          # Authentication flows
│   ├── dashboard.spec.ts     # Dashboard functionality
│   └── billing.spec.ts       # Subscription management
└── utils/
    ├── container.ts          # Testcontainers MySQL setup
    ├── db-helpers.ts         # Database utilities
    └── test-data.ts          # Test data generators
```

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
# Run all E2E tests
pnpm test:e2e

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

Running 12 tests using 4 workers

✓ [chromium] › auth.spec.ts:11:2 › should load auth page (1.0s)
✓ [chromium] › dashboard.spec.ts:9:2 › should load dashboard (1.2s)
✓ [chromium] › billing.spec.ts:9:2 › should load billing page (1.1s)
...

12 passed (18.3s)

🛑 Stopping MySQL Testcontainer...
✅ MySQL Testcontainer stopped
```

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

### 1. Create Test File

```typescript
// e2e/tests/new-feature.spec.ts
import { test, expect } from "../fixtures/test-helpers";

test.describe("New Feature", () => {
  test("should do something", async ({ page }) => {
    // Your test here
  });
});
```

### 2. Use Test Data Generators

```typescript
import { generateTestUserData } from "../utils/test-data";

const userData = generateTestUserData();
// { id, name, email, emailVerified }
```

### 3. Clean Test Data (If Needed)

**Not usually needed** - Container is destroyed after tests!

But if you need to clean up within a test:
```typescript
import { cleanupUser } from "../utils/db-helpers";

test.afterEach(async () => {
  await cleanupUser(testUserId);
});
```

### 4. Best Practices

**DO:**
- Test actual user workflows (not implementation details)
- Use meaningful test descriptions
- Wait for network idle before assertions
- Verify UI state, not just data
- Use `beforeEach` for common setup

**DON'T:**
- Test internal functions (use E2E to test behavior)
- Make tests dependent on each other
- Hard-code user IDs or data (use generators)
- Skip cleanup (but container handles most of it)
- Test authentication state (complex, focus on functionality)

---

## Test Coverage

### Current Test Suites

**Authentication (3 tests)**
- Auth page loads correctly
- Auth form displays
- Navigation works

**Dashboard (5 tests)**
- Dashboard loads
- Navigation elements display
- Section navigation works
- Page interactions function
- No console errors

**Billing (4 tests)**
- Billing page loads
- Subscription info displays
- Navigation to billing works
- No JavaScript errors

### Adding More Tests

**Recommended additions:**

1. **Alert Management**
   - Create alert
   - Edit alert
   - Delete alert
   - View alert deliveries

2. **Target Management**
   - Add notification target
   - Edit target configuration
   - Test target
   - Delete target

3. **Organization Management**
   - Switch organizations
   - Create organization
   - Organization isolation (critical!)

4. **Subscription Flows**
   - Start trial
   - Upgrade plan
   - Cancel subscription
   - Access control by plan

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
- [`AI_NOTES/LEARNINGS.md`](../AI_NOTES/LEARNINGS.md) - Testing learnings
- [`AI_NOTES/DECISIONS_LOG.md`](../AI_NOTES/DECISIONS_LOG.md) - Why we chose this approach

---

## Summary

**Our testing philosophy:**

1. ✅ **E2E tests provide the most value** - They test real user workflows
2. ✅ **Testcontainers eliminates setup friction** - Just run `pnpm test:e2e`
3. ✅ **True isolation prevents flaky tests** - Fresh database every run
4. ✅ **CI integration catches issues early** - Automated testing on every push

**Result:** Confidence in deployment without manual testing overhead.
