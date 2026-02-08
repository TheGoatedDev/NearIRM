# Phase 20: External Service Mocking - Research

**Researched:** 2026-02-08
**Domain:** E2E test mocking, HTTP mock servers, async job testing
**Confidence:** HIGH

## Summary

Phase 20 adds mock HTTP servers for external APIs (Polar, WAHA) and utilities for testing async BullMQ jobs. The approach uses dedicated HTTP mock servers on localhost ports (not MSW), Playwright's native `page.route()` for browser-side interception, and database polling patterns for verifying BullMQ job completion.

The research confirms the prior decisions (v1.3) were sound: Playwright's `page.route()` is simpler and more reliable for E2E than MSW, and HTTP mock servers provide complete control over external API responses without network dependencies. BullMQ job testing requires database polling since the jobs run in a separate worker process.

**Primary recommendation:** Use Node.js http/express for mock servers, Playwright `page.route()` for browser mocking, and database polling utilities with timeouts for async job verification. All mock infrastructure should be lifecycle-managed (start before tests, cleanup after).

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Node.js http/express | Built-in / ^4.19.x | HTTP mock servers for external APIs | Native Node.js http module or minimal Express server provides full control, no dependencies, easy to spin up/down |
| @playwright/test | ^1.58.2 (installed) | Browser-side API interception via page.route() | Native Playwright API, no extra deps, works with production builds |
| bullmq | ^5.67.0 (installed) | Queue system being tested | Already in project, provides QueueEvents for listening to job lifecycle |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @polar-sh/sdk | ^0.42.5 (installed) | Polar webhook types and payloads | Reference for mocking Polar API responses and webhook event structures |
| node-fetch / undici | Built-in (Node 18+) | Making HTTP requests to mock servers | Server-side tests that need to hit mock APIs |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| HTTP mock servers | MSW (Mock Service Worker) | MSW is excellent for unit/integration tests but adds complexity for E2E (intercepts at fetch/http level). Phase 20 needs actual HTTP servers for server-side external API calls (not just browser). Decision: Use HTTP servers as originally planned. |
| Database polling | BullMQ waitUntilFinished() | waitUntilFinished() requires holding the job reference and doesn't scale. Database polling is more realistic (tests verify state changes that users/UI would see). |
| JSON fixtures | Dynamic mock responses | Dynamic responses (functions) allow parameterized tests and edge cases. Use JSON fixtures only for stable, repeated scenarios. |

**Installation:**
No new packages needed. All dependencies already installed.

## Architecture Patterns

### Recommended Project Structure
```
e2e/
├── mocks/
│   ├── polar-server.ts        # Polar API mock (localhost:3001)
│   ├── waha-server.ts          # WAHA API mock (localhost:3002)
│   ├── fixtures/
│   │   ├── polar-checkout.json
│   │   ├── polar-webhooks.json
│   │   └── waha-responses.json
│   └── utils/
│       └── server-lifecycle.ts # Start/stop mock servers
├── utils/
│   ├── job-helpers.ts          # waitForJobCompletion, pollDatabase
│   └── webhook-replay.ts       # Replay Polar webhook events
└── tests/
    ├── billing/
    │   └── checkout.spec.ts    # Uses Polar mock + waitForJobCompletion
    └── notifications/
        └── whatsapp.spec.ts    # Uses WAHA mock
```

### Pattern 1: HTTP Mock Server (Server-Side API Mocking)

**What:** Dedicated Node.js HTTP server running on localhost that mocks external API responses

**When to use:** When your application server makes HTTP calls to external APIs (Polar, WAHA). Browser-side `page.route()` cannot intercept these server-to-server calls.

**Example:**
```typescript
// e2e/mocks/polar-server.ts
import { createServer, Server } from 'http';

export interface PolarMockServer {
  server: Server;
  port: number;
  url: string;
}

export function createPolarMockServer(port = 3001): PolarMockServer {
  const server = createServer((req, res) => {
    // Mock checkout API
    if (req.url?.startsWith('/api/v1/checkout/')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        id: 'checkout_test_123',
        status: 'open',
        customer_email: 'test@e2e-test.local',
        product_id: 'prod_test_monthly',
        // ... mock checkout response
      }));
      return;
    }

    // Mock portal API
    if (req.url === '/api/v1/customers/portal') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        url: 'http://localhost:3001/portal/mock-session'
      }));
      return;
    }

    // Default 404
    res.writeHead(404);
    res.end();
  });

  return {
    server,
    port,
    url: `http://localhost:${port}`
  };
}

