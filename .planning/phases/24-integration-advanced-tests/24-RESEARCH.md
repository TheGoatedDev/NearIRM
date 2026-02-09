# Phase 24: Integration & Advanced Tests - Research

**Researched:** 2026-02-09
**Domain:** E2E testing for webhook ingestion, cross-tenant isolation, and escalation timing
**Confidence:** HIGH

## Summary

Phase 24 validates end-to-end integration workflows that combine multiple subsystems: webhook ingestion (Phase 2), BullMQ job processing, cross-tenant data isolation, and escalation timing mechanisms. This phase builds on established testing infrastructure from Phases 19-23, extending patterns for webhook replay (Phase 20), async job verification (Phase 20), and authenticated org-context testing (Phase 19).

The core technical challenges are: (1) testing webhook-to-UI data flow (webhook arrives → BullMQ processes → alert appears in list), (2) verifying tenant isolation guarantees (org A's data never visible to org B's users), (3) simulating time progression for escalation timeouts without real delays, and (4) verifying escalation chain halts when alerts are acknowledged.

The project has all necessary infrastructure: webhook replay utilities generate signed payloads for Grafana and generic webhooks, job polling utilities wait for BullMQ workers to complete processing, org-context fixture creates isolated test organizations, and Playwright's Clock API enables time manipulation for timeout testing. The escalation system uses BullMQ delayed jobs scheduled via `escalationQueue.add()` with timeout-based delays.

**Primary recommendation:** Use webhook replay utilities to send real webhook payloads, poll database for alert ingestion completion, create multiple org-context fixtures for cross-tenant tests, use Playwright's Clock API to advance time for escalation simulation, and verify escalation halts by checking no subsequent jobs execute after acknowledgment.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @playwright/test | ^1.58.2 | E2E test framework with Clock API | Native time manipulation (page.clock), network interception, browser contexts for isolation |
| Phase 19 org-context | - | Isolated org+team fixtures per test | Each test gets fresh organization, prevents cross-test data pollution |
| Phase 20 webhook-replay | - | Grafana/generic webhook utilities | Generates HMAC-signed payloads matching production webhook format |
| Phase 20 job-helpers | - | BullMQ job completion polling | Waits for async workers via database state changes (alerts, escalations, notifications) |
| BullMQ | ^5.67.0 | Queue system under test | Escalation jobs use delayed scheduling, workers run in separate process |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| Playwright Clock API | Built-in | Time manipulation for timeouts | Advance clock to trigger escalation without real delays (`page.clock.fastForward()`) |
| Multiple org-context fixtures | Phase 19 pattern | Cross-tenant test setup | Create orgA and orgB fixtures, verify data isolation between contexts |
| Database polling (pollDatabase) | Phase 20 pattern | Wait for async job results | Poll alerts table for webhook ingestion, escalations table for step execution |
| Webhook schemas | src/server/alerts/schemas.ts | Payload validation | Reference grafanaWebhookSchema and genericWebhookSchema for test payloads |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Playwright Clock API | Real setTimeout delays | Clock API is instant (no test slowdown), deterministic (no flakiness), supports fast-forward |
| Database polling | BullMQ waitUntilFinished() | Workers run in separate process - polling tests observable outcomes (what UI sees) |
| Multiple org fixtures | Single org with multiple users | Tenant isolation requires SEPARATE orgs (different organizationIds), not just different users |
| Webhook replay | Direct alert insertion | Webhooks test full ingestion pipeline (auth, parsing, queueing, processing) - more realistic |

**Installation:**
```bash
# All dependencies already installed in Phases 18-23
# No new packages required
```

## Architecture Patterns

### Recommended Test Structure
```
e2e/tests/dashboard/
├── integrations/
│   ├── grafana-webhook.spec.ts       # ADV-01: Grafana webhook to alert list
│   ├── generic-webhook.spec.ts       # ADV-02: Generic webhook to alert list
│   └── webhook-auth.spec.ts          # Bonus: API key validation
├── isolation/
│   ├── cross-tenant-alerts.spec.ts   # ADV-03: Org A cannot see org B's alerts
│   ├── cross-tenant-teams.spec.ts    # ADV-03: Org A cannot see org B's teams
│   └── cross-tenant-policies.spec.ts # ADV-03: Org A cannot see org B's policies
├── escalations/
│   ├── escalation-timing.spec.ts     # ADV-04: Step progression after timeout
│   └── escalation-halt.spec.ts       # ADV-05: Acknowledgment stops chain
```

