---
phase: 02-alert-ingestion
plan: 06
subsystem: worker
tags: [worker, scripts, verification, end-to-end]

requires:
  - phase: 02-01
    provides: Database schema
  - phase: 02-02
    provides: Core utilities
  - phase: 02-03
    provides: Alert worker (startAlertWorker)
  - phase: 02-04
    provides: Webhook endpoints
  - phase: 02-05
    provides: Integration tRPC router
provides:
  - Worker startup script with graceful shutdown
  - npm scripts for worker process
  - Verified end-to-end alert ingestion flow
affects: [production-deployment, monitoring]

tech-stack:
  added: []
  patterns:
    - "Graceful shutdown with SIGTERM/SIGINT handlers"
    - "Standalone worker process separate from Next.js"

key-files:
  created:
    - scripts/start-worker.ts
    - scripts/test-webhook.ts
  modified:
    - package.json

key-decisions:
  - "Worker runs as separate process from Next.js for scalability"
  - "Graceful shutdown ensures in-flight jobs complete"
  - "dotenv/config for environment variable loading"

duration: 5min
completed: 2026-01-27
---

# Phase 02 Plan 06: Worker Script & Phase Verification Summary

**Worker startup script with graceful shutdown and verified end-to-end alert ingestion flow**

## Performance

- **Duration:** 5 min (including verification)
- **Tasks:** 3 (2 auto + 1 human-verify checkpoint)
- **Files created:** 2
- **Files modified:** 1

## Accomplishments

- Worker startup script with SIGTERM/SIGINT graceful shutdown
- npm scripts for production (`worker:start`) and development (`worker:dev`)
- Complete end-to-end verification of alert ingestion pipeline
- Test utilities for webhook integration testing

## Task Commits

1. **Task 1: Create worker startup script** - `ee21807` (feat)
   - scripts/start-worker.ts with graceful shutdown
   - Loads environment via dotenv/config
   - Logs Redis connection info

2. **Task 2: Add npm script for worker** - `43724ee` (feat)
   - `pnpm worker:start` - Run worker once
   - `pnpm worker:dev` - Run worker with auto-reload

3. **Task 3: Human verification checkpoint** - PASSED
   - All verification criteria met

## Files Created/Modified

**Created:**
- `scripts/start-worker.ts` - Worker startup with graceful shutdown
- `scripts/test-webhook.ts` - Test utility for creating integrations

**Modified:**
- `package.json` - Added worker:start and worker:dev scripts

## Verification Results

### Test 1: Webhook Acceptance
```bash
curl -X POST http://localhost:3000/api/webhooks/grafana/{id} \
  -H "X-API-Key: {key}" \
  -d '{"receiver":"test","status":"firing","alerts":[...]}'
```
**Result:** `{"status":"accepted","alerts":1}` with HTTP 202 ✅

### Test 2: Alert Created
- Alert ID: pd0uyc15m9sq3w4qjswtp0vy
- alertname: HighCPU
- severity: medium (normalized from "warning")
- state: firing
- occurrenceCount: 1 ✅

### Test 3: Audit Log
- Action: alert_created
- alertId: pd0uyc15m9sq3w4qjswtp0vy ✅

### Test 4: Deduplication
- Same webhook sent again
- Same alert ID (no duplicate created)
- occurrenceCount: 2
- New audit entry: alert_deduplicated ✅

### Test 5: Authentication Failure
```bash
curl -X POST ... -H "X-API-Key: wrong-key"
```
**Result:** `{"error":"Unauthorized"}` with HTTP 401 ✅

## Phase 2 Success Criteria (All Met)

| Criterion | Status |
|-----------|--------|
| Grafana webhook returns 202 within 2 seconds | ✅ |
| Generic webhook returns 202 within 2 seconds | ✅ |
| Duplicate alerts deduplicated (same incident key) | ✅ |
| Alert data parsed with severity, labels, source | ✅ |
| Alert has severity level (Critical/High/Medium/Low/Info) | ✅ |
| Alert state changes in audit log | ✅ |

## Deviations from Plan

None - plan executed exactly as specified.

## User Setup Required

**For local development:**
```bash
# Start Redis
docker run -d -p 6379:6379 redis:7

# Apply database migration
pnpm db:push

# Terminal 1: Next.js
pnpm dev

# Terminal 2: Worker
pnpm worker:start
```

**For production:**
- Run worker as separate process/container
- Configure REDIS_HOST, REDIS_PORT environment variables
- Set API_KEY_SECRET for API key hashing (falls back to BETTER_AUTH_SECRET)

## Phase 2 Complete

All 6 plans executed successfully:

| Plan | Name | Duration |
|------|------|----------|
| 02-01 | Database Schema | 5min |
| 02-02 | Core Utilities | 3min |
| 02-03 | Queue & Worker | 2min |
| 02-04 | Webhook Endpoints | 2.6min |
| 02-05 | Integrations API | 3min |
| 02-06 | Worker Script & Verification | 5min |

**Total Phase Duration:** ~21 minutes

---
*Phase: 02-alert-ingestion*
*Completed: 2026-01-27*