export function startPolarMock(mock: PolarMockServer): Promise<void> {
  return new Promise((resolve) => {
    mock.server.listen(mock.port, () => {
      console.log(`Polar mock server listening on port ${mock.port}`);
      resolve();
    });
  });
}

export function stopPolarMock(mock: PolarMockServer): Promise<void> {
  return new Promise((resolve) => {
    mock.server.close(() => {
      console.log('Polar mock server stopped');
      resolve();
    });
  });
}
```

**Key considerations:**
- Mock servers should start BEFORE tests and stop AFTER all tests complete
- Use dedicated ports (3001 for Polar, 3002 for WAHA) to avoid conflicts
- Set `POLAR_API_URL=http://localhost:3001` and `WAHA_API_URL=http://localhost:3002` in test env
- Return realistic response structures (reference @polar-sh/sdk types)

### Pattern 2: Playwright page.route() (Browser-Side API Mocking)

**What:** Intercept and mock HTTP requests made by the browser using Playwright's native API

**When to use:** When the browser makes API calls (e.g., tRPC queries, client-side fetches). Perfect for mocking application's own API responses.

**Example:**
```typescript
// Source: Context7 /microsoft/playwright.dev
test('mocks tRPC query for subscription status', async ({ page }) => {
  // Mock the tRPC subscription query BEFORE navigation
  await page.route('**/api/trpc/billing.getSubscription*', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        result: {
          data: {
            status: 'active',
            plan: 'pro',
            currentPeriodEnd: '2026-12-31'
          }
        }
      })
    });
  });

  // Navigate to the page
  await page.goto('/dashboard/billing');

  // Assert the mocked subscription is shown
  await expect(page.getByText('Pro Plan')).toBeVisible();
  await expect(page.getByText('Active')).toBeVisible();
});
```

**Key considerations:**
- Call `page.route()` BEFORE navigating to the page
- Use glob patterns for flexible matching: `**/api/trpc/**` matches any tRPC call
- Fulfill with realistic response structure (match your tRPC/API schema)
- Can also use `route.continue()` to pass through, or `route.abort()` to simulate failures

### Pattern 3: BullMQ Job Completion Polling

**What:** Poll the database for expected state changes after triggering an async job

**When to use:** When testing workflows that use BullMQ workers (notifications, escalations, alerts)

**Example:**
```typescript
// e2e/utils/job-helpers.ts
import { getTestDb } from './db-helpers';

export interface PollOptions {
  timeout?: number;      // Max wait time (default: 10000ms)
  interval?: number;     // Poll interval (default: 200ms)
}

/**
 * Poll database until condition is met or timeout expires.
 * Returns the result when condition passes, or throws on timeout.
 */
export async function pollDatabase<T>(
  checkFn: () => Promise<T | null>,
  options: PollOptions = {}
): Promise<T> {
  const { timeout = 10000, interval = 200 } = options;
  const startTime = Date.now();

  while (Date.now() - startTime < timeout) {
    const result = await checkFn();
    if (result !== null) {
      return result;
    }
    await new Promise(resolve => setTimeout(resolve, interval));
  }

  throw new Error(`pollDatabase timed out after ${timeout}ms`);
}

/**
 * Wait for a notification to be delivered by checking database.
 * Use this after triggering an alert that should send notifications.
 */
export async function waitForNotificationDelivery(
  alertId: string,
  options?: PollOptions
): Promise<{ id: string; status: string; sentAt: Date | null }> {
  const db = await getTestDb();

  return pollDatabase(async () => {
    const delivery = await db.query.notificationDeliveries.findFirst({
      where: (d, { eq }) => eq(d.alertId, alertId)
    });

    // Wait until notification is sent (not just created)
    if (delivery && delivery.status === 'sent') {
      return delivery;
    }

    return null;
  }, options);
}

/**
 * Wait for alert escalation by checking database.
 * Use this after triggering an alert with escalation policy.
 */
export async function waitForAlertEscalation(
  alertId: string,
  options?: PollOptions
): Promise<{ id: string; escalatedAt: Date }> {
  const db = await getTestDb();

  return pollDatabase(async () => {
    const escalation = await db.query.alertEscalations.findFirst({
      where: (e, { eq }) => eq(e.alertId, alertId)
    });

    if (escalation && escalation.escalatedAt) {
      return escalation;
    }

    return null;
  }, options);
}
```