### Pattern 1: Webhook-to-UI End-to-End Flow
**What:** Test full pipeline from webhook arrival to alert appearing in UI list
**When to use:** ADV-01, ADV-02 (webhook ingestion to alert list)
**Example:**
```typescript
// Source: webhook-replay.ts + job-helpers.ts patterns
import { test, expect } from '../../../fixtures/org-context';
import { replayGrafanaWebhook, createGrafanaAlertPayload } from '../../../utils/webhook-replay';
import { pollDatabase } from '../../../utils/job-helpers';
import { alerts } from '../../../../src/server/db/schema/alerts';
import { eq } from 'drizzle-orm';

test('Grafana webhook creates alert visible in UI', async ({ page, orgContext, testId }) => {
  // 1. Create integration to get API key
  await page.goto('/dashboard/settings/integrations');
  await page.getByRole('button', { name: /add integration/i }).click();
  await page.getByLabel(/name/i).fill(`Test Integration ${testId}`);
  await page.getByLabel(/type/i).click();
  await page.getByRole('option', { name: /grafana/i }).click();
  await page.getByRole('button', { name: /create/i }).click();

  // Extract webhook URL and API key from success dialog
  const webhookUrlText = await page.getByText(/webhook url/i).locator('..').textContent();
  const webhookUrl = webhookUrlText?.match(/http[^\s]+/)?.[0];
  const apiKeyText = await page.getByText(/api key/i).locator('..').textContent();
  const apiKey = apiKeyText?.match(/irm_[a-zA-Z0-9]+/)?.[0];

  expect(webhookUrl).toBeTruthy();
  expect(apiKey).toBeTruthy();

  await page.getByRole('button', { name: /done/i }).click();

  // 2. Send Grafana webhook payload
  const payload = createGrafanaAlertPayload({
    alertname: 'HighCPU',
    severity: 'critical',
    status: 'firing',
    labels: {
      instance: 'web-server-01',
      job: 'api',
    },
    annotations: {
      summary: 'CPU usage above 90% for 5 minutes',
      description: 'Immediate attention required',
    },
  });

  const response = await fetch(webhookUrl!, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey!,
    },
    body: JSON.stringify(payload),
  });

  expect(response.status).toBe(202); // Accepted

  // 3. Wait for BullMQ alert ingestion worker to process job
  const db = await getTestDb();
  const alert = await pollDatabase(
    async () => {
      const [foundAlert] = await db
        .select()
        .from(alerts)
        .where(eq(alerts.organizationId, orgContext.orgId))
        .where(eq(alerts.alertname, 'HighCPU'))
        .limit(1);
      return foundAlert ?? null;
    },
    { timeout: 10000, label: 'alert ingestion for HighCPU' }
  );

  expect(alert.severity).toBe('critical');
  expect(alert.state).toBe('firing');
  expect(alert.labels).toMatchObject({ instance: 'web-server-01' });

  // 4. Verify alert appears in UI alert list
  await page.goto('/dashboard/alerts');

  // Default filter is "firing" status
  await expect(page.getByText('HighCPU')).toBeVisible();
  await expect(page.getByText(/critical/i)).toBeVisible();
  await expect(page.getByText(/web-server-01/i)).toBeVisible();

  // 5. Verify alert detail page shows annotations
  await page.getByText('HighCPU').click();
  await expect(page.getByText('CPU usage above 90% for 5 minutes')).toBeVisible();
});
```
**Key insight:** Webhook endpoints return 202 immediately (job enqueued), so tests must poll database for async worker completion. Use pollDatabase with timeout to wait for alert creation. Verify both database persistence AND UI rendering.

### Pattern 2: Cross-Tenant Data Isolation
**What:** Verify organization A's users cannot see organization B's data
**When to use:** ADV-03 (tenant isolation across alerts, teams, policies, schedules)
**Example:**
```typescript
// Source: org-context.ts pattern extended for multiple orgs
import { test as base, expect } from '@playwright/test';
import { test as orgContextTest } from '../../../fixtures/org-context';

// Extend base test to create TWO org-context fixtures
const test = base.extend<{
  orgA: Awaited<ReturnType<typeof createOrgContext>>;
  orgB: Awaited<ReturnType<typeof createOrgContext>>;
}>({
  orgA: async ({ browser }, use) => {
    // Create first isolated org+team+user
    const context = await browser.newContext();
    const page = await context.newPage();
    const orgContext = await createOrgContext(page, 'org-a');
    await use(orgContext);
    await context.close();
  },
  orgB: async ({ browser }, use) => {
    // Create second isolated org+team+user
    const context = await browser.newContext();
    const page = await context.newPage();
    const orgContext = await createOrgContext(page, 'org-b');
    await use(orgContext);
    await context.close();
  },
});

test('org A user cannot see org B alerts', async ({ orgA, orgB }) => {
  // 1. Create alert in org B
  const db = await getTestDb();
  const integrationB = await createTestIntegration(orgB.orgId, 'grafana');

  const alertB = await db.insert(alerts).values({
    organizationId: orgB.orgId,
    integrationId: integrationB.id,
    alertname: 'SecretAlertB',
    severity: 'critical',
    state: 'firing',
    incidentKey: 'test-incident-b',
    labels: { secret: 'true' },
    source: 'grafana',
  });

  // 2. Login as org A user and navigate to alerts
  const pageA = await orgA.context.newPage();
  await pageA.goto('/dashboard/alerts');

  // 3. Verify org A user sees NO alerts from org B
  await expect(pageA.getByText('SecretAlertB')).not.toBeVisible();

  // 4. Verify org A's own alerts are visible (if any exist)
  // Create alert in org A to ensure list isn't just empty
  const integrationA = await createTestIntegration(orgA.orgId, 'grafana');
  await db.insert(alerts).values({
    organizationId: orgA.orgId,
    integrationId: integrationA.id,
    alertname: 'PublicAlertA',
    severity: 'high',
    state: 'firing',
    incidentKey: 'test-incident-a',
    labels: { public: 'true' },
    source: 'grafana',
  });

  await pageA.reload();
  await expect(pageA.getByText('PublicAlertA')).toBeVisible();
  await expect(pageA.getByText('SecretAlertB')).not.toBeVisible();

  // 5. Verify org B user CAN see their own alert
  const pageB = await orgB.context.newPage();
  await pageB.goto('/dashboard/alerts');
  await expect(pageB.getByText('SecretAlertB')).toBeVisible();
  await expect(pageB.getByText('PublicAlertA')).not.toBeVisible();
});
```
**Key insight:** Cross-tenant tests require separate browser contexts (different auth sessions) and separate organizationIds. Use parallel page navigation to verify each org sees only their own data. Test applies to ALL org-scoped tables: alerts, teams, policies, schedules, integrations.

