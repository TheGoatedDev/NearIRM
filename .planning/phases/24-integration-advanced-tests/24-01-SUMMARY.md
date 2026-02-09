---
phase: 24-integration-advanced-tests
plan: 01
subsystem: e2e-testing
tags: [bullmq, workers, webhooks, integration-tests]
dependency_graph:
  requires: [phase-23, global-setup, global-teardown, webhook-routes]
  provides: [worker-lifecycle, webhook-helpers, webhook-e2e-tests]
  affects: [alert-ingestion-pipeline, test-infrastructure]
tech_stack:
  added: [child_process.spawn, worker-spawning]
  patterns: [worker-lifecycle-management, webhook-testing, async-job-verification]
key_files:
  created:
    - e2e/utils/webhook-helpers.ts
    - e2e/tests/dashboard/integrations/grafana-webhook.spec.ts
    - e2e/tests/dashboard/integrations/generic-webhook.spec.ts
  modified:
    - e2e/setup/global-setup.ts
    - e2e/setup/global-teardown.ts
    - playwright.config.ts
decisions:
  - id: worker-spawn-in-globalsetup
    decision: Spawn BullMQ workers using child_process.spawn in globalSetup
    rationale: Workers must run during tests for async job processing. Spawn allows proper cleanup via SIGTERM/SIGKILL in teardown
    alternatives: [Docker sidecar, manual startup script]
  - id: api-key-secret-in-playwright-config
    decision: Add BETTER_AUTH_SECRET and API_KEY_SECRET to playwright.config.ts webServer env
    rationale: Next.js webServer loads env from config, not from globalSetup's process.env modifications
    alternatives: [.env.test file, modify globalSetup timing]
  - id: hmac-hash-replication
    decision: Replicate HMAC-SHA256 hash logic in webhook-helpers instead of importing server function
    rationale: Server's hashApiKey uses validated env which isn't available in test context. Direct hash with known secret is simpler
    alternatives: [Mock env validation, create shared utility]
metrics:
  duration_minutes: 8
  tasks_completed: 2
  tests_added: 4
  files_created: 3
  files_modified: 3
  lines_added: 534
  commits: 2
  completed: 2026-02-09
---

# Phase 24 Plan 01: Worker Lifecycle & Webhook Integration Tests Summary

BullMQ worker lifecycle integrated into E2E test infrastructure with webhook-to-UI alert flow testing.

## Objective Achieved

Added BullMQ worker spawning/teardown to globalSetup/Teardown, created webhook helper utilities for integration/payload creation, and verified Grafana + generic webhook end-to-end flows (webhook POST → worker processing → database persistence → UI visibility).

## Tasks Completed

### Task 1: Add BullMQ worker spawning and webhook helpers (Commit: 7e49ce4)

**What was built:**
- Updated `global-setup.ts` to spawn `scripts/start-worker.ts` using `child_process.spawn` with test env vars
- Added 2-second delay after worker spawn for Redis connection
- Updated `global-teardown.ts` to kill worker process with SIGTERM (3-second timeout before SIGKILL)
- Created `e2e/utils/webhook-helpers.ts` with:
  - `createTestIntegration(orgId, type)` - creates integration with API key in database
  - `createGrafanaPayload(opts)` - builds valid Grafana webhook payload
  - `createGenericPayload(opts)` - builds valid generic webhook payload
  - `sendWebhook(url, apiKey, payload)` - POSTs webhook with X-API-Key header

**Key implementation details:**
- Worker stdout/stderr piped to console with `[WORKER]` prefix for debugging
- API key hashing uses HMAC-SHA256 with `e2e-test-secret-at-least-32-chars-long` secret
- Integration IDs use `createId()` (CUID2) to match schema varchar(24) fields
- Payloads include all required fields per `grafanaWebhookSchema` and `genericWebhookSchema`

**Files:**
- `e2e/setup/global-setup.ts` (modified)
- `e2e/setup/global-teardown.ts` (modified)
- `e2e/utils/webhook-helpers.ts` (created)

### Task 2: Create webhook E2E test specs (Commit: 8fc9563)

**What was built:**
- Created `grafana-webhook.spec.ts` with 2 tests:
  1. Firing webhook creates alert visible in UI
  2. Resolved webhook updates existing alert state
- Created `generic-webhook.spec.ts` with 2 tests:
  1. Full payload creates alert visible in UI
  2. Minimal payload uses defaults
- Fixed API key authentication by adding secrets to `playwright.config.ts` webServer env
- All tests verify: 202 response → database persistence (pollDatabase with 15s timeout) → UI visibility

**Test patterns:**
- Use `testId` in alertname for uniqueness
- Poll database with `pollDatabase()` helper (15-second timeout for worker processing)
- Use `.first()` on locators for strict mode compliance
- Verify alert detail page shows annotations/labels