**Usage in tests:**
```typescript
test('sends notification after alert ingestion', async ({ page }) => {
  // Trigger webhook that creates alert + queues notification job
  const response = await fetch(`http://localhost:3000/api/webhooks/grafana/${integrationId}`, {
    method: 'POST',
    headers: { 'x-api-key': apiKey },
    body: JSON.stringify(grafanaAlertPayload)
  });

  const { alertId } = await response.json();

  // Wait for BullMQ worker to process notification job (polls DB for delivery)
  const delivery = await waitForNotificationDelivery(alertId, { timeout: 5000 });

  expect(delivery.status).toBe('sent');
  expect(delivery.sentAt).toBeTruthy();
});
```

**Why polling instead of BullMQ events:**
- BullMQ workers run in a SEPARATE process (not accessible from test process)
- `waitUntilFinished()` requires holding job reference and doesn't scale
- Database polling tests the observable outcome (what the UI/users see)
- More realistic: verifies the full pipeline (queue → worker → database update)

### Pattern 4: Webhook Replay Utilities

**What:** Helper functions to simulate incoming webhook events from external services

**When to use:** Testing webhook handlers (Polar subscription events, payment confirmations)

**Example:**
```typescript
// e2e/utils/webhook-replay.ts
import { createHmac } from 'crypto';

export interface PolarWebhookEvent {
  type: 'subscription.created' | 'subscription.cancelled' | 'subscription.updated';
  data: {
    id: string;
    customer_id: string;
    product_id: string;
    status: string;
    current_period_end?: string;
    cancelled_at?: string;
  };
}

/**
 * Generate Polar webhook signature for verification.
 * Matches the signature verification in your webhook handler.
 */
function generatePolarSignature(payload: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(payload)
    .digest('hex');
}

/**
 * Replay a Polar webhook event to your application.
 * Automatically generates correct signature for verification.
 */
export async function replayPolarWebhook(
  event: PolarWebhookEvent,
  webhookSecret: string
): Promise<Response> {
  const payload = JSON.stringify(event);
  const signature = generatePolarSignature(payload, webhookSecret);

  return fetch('http://localhost:3000/api/auth/polar/webhooks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Polar-Signature': signature
    },
    body: payload
  });
}

/**
 * Create a realistic Polar subscription created event.
 */
export function createSubscriptionCreatedEvent(
  customerId: string,
  productId: string
): PolarWebhookEvent {
  return {
    type: 'subscription.created',
    data: {
      id: `sub_${Date.now()}`,
      customer_id: customerId,
      product_id: productId,
      status: 'active',
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    }
  };
}

/**
 * Create a realistic Polar subscription cancelled event.
 */