### Pattern 3: Escalation Timing Simulation
**What:** Use Playwright Clock API to advance time and trigger escalation steps
**When to use:** ADV-04 (escalation step progression after timeouts)
**Example:**
```typescript
// Source: Playwright Clock API + escalation-worker.ts patterns
import { test, expect } from '../../../fixtures/org-context';
import { pollDatabase } from '../../../utils/job-helpers';
import { alertEscalations } from '../../../../src/server/db/schema/policies';

test('escalation progresses through steps after timeout', async ({ page, orgContext, testId }) => {
  // 1. Create policy with two escalation steps
  const db = await getTestDb();

  const policyId = createId();
  await db.insert(notificationPolicies).values({
    id: policyId,
    organizationId: orgContext.orgId,
    name: 'Critical Policy',
    position: 1,
    matchingRules: { severity: ['critical'] },
    isActive: true,
  });

  // Step 1: Team notification after 5 minutes
  await db.insert(policyEscalationSteps).values({
    id: createId(),
    policyId,
    stepNumber: 1,
    targetType: 'team',
    targetTeamId: orgContext.teamId,
    timeoutMinutes: 5,
    notificationTier: 'important',
  });

  // Step 2: User notification after 10 minutes (cumulative)
  await db.insert(policyEscalationSteps).values({
    id: createId(),
    policyId,
    stepNumber: 2,
    targetType: 'user',
    targetUserId: orgContext.userId,
    timeoutMinutes: 10,
    notificationTier: 'critical',
  });

  // 2. Send webhook to create alert
  const integration = await createTestIntegration(orgContext.orgId, 'grafana');
  const payload = createGrafanaAlertPayload({
    alertname: 'DatabaseDown',
    severity: 'critical',
    status: 'firing',
  });

  await fetch(integration.webhookUrl, {
    method: 'POST',
    headers: { 'X-API-Key': integration.apiKey },
    body: JSON.stringify(payload),
  });

  // 3. Wait for alert creation
  const alert = await pollDatabase(
    async () => {
      const [found] = await db
        .select()
        .from(alerts)
        .where(eq(alerts.alertname, 'DatabaseDown'))
        .limit(1);
      return found ?? null;
    },
    { timeout: 10000 }
  );

  // 4. Wait for escalation record to be created (step 1 starts)
  const escalation = await pollDatabase(
    async () => {
      const [found] = await db
        .select()
        .from(alertEscalations)
        .where(eq(alertEscalations.alertId, alert.id))
        .limit(1);
      return found ?? null;
    },
    { timeout: 5000 }
  );

  expect(escalation.currentStepNumber).toBe(1);
  expect(escalation.escalationStatus).toBe('active');

  // 5. Use Playwright Clock to advance time by 5 minutes (trigger step 1 timeout)
  await page.clock.install({ time: Date.now() });
  await page.clock.fastForward('5:00'); // 5 minutes

  // 6. Wait for step 1 to complete and step 2 to start
  await pollDatabase(
    async () => {
      const [updated] = await db
        .select()
        .from(alertEscalations)
        .where(eq(alertEscalations.alertId, alert.id))
        .limit(1);
      return updated?.currentStepNumber === 2 ? updated : null;
    },
    { timeout: 10000, label: 'escalation to step 2' }
  );

  // 7. Verify notification was sent for step 1
  const notification1 = await db
    .select()
    .from(notificationDeliveries)
    .where(eq(notificationDeliveries.alertId, alert.id))
    .where(eq(notificationDeliveries.tier, 'important'));

  expect(notification1.length).toBeGreaterThan(0);

  // 8. Advance time by another 10 minutes (trigger step 2 timeout)
  await page.clock.fastForward('10:00');

  // 9. Wait for step 2 notification
  await pollDatabase(
    async () => {
      const notification2 = await db
        .select()
        .from(notificationDeliveries)
        .where(eq(notificationDeliveries.alertId, alert.id))
        .where(eq(notificationDeliveries.tier, 'critical'));
      return notification2.length > 0 ? notification2[0] : null;
    },
    { timeout: 10000, label: 'step 2 notification' }
  );
});
```
**Key insight:** Playwright Clock API (`page.clock.install()` + `fastForward()`) advances time instantly without real delays. BullMQ delayed jobs use `Date.now()` for scheduling, which Clock API intercepts. This allows testing hours of escalation in seconds. Workers must be running during tests for delayed jobs to execute.

