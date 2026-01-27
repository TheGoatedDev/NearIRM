---
phase: 02-alert-ingestion
plan: 04
subsystem: api
tags: [webhooks, authentication, next.js, api-routes, bullmq, crypto]

# Dependency graph
requires:
  - phase: 02-01
    provides: Integration schema with apiKeyHash field
  - phase: 02-02
    provides: Webhook payload schemas (grafanaWebhookSchema, genericWebhookSchema)
  - phase: 02-03
    provides: alertIngestionQueue for async processing
provides:
  - API key authentication with timing-safe comparison (verifyApiKey, hashApiKey, generateApiKey)
  - POST /api/webhooks/grafana/[integrationId] endpoint
  - POST /api/webhooks/generic/[integrationId] endpoint
  - Webhook authentication and validation layer
affects: [02-05-ui-integration-management, 02-06-testing]

# Tech tracking
tech-stack:
  added: [Node.js crypto module (createHmac, timingSafeEqual, randomBytes)]
  patterns:
    - "HMAC-SHA256 for API key hashing"
    - "Timing-safe comparison for key verification"
    - "202 Accepted pattern for webhook endpoints"
    - "Integration type validation at endpoint level"

key-files:
  created:
    - src/server/alerts/auth.ts
    - src/app/api/webhooks/grafana/[integrationId]/route.ts
    - src/app/api/webhooks/generic/[integrationId]/route.ts
  modified:
    - src/env.js

key-decisions:
  - "Use HMAC-SHA256 with server secret for API key hashing (prevents rainbow table attacks)"
  - "Use timing-safe comparison to prevent timing attacks on key verification"
  - "Validate integration type matches endpoint (prevent wrong webhook URL usage)"
  - "Return 202 Accepted immediately after enqueueing (no sync DB work in webhook handler)"
  - "API_KEY_SECRET falls back to BETTER_AUTH_SECRET if not set"
  - "Log failed auth attempts for security audit"

patterns-established:
  - "Webhook pattern: Auth → Validate type → Parse → Enqueue → 202"
  - "Security logging: Failed auth logs include integrationId, reason, metadata"
  - "Error responses: 401 for auth failure, 400 for validation failure, 500 for queue errors"

# Metrics
duration: 156s
completed: 2026-01-27
---

# Phase 2 Plan 4: Webhook Endpoints Summary

**API key authentication with HMAC-SHA256 and timing-safe comparison, Grafana and generic webhook endpoints returning 202 Accepted after enqueueing**

## Performance

- **Duration:** 2 min 36 sec
- **Started:** 2026-01-27T23:10:14Z
- **Completed:** 2026-01-27T23:12:50Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments

- Secure API key authentication with HMAC-SHA256 hashing and timing-safe comparison
- Grafana Alertmanager webhook endpoint with strict schema validation
- Generic webhook endpoint with flexible schema for custom sources
- 202 Accepted pattern returns immediately after enqueueing (no sync processing)

## Task Commits

Each task was committed atomically:

1. **Task 1: Create API key authentication utility** - `9c0f749` (feat)
   - auth.ts with verifyApiKey, hashApiKey, generateApiKey
   - HMAC-SHA256 with server secret, timing-safe comparison
   - Added API_KEY_SECRET to env.js

2. **Task 2: Create Grafana webhook endpoint** - `adb809e` (feat)
   - POST /api/webhooks/grafana/[integrationId]
   - X-API-Key header validation, integration type check
   - grafanaWebhookSchema validation, enqueues to alertIngestionQueue

3. **Task 3: Create generic webhook endpoint** - `93e52ef` (feat)
   - POST /api/webhooks/generic/[integrationId]
   - X-API-Key header validation, integration type check
   - genericWebhookSchema validation, enqueues to alertIngestionQueue

## Files Created/Modified

- `src/server/alerts/auth.ts` - API key authentication utilities
  - `hashApiKey()` - HMAC-SHA256 hashing with server secret
  - `generateApiKey()` - Cryptographically secure random key generation
  - `verifyApiKey()` - Timing-safe key verification
  - `logFailedAuth()` - Security audit logging

- `src/app/api/webhooks/grafana/[integrationId]/route.ts` - Grafana webhook endpoint
  - Validates X-API-Key header
  - Checks integration type matches endpoint
  - Validates grafanaWebhookSchema
  - Enqueues to alertIngestionQueue
  - Returns 202 Accepted with alert count

- `src/app/api/webhooks/generic/[integrationId]/route.ts` - Generic webhook endpoint
  - Validates X-API-Key header
  - Checks integration type matches endpoint
  - Validates genericWebhookSchema (flexible, minimal required: alertname)
  - Enqueues to alertIngestionQueue
  - Returns 202 Accepted with alertname confirmation

- `src/env.js` - Environment configuration
  - Added API_KEY_SECRET (optional, falls back to BETTER_AUTH_SECRET)

## Decisions Made

1. **HMAC-SHA256 for API key hashing**
   - Prevents rainbow table attacks by using server secret
   - Produces 64-character hex hash for storage

2. **Timing-safe comparison for key verification**
   - Prevents timing attacks that could reveal valid keys
   - Uses Node.js crypto.timingSafeEqual with Buffer comparison

3. **Integration type validation at endpoint level**
   - Ensures Grafana integrations only use Grafana endpoint
   - Returns 400 if type mismatch (prevents configuration errors)

4. **202 Accepted pattern**
   - Return immediately after enqueueing
   - No synchronous database work in webhook handler
   - Maintains webhook responsiveness under load

5. **API_KEY_SECRET fallback**
   - Falls back to BETTER_AUTH_SECRET if not set
   - Reduces environment variable burden
   - Throws error if neither is set (fail fast)

6. **Failed auth logging**
   - Logs integrationId, reason, and metadata (user agent, IP)
   - Console logging for now (extensible to security audit table)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added error handling for undefined secret**
- **Found during:** Task 1 (API key authentication utility)
- **Issue:** env.BETTER_AUTH_SECRET is optional in dev, would cause crypto.createHmac to fail with TypeError
- **Fix:** Added explicit null check and error throw in hashApiKey()
- **Files modified:** src/server/alerts/auth.ts
- **Verification:** TypeScript compiles without errors
- **Committed in:** 9c0f749 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (missing critical error handling)
**Impact on plan:** Essential for security - prevents runtime errors when secrets not configured. No scope creep.

## Issues Encountered

None - TypeScript compilation and verification passed for all tasks.

## User Setup Required

**Environment variables:**
- `API_KEY_SECRET` (optional) - Dedicated secret for API key hashing
  - Falls back to `BETTER_AUTH_SECRET` if not set
  - Recommendation: Set dedicated secret in production for security isolation

**No dashboard configuration required** - Webhook URLs will be displayed in UI (02-05)

## Next Phase Readiness

**Ready for:**
- 02-05: UI for managing integrations (can generate/display API keys and webhook URLs)
- 02-06: End-to-end testing (webhook endpoints ready to test)

**Database note:**
- MySQL not running locally yet
- Schema includes apiKeyHash field (02-01)
- Run `pnpm db:push` when database available

**Security considerations:**
- API keys are hashed with HMAC-SHA256 (never stored plaintext)
- Timing-safe comparison prevents timing attacks
- Failed auth attempts logged for security audit
- Only enabled integrations can authenticate

---
*Phase: 02-alert-ingestion*
*Completed: 2026-01-27*