export function createSubscriptionCancelledEvent(
  subscriptionId: string,
  customerId: string
): PolarWebhookEvent {
  return {
    type: 'subscription.cancelled',
    data: {
      id: subscriptionId,
      customer_id: customerId,
      product_id: 'prod_test_monthly',
      status: 'cancelled',
      cancelled_at: new Date().toISOString()
    }
  };
}
```

**Usage in tests:**
```typescript
test('processes subscription cancellation webhook', async ({ page, testId }) => {
  const customerId = `cus_${testId}`;
  const subscriptionId = `sub_${testId}`;

  // Replay webhook event
  const event = createSubscriptionCancelledEvent(subscriptionId, customerId);
  const response = await replayPolarWebhook(event, process.env.POLAR_WEBHOOK_SECRET!);

  expect(response.ok).toBe(true);

  // Verify subscription status updated in database
  const db = await getTestDb();
  const subscription = await db.query.subscription.findFirst({
    where: (s, { eq }) => eq(s.referenceId, customerId)
  });

  expect(subscription?.status).toBe('cancelled');
  expect(subscription?.cancelledAt).toBeTruthy();
});
```

### Anti-Patterns to Avoid

- **Using MSW for E2E tests:** MSW is great for unit tests but adds complexity for E2E. Playwright's `page.route()` is simpler and more aligned with E2E testing philosophy (test what users experience).
- **Mocking at the wrong layer:** Use `page.route()` for browser requests, HTTP mock servers for server-side external APIs. Don't try to use `page.route()` for server-to-server calls.
- **Holding job references:** Don't use `job.waitUntilFinished()` in E2E tests. Workers run in separate processes. Poll the database for observable state changes instead.
- **Shared mock state across tests:** Each test should set up its own mocks. Don't rely on global mock state that persists between tests.
- **Not waiting for hydration after page.route():** After mocking with `page.route()`, ensure the page has hydrated before making assertions. Use existing `waitForHydration()` helper.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Mock server lifecycle | Custom spawn/kill scripts with process management | Playwright globalSetup/globalTeardown with simple start/stop functions | Playwright already manages test lifecycle. Use its hooks. Clean shutdown on SIGTERM. |
| Webhook signature verification | Custom crypto implementations | Node.js crypto.createHmac() with hex digest | Built-in, battle-tested, matches production code. |
| Database polling | Custom setTimeout loops with try/catch | Reusable `pollDatabase()` utility with timeout/interval options | Centralized logic, consistent error messages, configurable timing. |
| Request matching in mock servers | Complex regex URL parsing | Simple string.startsWith() or url.pathname matching | E2E mocks don't need production-grade routing. Keep it simple. |

**Key insight:** Mock infrastructure should be SIMPLE and OBVIOUS. These are test utilities, not production services. Favor clarity over cleverness. A 50-line HTTP server with if/else statements is better than a "sophisticated" routing framework for tests.

## Common Pitfalls

### Pitfall 1: Mock Servers Not Running When Tests Start

**What goes wrong:** Tests make requests to `localhost:3001` but the mock server hasn't started yet, causing connection refused errors.

**Why it happens:** Mock servers are started asynchronously in globalSetup without proper `await`, or tests start before the server is listening.

**How to avoid:**
- Start mock servers in `globalSetup` with `await startMockServer()`
- Return Promises from start functions that resolve when `server.listen()` callback fires
- Log server URLs when they start: `console.log('Polar mock listening on http://localhost:3001')`
- In CI, add a health check: poll `http://localhost:3001/health` until 200 OK before tests run

**Warning signs:**
- Flaky tests that pass locally but fail in CI
- "ECONNREFUSED" or "fetch failed" errors in test output
- Tests pass when run individually but fail when run in suite

### Pitfall 2: Environment Variables Not Set for Mock URLs

**What goes wrong:** Application server tries to hit real Polar/WAHA APIs instead of mocks because env vars point to production URLs.

**Why it happens:** Test environment doesn't override `POLAR_API_URL` and `WAHA_API_URL` to point to localhost.

**How to avoid:**
- In `e2e/setup/global-setup.ts`, set test env vars:
  ```typescript
  process.env.POLAR_API_URL = 'http://localhost:3001';
  process.env.WAHA_API_URL = 'http://localhost:3002';
  ```
- Verify with a console.log in your API client: `console.log('Polar URL:', env.POLAR_API_URL)`
- Add assertions in tests: `expect(process.env.POLAR_API_URL).toContain('localhost')`

**Warning signs:**
- Tests make real network requests (check Network tab or CI logs)
- Slow tests (real API calls take longer than mocks)
- Tests fail when internet is disconnected

### Pitfall 3: Race Conditions in Job Completion Polling

**What goes wrong:** Test checks database before BullMQ worker has processed the job, gets `null`, and fails.

**Why it happens:** Job processing is async. Without polling, the test runs faster than the worker.

**How to avoid:**
- ALWAYS use `pollDatabase()` or `waitForJobCompletion()` helpers with timeouts
- Set reasonable timeouts: 5-10 seconds is enough for local tests
- Poll frequently: 100-200ms intervals catch completion quickly
- Log polling attempts: `console.log('Polling attempt', attempt, 'of', maxAttempts)`