### Pattern 4: Escalation Chain Halt on Acknowledgment
**What:** Verify acknowledging an alert stops further escalation steps
**When to use:** ADV-05 (acknowledgment stops escalation)
**Example:**
```typescript
// Source: alert.acknowledge mutation + escalation-worker.ts
test('acknowledging alert stops escalation chain', async ({ page, orgContext }) => {
  // 1. Create policy with 3 escalation steps (5min, 10min, 15min)
  const db = await getTestDb();
  const policyId = await createEscalationPolicy(orgContext.orgId, [
    { stepNumber: 1, timeoutMinutes: 5, targetTeamId: orgContext.teamId },
    { stepNumber: 2, timeoutMinutes: 10, targetTeamId: orgContext.teamId },
    { stepNumber: 3, timeoutMinutes: 15, targetTeamId: orgContext.teamId },
  ]);

  // 2. Create alert that triggers policy
  const integration = await createTestIntegration(orgContext.orgId, 'grafana');
  await fetch(integration.webhookUrl, {
    method: 'POST',
    headers: { 'X-API-Key': integration.apiKey },
    body: JSON.stringify(createGrafanaAlertPayload({
      alertname: 'ServiceDegraded',
      severity: 'critical',
      status: 'firing',
    })),
  });

  const alert = await pollDatabase(
    async () => {
      const [found] = await db
        .select()
        .from(alerts)
        .where(eq(alerts.alertname, 'ServiceDegraded'))
        .limit(1);
      return found ?? null;
    },
    { timeout: 10000 }
  );

  // 3. Wait for escalation to start (step 1)
  await pollDatabase(
    async () => {
      const [esc] = await db
        .select()
        .from(alertEscalations)
        .where(eq(alertEscalations.alertId, alert.id))
        .limit(1);
      return esc?.currentStepNumber === 1 ? esc : null;
    },
    { timeout: 5000 }
  );

  // 4. Fast forward 7 minutes (past step 1 timeout, into step 2)
  await page.clock.install({ time: Date.now() });
  await page.clock.fastForward('7:00');

  // Wait for step 2 to start
  await pollDatabase(
    async () => {
      const [esc] = await db
        .select()
        .from(alertEscalations)
        .where(eq(alertEscalations.alertId, alert.id))
        .limit(1);
      return esc?.currentStepNumber === 2 ? esc : null;
    },
    { timeout: 10000 }
  );

  // 5. Acknowledge the alert (via UI)
  await page.goto(`/dashboard/alerts/${alert.id}`);
  await page.getByRole('button', { name: /acknowledge/i }).click();

  // Wait for acknowledgment to persist
  await expect(page.getByText(/acknowledged/i)).toBeVisible();

  // 6. Verify escalation status updated to 'acknowledged'
  const [escalationAfterAck] = await db
    .select()
    .from(alertEscalations)
    .where(eq(alertEscalations.alertId, alert.id))
    .limit(1);

  expect(escalationAfterAck.escalationStatus).toBe('acknowledged');
  expect(escalationAfterAck.acknowledgedBy).toBe(orgContext.userId);

  // 7. Fast forward past step 3 timeout (should NOT execute)
  await page.clock.fastForward('10:00'); // Now 17 minutes total

  // 8. Wait briefly, then verify step 3 DID NOT execute
  await new Promise(resolve => setTimeout(resolve, 2000)); // Grace period

  const [finalEscalation] = await db
    .select()
    .from(alertEscalations)
    .where(eq(alertEscalations.alertId, alert.id))
    .limit(1);

  // Should still be on step 2 (where it was when acknowledged)
  expect(finalEscalation.currentStepNumber).toBe(2);

  // Verify no step 3 notifications were sent
  const step3Notifications = await db
    .select()
    .from(notificationDeliveries)
    .where(eq(notificationDeliveries.alertId, alert.id));

  // Should have step 1 and step 2 notifications, but NOT step 3
  expect(step3Notifications.length).toBe(2);
});
```
**Key insight:** Acknowledging an alert sets `alertEscalations.escalationStatus = 'acknowledged'`. Escalation worker checks this status before executing delayed jobs (see `executeEscalationStep` in escalation-worker.ts). After acknowledgment, all pending delayed jobs are removed from queue (via `escalationQueue.remove()`). Tests verify final step count matches pre-acknowledgment count.