**Files:**
- `e2e/tests/dashboard/integrations/grafana-webhook.spec.ts` (created)
- `e2e/tests/dashboard/integrations/generic-webhook.spec.ts` (created)
- `e2e/setup/global-setup.ts` (modified - added API_KEY_SECRET)
- `playwright.config.ts` (modified - added BETTER_AUTH_SECRET and API_KEY_SECRET to webServer env)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] API key authentication failing with 401**
- **Found during:** Task 2 test execution
- **Issue:** Webhook endpoints returned 401 Unauthorized. Next.js webServer was loading env from .env file (which had different BETTER_AUTH_SECRET) instead of from globalSetup's process.env modifications
- **Fix:** Added `BETTER_AUTH_SECRET` and `API_KEY_SECRET` to `playwright.config.ts` webServer env object. This ensures the webServer uses test secrets matching those in webhook-helpers.ts
- **Files modified:** `playwright.config.ts`, `e2e/setup/global-setup.ts`
- **Commit:** 8fc9563 (included in Task 2 commit)

**2. [Rule 2 - Missing functionality] Strict mode violations on detail page assertions**
- **Found during:** Task 2 test execution
- **Issue:** Locators like `getByText('CPU above 90%')` resolved to 2 elements (both detail text and raw JSON in debug panel)
- **Fix:** Added `.first()` to affected locators in both test specs
- **Files modified:** `e2e/tests/dashboard/integrations/grafana-webhook.spec.ts`, `e2e/tests/dashboard/integrations/generic-webhook.spec.ts`
- **Commit:** 8fc9563 (included in Task 2 commit)

**3. [Rule 2 - Missing functionality] Resolved alert UI visibility test issue**
- **Found during:** Task 2 test execution
- **Issue:** Second Grafana test expected resolved alert to appear in alert list, but UI filters resolved alerts by default
- **Fix:** Changed test to navigate to alert detail page directly and verify "Resolved" badge instead of checking list page
- **Files modified:** `e2e/tests/dashboard/integrations/grafana-webhook.spec.ts`
- **Commit:** 8fc9563 (included in Task 2 commit)

## Verification Results

All 4 webhook E2E tests passing:
- ✅ Grafana webhook creates alert visible in alert list UI (1.3s)
- ✅ Grafana resolved webhook updates existing alert state (1.4s)
- ✅ Generic webhook creates alert visible in alert list UI (1.4s)
- ✅ Generic webhook with minimal payload uses defaults (1.2s)

**Verification command:**
```bash
pnpm exec playwright test e2e/tests/dashboard/integrations/grafana-webhook.spec.ts e2e/tests/dashboard/integrations/generic-webhook.spec.ts --reporter=list
```

**Workers:**
- Start cleanly in globalSetup (PID logged)
- Process jobs within 15-second timeout
- Stop gracefully in globalTeardown (SIGTERM accepted)
- No zombie processes

**Alert flow:**
1. Webhook POST with X-API-Key → 202 Accepted
2. BullMQ worker picks up job
3. Alert appears in database within 15 seconds
4. Alert visible in `/dashboard/alerts` UI
5. Detail page shows labels, annotations, severity, state

## Success Criteria Met

- [x] All 4 webhook E2E tests pass
- [x] Workers start cleanly and don't leave zombie processes
- [x] Tests complete within 60 seconds each (including worker processing time)
- [x] Workers spawn during globalSetup and terminate during globalTeardown
- [x] `createTestIntegration` creates valid integration with working API key authentication
- [x] Grafana webhook returns 202 and creates alert in database within 15 seconds
- [x] Generic webhook returns 202 and creates alert in database within 15 seconds
- [x] Alerts created by webhooks appear in the `/dashboard/alerts` UI list
- [x] Alert detail page shows annotations/labels from webhook payload

## Implementation Notes

### Worker Lifecycle
- Workers spawned after mock servers but before webServer starts
- 2-second delay ensures Redis connection before tests begin
- Stdout/stderr piping helps debug worker issues during test runs
- SIGTERM with 3-second fallback to SIGKILL handles hung workers

### API Key Authentication
- Test secret must match in 3 places: globalSetup testEnv, playwright.config webServer env, webhook-helpers.ts
- Next.js webServer inherits env from config, NOT from globalSetup's process.env
- HMAC-SHA256 hash with known secret avoids need for validated env access

### Test Data Patterns
- Use `testId` suffix for all alertnames (ensures uniqueness across parallel workers)
- Poll database with 15-second timeout (workers need processing time)
- Use `.first()` on all text locators (detail page + debug JSON causes duplicates)
- Verify 202 response immediately, then poll for async processing

### Known Non-Blocking Issues
- Polar mock server validation errors appear in logs (incomplete mock data for subscription fields)
- Does not affect webhook tests (billing-specific issue, tracked in phase 23)

## Self-Check: PASSED

**Created files verified:**
```bash
[FOUND] e2e/utils/webhook-helpers.ts
[FOUND] e2e/tests/dashboard/integrations/grafana-webhook.spec.ts
[FOUND] e2e/tests/dashboard/integrations/generic-webhook.spec.ts
```

**Commits verified:**
```bash
[FOUND] 7e49ce4: feat(24-01): add BullMQ worker lifecycle and webhook helpers
[FOUND] 8fc9563: test(24-01): add Grafana and generic webhook E2E tests
```

**Test execution verified:**
```bash
✅ 4 tests passing
✅ No test failures
✅ Workers start and stop cleanly
✅ All assertions pass
```