**Warning signs:**
- Tests fail intermittently with "expected X but got null"
- Tests pass when you add a `page.waitForTimeout(1000)` hack
- Tests fail more often in CI (slower) than locally (faster)

### Pitfall 4: page.route() Called After Navigation

**What goes wrong:** Mock is set up but the request already happened, so the page shows real data or errors.

**Why it happens:** Playwright routes are registered too late -- AFTER the page has loaded and made its API calls.

**How to avoid:**
- ALWAYS call `page.route()` BEFORE `page.goto()`:
  ```typescript
  // ✅ CORRECT: Mock before navigation
  await page.route('**/api/trpc/billing**', route => route.fulfill({ ... }));
  await page.goto('/dashboard/billing');

  // ❌ WRONG: Mock after navigation (too late!)
  await page.goto('/dashboard/billing');
  await page.route('**/api/trpc/billing**', route => route.fulfill({ ... }));
  ```
- For single-page navigation (React Router, Next.js client-side), set up routes at the start of the test

**Warning signs:**
- Mocks work in some tests but not others
- Page shows loading spinners indefinitely
- Network tab shows real API calls despite `page.route()` being called

### Pitfall 5: Webhook Signature Mismatch

**What goes wrong:** Replayed webhook is rejected with "invalid signature" error.

**Why it happens:** Signature generation in test doesn't match the verification algorithm in the webhook handler.

**How to avoid:**
- Copy the exact signing logic from your webhook handler
- Use the SAME secret: `process.env.POLAR_WEBHOOK_SECRET` in both test and handler
- Sign the EXACT payload string (no extra whitespace or formatting):
  ```typescript
  const payload = JSON.stringify(event); // No pretty-printing!
  const signature = createHmac('sha256', secret).update(payload).digest('hex');
  ```
- Test signature generation with a known payload/secret/signature tuple first

**Warning signs:**
- Webhook handler returns 401 or 403
- Logs show "signature verification failed"
- Tests pass when you temporarily disable signature verification (don't do this!)

## Code Examples

Verified patterns from official sources and project conventions:

### Mock HTTP Server with Request Logging

```typescript
// e2e/mocks/waha-server.ts
import { createServer, Server, IncomingMessage, ServerResponse } from 'http';

export interface WahaMockServer {
  server: Server;
  port: number;
  url: string;
  requests: Array<{ url: string; method: string; body: any }>;
}

export function createWahaMockServer(port = 3002): WahaMockServer {
  const requests: Array<{ url: string; method: string; body: any }> = [];

  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    let body = '';

    req.on('data', chunk => {
      body += chunk.toString();
    });

    req.on('end', () => {
      // Log request for debugging
      const parsedBody = body ? JSON.parse(body) : null;
      requests.push({
        url: req.url || '',
        method: req.method || '',
        body: parsedBody
      });

      // Mock sendText endpoint
      if (req.url === '/api/sendText' && req.method === 'POST') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          id: `msg_${Date.now()}`,
          timestamp: Date.now(),
          body: parsedBody?.text
        }));
        return;
      }

      // Mock session status endpoint
      if (req.url === '/api/sessions/default' && req.method === 'GET') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          name: 'default',
          status: 'WORKING'
        }));
        return;
      }

      // Default 404
      res.writeHead(404);
      res.end(JSON.stringify({ error: 'Not found' }));
    });
  });

  return {
    server,
    port,
    url: `http://localhost:${port}`,
    requests
  };
}

export async function startWahaMock(mock: WahaMockServer): Promise<void> {
  return new Promise((resolve) => {
    mock.server.listen(mock.port, () => {
      console.log(`WAHA mock server listening on ${mock.url}`);
      resolve();
    });
  });
}

export async function stopWahaMock(mock: WahaMockServer): Promise<void> {
  return new Promise((resolve) => {
    mock.server.close(() => {
      console.log('WAHA mock server stopped');
      resolve();
    });
  });
}

// Clear request history (call between tests if needed)
export function clearWahaRequests(mock: WahaMockServer): void {
  mock.requests.length = 0;
}
```

### Global Setup with Mock Server Lifecycle

```typescript
// e2e/setup/global-setup.ts (additions)
import { createPolarMockServer, startPolarMock } from '../mocks/polar-server';
import { createWahaMockServer, startWahaMock } from '../mocks/waha-server';