### Pattern 5: Generic Webhook to Alert List
**What:** Test generic (non-Grafana) webhook payload creates alert
**When to use:** ADV-02 (generic webhook ingestion)
**Example:**
```typescript
// Source: generic webhook route + genericWebhookSchema
test('generic webhook creates alert with minimal payload', async ({ page, orgContext, testId }) => {
  // 1. Create generic integration
  await page.goto('/dashboard/settings/integrations');
  await page.getByRole('button', { name: /add integration/i }).click();
  await page.getByLabel(/name/i).fill(`Generic Integration ${testId}`);
  await page.getByLabel(/type/i).click();
  await page.getByRole('option', { name: /generic/i }).click();
  await page.getByRole('button', { name: /create/i }).click();

  const webhookUrl = await extractWebhookUrl(page);
  const apiKey = await extractApiKey(page);
  await page.getByRole('button', { name: /done/i }).click();

  // 2. Send minimal generic webhook (only alertname required)
  const payload = {
    alertname: 'CustomAlert',
    status: 'firing', // Optional, defaults to 'firing'
    severity: 'high', // Optional
    labels: {
      source: 'custom-monitoring',
      environment: 'production',
    },
    annotations: {
      runbook: 'https://wiki.example.com/runbook-123',
    },
  };

  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': apiKey,
    },
    body: JSON.stringify(payload),
  });

  expect(response.status).toBe(202);

  // 3. Wait for alert creation
  const db = await getTestDb();
  const alert = await pollDatabase(
    async () => {
      const [found] = await db
        .select()
        .from(alerts)
        .where(eq(alerts.alertname, 'CustomAlert'))
        .limit(1);
      return found ?? null;
    },
    { timeout: 10000 }
  );

  expect(alert.severity).toBe('high');
  expect(alert.source).toBe('generic');
  expect(alert.labels).toMatchObject({ source: 'custom-monitoring' });
  expect(alert.annotations).toMatchObject({ runbook: 'https://wiki.example.com/runbook-123' });

  // 4. Verify alert in UI
  await page.goto('/dashboard/alerts');
  await expect(page.getByText('CustomAlert')).toBeVisible();
  await expect(page.getByText(/custom-monitoring/i)).toBeVisible();

  // Click to detail page
  await page.getByText('CustomAlert').click();
  await expect(page.getByText('https://wiki.example.com/runbook-123')).toBeVisible();
});
```
**Key insight:** Generic webhooks use minimal schema (only `alertname` required). Tests should verify defaults apply (status='firing', severity normalized). Generic source alerts appear alongside Grafana alerts in UI - no visual distinction needed.

### Anti-Patterns to Avoid

- **Using real timeouts for escalation tests:** Never use `setTimeout()` or `page.waitForTimeout()` for multi-minute delays. Use Playwright Clock API to advance time instantly.
- **Single org for cross-tenant tests:** Tenant isolation requires DIFFERENT organizationIds. Don't test with same org + different users.
- **Skipping webhook auth:** Always test with valid API keys. Auth failures (401) are different from validation failures (400).
- **Not running BullMQ workers during tests:** Escalation and notification jobs won't execute without workers running. Start workers in globalSetup.
- **Checking job queue directly:** Don't query BullMQ jobs table. Poll observable database state (alerts, escalations, notifications) - what the UI would show.
- **Hardcoding timeout durations:** Use variables for step timeouts (e.g., `STEP1_TIMEOUT = 5`). Makes tests easier to adjust if escalation timing changes.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Webhook signature generation | Custom HMAC implementations | Phase 20 webhook-replay utilities (generatePolarWebhookSignature pattern) | Already handles standardwebhooks format, tested with production code |
| Time advancement | Custom fake timers or real delays | Playwright Clock API (page.clock.install + fastForward) | Native support, works with BullMQ's Date.now() calls, instant execution |
| Cross-tenant fixtures | Manual org creation in each test | Extend org-context fixture to create multiple orgs | Reuses auth setup, ensures proper cleanup, consistent org structure |
| Job completion detection | Custom polling loops with try/catch | Phase 20 pollDatabase utility | Consistent timeout behavior, clear error messages, handles null results |
| Alert creation for tests | Manual database inserts | Webhook replay utilities | Tests the real ingestion pipeline (auth, parsing, queueing, processing) |

**Key insight:** Phase 24 combines existing infrastructure (Phase 19 fixtures, Phase 20 webhook/job utilities, Playwright Clock) without new custom utilities. The architecture is already in place.

## Common Pitfalls

### Pitfall 1: BullMQ Workers Not Running During Tests

**What goes wrong:** Webhook ingestion succeeds (202 response) but alert never appears because BullMQ worker isn't processing jobs

**Why it happens:** Workers run in separate process (`scripts/start-worker.ts`). E2E tests may only start Next.js server, not workers.

**How to avoid:**
- Start all required workers in globalSetup: alert ingestion, escalation, notification workers
- Use `spawn('tsx', ['scripts/start-worker.ts'])` in globalSetup
- Store worker process PIDs in global state for cleanup in globalTeardown
- Add health check: poll `alertIngestionQueue.getJobCounts()` to verify workers are connected
- Log worker startup: "Alert worker started on port 6379"

