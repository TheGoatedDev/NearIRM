---
phase: 20-external-service-mocking
plan: 01
subsystem: e2e-testing
tags: [mock-servers, polar, waha, playwright, test-infrastructure]
dependency_graph:
  requires: [19-02]
  provides: [polar-mock-server, waha-mock-server, mock-lifecycle-management]
  affects: [e2e-tests, billing-tests, notification-tests]
tech_stack:
  added: [node-http-server]
  patterns: [request-logging, globalThis-state-sharing, promise-based-lifecycle]
key_files:
  created:
    - e2e/mocks/polar-server.ts
    - e2e/mocks/waha-server.ts
  modified:
    - e2e/setup/global-setup.ts
    - e2e/setup/global-teardown.ts
    - .github/workflows/playwright.yml
decisions:
  - id: mock-server-ports
    choice: "Polar on 3001, WAHA on 3002"
    rationale: "Standard test port allocation, avoids conflicts with Next.js (3000)"
  - id: globalThis-state-sharing
    choice: "Store mock instances on globalThis for setup/teardown communication"
    rationale: "globalSetup and globalTeardown run in same process but separate from test workers; globalThis enables lifecycle management"
  - id: http-module-choice
    choice: "Use Node.js built-in http.createServer() instead of Express"
    rationale: "Zero dependencies, simpler for test mocks, sufficient for basic HTTP routing"
metrics:
  duration_seconds: 132
  tasks_completed: 2
  commits: 2
  files_created: 2
  files_modified: 3
  completed_at: 2026-02-08T13:52:22Z
---

# Phase 20 Plan 01: Mock Server Infrastructure Summary

HTTP mock servers for Polar billing API and WAHA WhatsApp API with request logging, integrated into Playwright's global setup/teardown lifecycle.

## What Was Built

### Mock Server Architecture
Created two HTTP mock servers using Node.js native `http.createServer()`:

**Polar Mock Server (localhost:3001):**
- `POST /api/v1/checkout/custom` - Returns checkout session with id, url, status
- `POST /api/v1/customers/portal/sessions` - Returns portal URL
- `GET /api/v1/subscriptions*` - Returns subscription list with items array
- `GET /health` - Health check endpoint for CI readiness verification

**WAHA Mock Server (localhost:3002):**
- `POST /api/sendText` - Returns message ID matching SendTextResponse interface
- `GET /api/sessions/default` - Returns session status matching SessionStatusResponse
- `GET /health` - Health check endpoint

Both servers:
- Parse JSON request bodies with error handling
- Log all requests (url, method, body, headers) to array for test assertions
- Return appropriate Content-Type headers
- Export create/start/stop/clear functions for lifecycle management

### Lifecycle Integration
**Global Setup:** Starts both mock servers after database migrations, stores instances on `globalThis` for teardown access, sets WAHA_API_URL and WAHA_API_KEY env vars.

**Global Teardown:** Retrieves mock instances from globalThis and stops both servers before database cleanup.

**CI Configuration:** Added WAHA_API_URL and WAHA_API_KEY to GitHub Actions workflow env vars for Next.js build.

## Implementation Details

### Request Logging Pattern
Both mock servers collect request body via stream pattern:
```typescript
const chunks: Buffer[] = [];
req.on('data', (chunk) => chunks.push(chunk));
req.on('end', () => {
  const rawBody = Buffer.concat(chunks).toString('utf-8');
  const parsedBody = JSON.parse(rawBody); // with try/catch
  requests.push({ url, method, body: parsedBody, headers });
});
```

### Promise-Based Lifecycle
Start and stop functions wrap Node.js callback APIs in Promises:
```typescript
export function startPolarMock(mock: PolarMockServer): Promise<void> {
  return new Promise((resolve, reject) => {
    mock.server.once('error', reject);
    mock.server.listen(mock.port, () => resolve());
  });
}
```

### GlobalThis State Sharing
GlobalSetup and globalTeardown run in the same process but separate from test workers. Mock server TCP listeners are accessible to the Next.js webServer and test workers via HTTP requests on localhost:3001 and localhost:3002.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

1. TypeScript compilation: PASSED (no errors)
2. Mock server files exist: PASSED
   - `/Users/thomasburridge/Projects/Personal/near-irm/e2e/mocks/polar-server.ts`
   - `/Users/thomasburridge/Projects/Personal/near-irm/e2e/mocks/waha-server.ts`
3. Polar exports: PASSED (createPolarMockServer, startPolarMock, stopPolarMock, clearPolarRequests)
4. WAHA exports: PASSED (createWahaMockServer, startWahaMock, stopWahaMock, clearWahaRequests)
5. Global setup integration: PASSED (imports, starts servers, sets env vars)
6. Global teardown integration: PASSED (imports, stops servers)
7. CI workflow configuration: PASSED (WAHA_API_URL and WAHA_API_KEY present)

## Self-Check: PASSED

Created files verified:
```bash
FOUND: e2e/mocks/polar-server.ts
FOUND: e2e/mocks/waha-server.ts
```

Commits verified:
```bash
FOUND: 7f49680 feat(20-01): create Polar and WAHA HTTP mock servers with request logging
FOUND: cc32400 feat(20-01): integrate mock server lifecycle into global setup/teardown
```

Modified files verified:
```bash
FOUND: e2e/setup/global-setup.ts (WAHA_API_URL on line 90)
FOUND: e2e/setup/global-teardown.ts (stopPolarMock on line 22)
FOUND: .github/workflows/playwright.yml (WAHA_API_URL on line 68)
```

## Next Phase Readiness

### Blockers
None.

### Prerequisites Complete
- Mock servers handle all required Polar endpoints (checkout, portal, subscriptions)
- Mock servers handle all required WAHA endpoints (sendText, session status)
- Request logging enables test assertions on external API calls
- Mock lifecycle managed by Playwright global setup/teardown
- CI workflow configured with WAHA env vars

### Ready For
- Phase 20 Plan 02: Request verification utilities
- Phase 23: Billing flow E2E tests (will use Polar mock)
- Phase 24: Notification E2E tests (will use WAHA mock)

## Commits

| Hash    | Message                                                                 |
| ------- | ----------------------------------------------------------------------- |
| 7f49680 | feat(20-01): create Polar and WAHA HTTP mock servers with request logging |
| cc32400 | feat(20-01): integrate mock server lifecycle into global setup/teardown |

## Task Breakdown

| Task | Name                                                           | Status   | Commit  |
| ---- | -------------------------------------------------------------- | -------- | ------- |
| 1    | Create Polar and WAHA HTTP mock servers with request logging  | Complete | 7f49680 |
| 2    | Integrate mock server lifecycle into global setup/teardown    | Complete | cc32400 |

**Duration:** 132 seconds (2.2 minutes)