export default async function globalSetup() {
  console.log('\n🚀 Starting E2E test environment...\n');

  // ... existing database setup ...

  // Start mock servers
  const polarMock = createPolarMockServer(3001);
  const wahaMock = createWahaMockServer(3002);

  await Promise.all([
    startPolarMock(polarMock),
    startWahaMock(wahaMock)
  ]);

  // Set env vars to point to mock servers
  process.env.POLAR_API_URL = polarMock.url;
  process.env.WAHA_API_URL = wahaMock.url;

  // Store mock instances for teardown
  (global as any).__POLAR_MOCK__ = polarMock;
  (global as any).__WAHA_MOCK__ = wahaMock;

  console.log('✅ Mock servers started');
  console.log(`   Polar: ${polarMock.url}`);
  console.log(`   WAHA: ${wahaMock.url}\n`);
}
```

### Global Teardown with Mock Server Cleanup

```typescript
// e2e/setup/global-teardown.ts (additions)
import { stopPolarMock } from '../mocks/polar-server';
import { stopWahaMock } from '../mocks/waha-server';

export default async function globalTeardown() {
  console.log('\n🧹 Cleaning up E2E test environment...\n');

  // Stop mock servers
  const polarMock = (global as any).__POLAR_MOCK__;
  const wahaMock = (global as any).__WAHA_MOCK__;

  if (polarMock) {
    await stopPolarMock(polarMock);
  }
  if (wahaMock) {
    await stopWahaMock(wahaMock);
  }

  // ... existing database cleanup ...

  console.log('✅ Cleanup complete!\n');
}
```

### Complete Test Example: Notification with BullMQ Job Verification

```typescript
// e2e/tests/notifications/whatsapp-alert.spec.ts
import { test, expect } from '../../fixtures/org-context';
import { waitForNotificationDelivery } from '../../utils/job-helpers';
import { createTestIntegration } from '../../utils/integration-helpers';