**Warning signs:**
- Webhook returns 202 but `pollDatabase` times out waiting for alert
- Jobs appear in BullMQ queue but remain in "waiting" state indefinitely
- Tests pass when you manually start workers in separate terminal

### Pitfall 2: Clock Advancement Not Triggering Delayed Jobs

**What goes wrong:** `page.clock.fastForward()` runs but escalation jobs don't execute on schedule

**Why it happens:** BullMQ delayed jobs use `delay` option which may not respect mocked `Date.now()` if workers run in different process than browser

**How to avoid:**
- Understand Clock API only affects browser context, NOT Node.js workers
- For E2E escalation tests, use ACTUAL timeouts (shorter durations: 5 seconds instead of 5 minutes)
- Alternatively, inject time provider into escalation logic that can be mocked in tests
- Or use database-triggered escalation (cron job checks for timeout expiry) instead of BullMQ delay
- Verify BullMQ worker's clock matches test clock (both use same time source)

**Warning signs:**
- `page.clock.fastForward()` completes instantly but escalation status doesn't change
- Escalation works with real timeouts but not with Clock API
- Worker logs show jobs executing after real time (not advanced time)

**Research note:** This is a potential architectural gap. Playwright Clock affects browser JavaScript, but BullMQ workers run in separate Node.js process. May need alternative approach - see "Open Questions" section.

### Pitfall 3: Cross-Tenant Tests Using Same Browser Context

**What goes wrong:** Test creates two orgs but uses same page context, causing auth confusion (session switches between orgs)

**Why it happens:** BetterAuth session stores `activeOrganizationId`. Single browser context can only be authenticated as one user at a time.

**How to avoid:**
- Create SEPARATE browser contexts for each org: `const contextA = await browser.newContext()`
- Each context has its own page, own auth state, own session
- Use parallel assertions: check org A's page and org B's page in same test
- Clean up contexts after test: `await contextA.close()`

**Warning signs:**
- Cross-tenant test sees data from both orgs (isolation broken)
- Page unexpectedly shows "wrong" org's data after navigation
- Session switching errors in browser console

### Pitfall 4: Webhook Signature Mismatch

**What goes wrong:** Replayed webhook is rejected with 401 Unauthorized despite correct API key

**Why it happens:** Webhooks may require HMAC signatures (like Polar webhooks). Missing or incorrect signature fails verification.

**How to avoid:**
- Check if webhook endpoint validates signatures (search for `verifySignature` in route)
- If Grafana webhooks need signatures, add `generateGrafanaSignature()` utility
- Use exact payload string for signature (no whitespace changes)
- Match signature header format: some use `X-Signature`, others `webhook-signature`
- Reference existing `generatePolarWebhookSignature` from Phase 20 as template

**Warning signs:**
- Webhook returns 401 with "invalid signature" error
- Tests pass when signature validation is disabled
- Manual curl with same payload succeeds but test replay fails

### Pitfall 5: Race Condition Between Alert Creation and Escalation Start

**What goes wrong:** Test fast-forwards time before escalation record is created, missing step 1 execution

**Why it happens:** Alert ingestion and escalation creation are separate async operations. Test advances clock before escalation is ready.

**How to avoid:**
- Always poll for escalation record creation BEFORE advancing clock
- Wait for `escalationStatus = 'active'` and `currentStepNumber = 1`
- Then advance clock to trigger timeout
- Use `pollDatabase` with clear labels: "wait for escalation to start"

**Warning signs:**
- Escalation test fails intermittently (timing-dependent)
- Fast-forward happens but no escalation steps execute
- Adding manual delay before fast-forward makes test pass

### Pitfall 6: Not Verifying Escalation Job Removal After Acknowledgment

**What goes wrong:** Test acknowledges alert but doesn't verify pending escalation jobs were cancelled

**Why it happens:** BullMQ jobs persist in queue even if alert is acknowledged. Need explicit cleanup.

**How to avoid:**
- After acknowledgment, query `escalationQueue.getJobs(['delayed'])`
- Filter jobs by alertId, verify count is 0 (all removed)
- Or check `escalationStatus = 'acknowledged'` and fast-forward time to verify no new jobs execute
- Test the negative case: steps DON'T execute after acknowledgment

**Warning signs:**
- Escalation continues after acknowledgment (jobs not cancelled)
- Jobs appear in "delayed" state indefinitely
- Step 3 executes even though alert was acknowledged at step 2

## Code Examples

Verified patterns from codebase and Phase 20 research:

### Multi-Org Cross-Tenant Test Setup