test.describe('WhatsApp Alert Notifications', () => {
  test('sends WhatsApp notification when alert is triggered', async ({ page, orgContext }) => {
    // Create integration with API key
    const integration = await createTestIntegration(orgContext.org.id, 'grafana');

    // Set up WhatsApp contact for user
    await page.goto('/dashboard/settings/notifications');
    await page.fill('[data-testid="whatsapp-phone"]', '+1234567890');
    await page.click('[data-testid="save-preferences"]');

    // Trigger webhook that creates alert + queues notification
    const response = await fetch(
      `http://localhost:3000/api/webhooks/grafana/${integration.id}`,
      {
        method: 'POST',
        headers: {
          'x-api-key': integration.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: 'firing',
          alerts: [{
            labels: { alertname: 'HighCPU', severity: 'critical' },
            annotations: { summary: 'CPU usage above 90%' }
          }]
        })
      }
    );

    expect(response.ok).toBe(true);
    const { alertId } = await response.json();

    // Wait for BullMQ worker to process notification job (polls DB)
    const delivery = await waitForNotificationDelivery(alertId, {
      timeout: 10000
    });

    // Verify notification was sent
    expect(delivery.status).toBe('sent');
    expect(delivery.channel).toBe('whatsapp');
    expect(delivery.sentAt).toBeTruthy();

    // Verify mock WAHA server received the request
    const wahaMock = (global as any).__WAHA_MOCK__;
    const wahaRequests = wahaMock.requests.filter(
      (r: any) => r.url === '/api/sendText'
    );

    expect(wahaRequests.length).toBeGreaterThan(0);
    expect(wahaRequests[0].body.text).toContain('HighCPU');
    expect(wahaRequests[0].body.text).toContain('CPU usage above 90%');
  });
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| MSW for all mocking | MSW for unit tests, page.route() for E2E | MSW 2.0 (2023) | Simpler E2E setup, no service worker overhead, native Playwright API |
| Stubbing fetch/axios directly | Intercepting at network layer | Playwright 1.13+ (2021) | More realistic tests, catches network-level issues, works with any HTTP client |
| Waiting with arbitrary timeouts | Database polling with structured helpers | Modern async patterns | Reliable tests, clear intent, better error messages |
| JSON Server / Prism mock servers | Lightweight Node.js http servers | 2024-2025 | Faster startup, no external deps, easier to customize |

**Deprecated/outdated:**
- **Nock:** Still works but has moved to Interceptors (same tech MSW uses). For E2E, direct HTTP servers are simpler than Nock's request mocking approach.
- **json-server:** Great for prototyping but overkill for test mocks. A 50-line http server is simpler and faster.
- **Puppeteer setRequestInterception:** Playwright's `page.route()` has better API and TypeScript support. Puppeteer is no longer recommended for new projects.

## Open Questions

1. **Should mock servers return HAR recordings or live mock responses?**
   - What we know: Playwright supports HAR file replay via `page.routeFromHAR()`. HAR files are static recordings of real API responses.
   - What's unclear: Whether to use HAR recordings for Polar/WAHA responses vs. dynamic mock functions. HAR is simpler but less flexible.
   - Recommendation: Start with dynamic mock functions (easy to parameterize). Use HAR only if you need to capture complex real API responses for regression testing.

2. **How to handle Polar webhook signature verification in tests?**
   - What we know: Polar webhooks include `X-Polar-Signature` header. Better Auth's Polar plugin handles verification.
   - What's unclear: Whether the plugin exposes the signing secret or verification logic for test use.
   - Recommendation: Read Better Auth Polar plugin source to extract signing logic, or temporarily disable verification in test env (NOT IDEAL). Prefer extracting the signing algorithm.

3. **Should BullMQ worker processes run during E2E tests?**
   - What we know: Worker processes must run for jobs to complete. Current project has `scripts/start-worker.ts`.
   - What's unclear: Whether Playwright's webServer can run BOTH Next.js server AND worker process.
   - Recommendation: Start worker in globalSetup alongside mock servers. Use simple `spawn('tsx', ['scripts/start-worker.ts'])` and store PID for cleanup. Alternatively, add a `pnpm test:e2e:with-worker` script that starts both.

## Sources

### Primary (HIGH confidence)
- Context7 /microsoft/playwright.dev - page.route() API mocking patterns
- Context7 /taskforcesh/bullmq - Job completion testing, QueueEvents
- [Playwright Network Mocking](https://playwright.dev/docs/network) - Official network interception docs
- [Playwright Mock APIs](https://playwright.dev/docs/mock) - Official API mocking guide
- Project files: `/Users/thomasburridge/Projects/Personal/near-irm/e2e/fixtures/*.ts` - Existing test infrastructure
- Project files: `/Users/thomasburridge/Projects/Personal/near-irm/src/server/queue/queues.ts` - BullMQ queue definitions

### Secondary (MEDIUM confidence)
- [How to Mock APIs with Playwright: A Complete Guide [2026]](https://www.browserstack.com/guide/how-to-mock-api-with-playwright) - Best practices overview
- [How to Integration Test BullMQ Queues and Workers](https://oneuptime.com/blog/post/2026-01-21-bullmq-integration-testing/view) - Recent 2026 BullMQ testing patterns
- [Comparison - Mock Service Worker](https://mswjs.io/docs/comparison/) - Why MSW vs alternatives
- [How to Mock External APIs in Node.js Tests Without Flaky Network Calls](https://oneuptime.com/blog/post/2026-01-06-nodejs-mock-external-apis-tests/view) - Mock server approaches
- [Testing Webhooks and Events Using Mock APIs](https://zuplo.com/learning-center/testing-webhooks-and-events-using-mock-apis) - Webhook testing strategies

### Tertiary (LOW confidence)
- [BullMQ Discussion #784: Best way to wait for a job](https://github.com/taskforcesh/bullmq/discussions/784) - Community patterns (needs verification with docs)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All dependencies already installed, Playwright and BullMQ patterns verified with official docs
- Architecture: HIGH - Patterns verified with Context7 and official Playwright docs, confirmed by web search best practices
- Pitfalls: MEDIUM-HIGH - Based on common E2E testing issues and Playwright network interception gotchas, cross-verified with multiple sources

**Research date:** 2026-02-08
**Valid until:** 2026-04-08 (60 days - Playwright and BullMQ are stable, patterns unlikely to change rapidly)