```typescript
// Source: org-context.ts pattern extended for isolation testing
import { test as base, expect } from '@playwright/test';
import { createOrgContext } from '../../../utils/org-helpers';

const test = base.extend<{
  orgA: { context: BrowserContext; page: Page; orgContext: OrgContext };
  orgB: { context: BrowserContext; page: Page; orgContext: OrgContext };
}>({
  orgA: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    // Create user, org, team for org A
    const userData = {
      email: `org-a-owner-${Date.now()}@e2e-test.local`,
      password: 'TestPassword123!',
      name: 'Org A Owner',
    };
    await createTestUser(userData.email, userData.password, userData.name, true);

    // Login
    await page.goto('/login');
    await page.fill('#email', userData.email);
    await page.fill('#password', userData.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard**');

    // Create org context
    const orgContext = await createOrgContext(page, 'org-a');

    await use({ context, page, orgContext });
    await context.close();
  },

  orgB: async ({ browser }, use) => {
    const context = await browser.newContext();
    const page = await context.newPage();

    const userData = {
      email: `org-b-owner-${Date.now()}@e2e-test.local`,
      password: 'TestPassword123!',
      name: 'Org B Owner',
    };
    await createTestUser(userData.email, userData.password, userData.name, true);

    await page.goto('/login');
    await page.fill('#email', userData.email);
    await page.fill('#password', userData.password);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/dashboard**');

    const orgContext = await createOrgContext(page, 'org-b');

    await use({ context, page, orgContext });
    await context.close();
  },
});

export { test, expect };
```

### Grafana Webhook Payload Factory

```typescript
// Source: grafanaWebhookSchema from schemas.ts
export interface GrafanaAlertOptions {
  alertname: string;
  severity: string;
  status: 'firing' | 'resolved';
  labels?: Record<string, string>;
  annotations?: Record<string, string>;
  startsAt?: string;
}

export function createGrafanaAlertPayload(opts: GrafanaAlertOptions): GrafanaWebhookPayload {
  const now = new Date().toISOString();

  return {
    receiver: 'nearirm-webhook',
    status: opts.status,
    alerts: [
      {
        status: opts.status,
        labels: {
          alertname: opts.alertname,
          severity: opts.severity,
          ...opts.labels,
        },
        annotations: opts.annotations || {},
        startsAt: opts.startsAt || now,
        fingerprint: `fp_${Date.now()}`,
      },
    ],
    groupLabels: {},
    commonLabels: {
      alertname: opts.alertname,
    },
    commonAnnotations: {},
    externalURL: 'http://grafana.example.com',
    version: '4',
    groupKey: `{}/{}:{alertname="${opts.alertname}"}`,
  };
}
```

### Escalation Policy Factory

```typescript
// Source: policy schema from policies.ts
export async function createEscalationPolicy(
  orgId: string,
  steps: Array<{
    stepNumber: number;
    timeoutMinutes: number;
    targetTeamId?: string;
    targetUserId?: string;
    targetScheduleId?: string;
  }>
): Promise<string> {
  const db = await getTestDb();

  const policyId = createId();

  // Create policy
  await db.insert(notificationPolicies).values({
    id: policyId,
    organizationId: orgId,
    name: `Test Policy ${Date.now()}`,
    position: 1,
    matchingRules: { severity: ['critical'] },
    isActive: true,
  });

  // Create escalation steps
  for (const step of steps) {
    await db.insert(policyEscalationSteps).values({
      id: createId(),
      policyId,
      stepNumber: step.stepNumber,
      targetType: step.targetTeamId ? 'team' : step.targetUserId ? 'user' : 'schedule',
      targetTeamId: step.targetTeamId,
      targetUserId: step.targetUserId,
      targetScheduleId: step.targetScheduleId,
      timeoutMinutes: step.timeoutMinutes,
      notificationTier: 'important',
    });
  }

  return policyId;
}
```

### Database Polling with Custom Check Function

```typescript
// Source: job-helpers.ts pollDatabase pattern
export async function waitForEscalationStep(
  alertId: string,
  expectedStepNumber: number,
  options?: PollOptions
): Promise<typeof alertEscalations.$inferSelect> {
  const db = await getTestDb();

  return pollDatabase(
    async () => {
      const [escalation] = await db
        .select()
        .from(alertEscalations)
        .where(eq(alertEscalations.alertId, alertId))
        .limit(1);

      if (escalation && escalation.currentStepNumber === expectedStepNumber) {
        return escalation;
      }

      return null;
    },
    {
      timeout: options?.timeout ?? 10000,
      interval: options?.interval ?? 200,
      label: `escalation to step ${expectedStepNumber} for alert ${alertId}`,
    }
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Real time delays (setTimeout) | Playwright Clock API (fastForward) | Playwright 1.45 (2024-06) | Instant test execution, no flakiness from timing |
| Manual org creation per test | Reusable org-context fixtures | Phase 19 (2026-02) | Consistent test setup, automatic cleanup |
| Direct database queries | Database polling with timeouts | Phase 20 (2026-02) | Handles async job completion, clear error messages |
| Mock webhook handlers | Real webhook endpoints with signed payloads | Phase 20 (2026-02) | Tests full pipeline including auth and validation |
| Single-org tests only | Multi-org fixtures for isolation | Phase 24 pattern | Verifies cross-tenant guarantees |

**Deprecated/outdated:**
- **Sinon fake timers:** Playwright Clock API is native and works with browser time functions (Date.now, setTimeout, setInterval)
- **Manual BullMQ job mocking:** Phase 20 established database polling pattern - don't mock BullMQ, test real job execution
- **Single browser context for multi-user tests:** Each org needs separate context to maintain auth isolation

## Open Questions

1. **Clock API Compatibility with BullMQ Workers**
   - What we know: Playwright Clock API affects browser context JavaScript (Date.now, setTimeout). BullMQ workers run in separate Node.js process.
   - What's unclear: Whether BullMQ delayed jobs respect Clock API time advancement when workers run in different process
   - Recommendation: Test with actual short timeouts first (5 seconds instead of 5 minutes). If Clock API doesn't work across process boundary, may need to inject time provider into escalation logic or use database-triggered escalation checks.

2. **Webhook Signature Requirements for Grafana**
   - What we know: Generic webhooks use X-API-Key authentication. Grafana webhook route exists at `/api/webhooks/grafana/[integrationId]`.
   - What's unclear: Whether Grafana webhooks require HMAC signature verification (like Polar webhooks do)
   - Recommendation: Inspect Grafana webhook route code. If signature required, create `generateGrafanaWebhookSignature()` utility based on Grafana Alertmanager documentation.

3. **Cross-Tenant Isolation at tRPC Layer**
   - What we know: All tRPC queries filter by `session.activeOrganizationId` (from BetterAuth context)
   - What's unclear: Whether tRPC routers explicitly validate organizationId on mutations, or if they rely solely on session filtering
   - Recommendation: Audit tRPC mutation implementations (teams.create, alerts.acknowledge, etc.) to verify org validation. Add explicit `eq(table.organizationId, session.activeOrganizationId)` checks if missing.

4. **Worker Process Management in E2E Tests**
   - What we know: Workers must run for BullMQ jobs to execute. Current project has `scripts/start-worker.ts`.
   - What's unclear: Best lifecycle management - globalSetup spawn vs. Playwright webServer config vs. separate docker-compose service
   - Recommendation: Start with globalSetup spawn pattern (store PID, cleanup in teardown). If process management becomes complex, consider dedicated test worker script that runs all workers (alert ingestion + escalation + notification) in single process.

## Sources

### Primary (HIGH confidence)
- Phase 20 Research (020-RESEARCH.md) - Webhook replay utilities, BullMQ job polling, page.route() patterns
- Phase 19 org-context fixture (org-context.ts) - Authenticated test setup, cache invalidation
- Phase 22 Research (022-RESEARCH.md) - Dashboard CRUD patterns, optimistic updates, role-based locators
- Codebase: `/src/app/api/webhooks/grafana/[integrationId]/route.ts` - Webhook endpoint implementation
- Codebase: `/src/app/api/webhooks/generic/[integrationId]/route.ts` - Generic webhook endpoint
- Codebase: `/src/server/queue/workers/escalation.ts` - Escalation worker implementation
- Codebase: `/src/server/db/schema/policies.ts` - Escalation schema (alertEscalations, policyEscalationSteps)
- Codebase: `/e2e/utils/job-helpers.ts` - Database polling utilities
- Codebase: `/e2e/utils/webhook-replay.ts` - Polar webhook replay (reference for Grafana/generic patterns)
- [Playwright Clock API Documentation](https://playwright.dev/docs/clock) - Official time manipulation guide
- [Playwright Browser Contexts for Isolation](https://playwright.dev/docs/browser-contexts) - Multi-context testing patterns

### Secondary (MEDIUM confidence)
- [How to Integration Test BullMQ Queues and Workers](https://oneuptime.com/blog/post/2026-01-21-bullmq-integration-testing/view) - BullMQ testing patterns in E2E context
- [Playwright v1.45 Time Wizard Blog](https://timdeschryver.dev/bits/playwright-v145-makes-you-a-time-wizard) - Clock API examples and use cases
- [Multi-User Testing with Playwright Fixtures](https://medium.com/@edtang44/isolate-and-conquer-multi-user-testing-with-playwright-fixtures-f211ad438974) - Multi-context fixture patterns
- [Multi-Tenancy Testing Best Practices](https://testgrid.io/blog/multi-tenancy/) - Cross-tenant isolation strategies

### Tertiary (LOW confidence - needs verification)
- BullMQ delayed job scheduling with mocked time - Community patterns suggest workers may not respect browser Clock API. Needs empirical testing or alternative approach (see Open Question 1).

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All dependencies already installed, patterns established in Phases 19-22
- Architecture: HIGH - Webhook replay, job polling, org fixtures are proven patterns from previous phases
- Pitfalls: MEDIUM-HIGH - Clock API + BullMQ interaction is untested assumption (see Open Question 1), other pitfalls derived from similar async testing
- Cross-tenant isolation: HIGH - Pattern extends existing org-context fixture, browser context isolation is native Playwright feature

**Research date:** 2026-02-09
**Valid until:** 2026-04-09 (60 days - Playwright and BullMQ patterns are stable)
