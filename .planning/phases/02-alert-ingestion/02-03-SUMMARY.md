---
phase: 02-alert-ingestion
plan: 03
subsystem: queue
tags: [bullmq, redis, deduplication, audit, worker, grafana, webhook]

# Dependency graph
requires:
  - phase: 02-01
    provides: Alert and integration database schema, audit log structure
  - phase: 02-02
    provides: Incident key computation, severity normalization, webhook schemas
  - phase: 01-01
    provides: Redis connections, BullMQ queue infrastructure
provides:
  - alertIngestionQueue with fast retry for time-sensitive processing
  - Alert processing worker with deduplication by incident key
  - Audit helper functions for transactional and standalone logging
  - Grafana multi-alert envelope handling
  - Resolved status updates on existing alerts
affects: [02-04, 02-05, 02-06]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Dual audit functions: transactional (createAlertAuditEntry) and standalone (logAlertAudit)"
    - "Multi-alert processing from single webhook (Grafana envelope pattern)"
    - "Time-windowed deduplication with occurrence counting"

key-files:
  created:
    - src/server/queue/queues.ts (alertIngestionQueue)
    - src/server/alerts/audit.ts
    - src/server/alerts/worker.ts
  modified: []

key-decisions:
  - "1s base retry delay for alert queue (faster than notification queue) due to time sensitivity"
  - "3 attempts for alert processing (faster fail than 5 attempts) to surface issues quickly"
  - "Concurrency of 5 for parallel alert processing"
  - "Grafana alerts processed individually even when sent as array"
  - "Resolved status updates existing alerts even when deduplicated"

patterns-established:
  - "Alert worker pattern: processAlertJob → source-specific processor → deduplicateAndInsert"
  - "Audit log with nullable actorId for system actions"
  - "Transaction-based atomic operations with audit trail"

# Metrics
duration: 2min
completed: 2026-01-27
---

# Phase 2 Plan 3: Alert Ingestion Queue & Worker Summary

**BullMQ alert ingestion queue with xxHash64 deduplication, transactional audit logging, and Grafana multi-alert processing**

## Performance

- **Duration:** 2 min
- **Started:** 2026-01-27T23:04:52Z
- **Completed:** 2026-01-27T23:07:29Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- Alert ingestion queue with fast-fail retry (1s base, 3 attempts) for time-sensitive processing
- Worker handles both Grafana (array) and generic (single) webhook formats
- Time-windowed deduplication updates lastSeenAt and occurrenceCount instead of creating duplicates
- Transactional audit logging captures all alert state changes
- Resolved status updates propagate to existing deduplicated alerts

## Task Commits

Each task was committed atomically:

1. **Task 1: Add alert ingestion queue** - `39602da` (feat)
2. **Task 2: Create alert audit helper** - `5c7b9e0` (feat)
3. **Task 3: Create alert processing worker** - `4ece133` (feat)

## Files Created/Modified
- `src/server/queue/queues.ts` - Added alertIngestionQueue with 1s exponential backoff and 1000 completed job retention
- `src/server/alerts/audit.ts` - Alert audit helper with transactional and standalone variants, nullable actorId for system actions
- `src/server/alerts/worker.ts` - Alert worker processes Grafana/generic webhooks, deduplicates by incident key + time window, creates audit entries

## Decisions Made

**Queue configuration differences:**
- 1s base retry delay (vs 2s for notifications) - alerts are time-sensitive
- 3 attempts (vs 5 for notifications) - fail fast to surface processing issues
- 1000 completed job retention (vs 100) - expect higher alert volume

**Deduplication approach:**
- Check incidentKey + integrationId + lastSeenAt within time window
- Update existing alert's lastSeenAt and increment occurrenceCount
- Preserve original alert data (don't overwrite labels/annotations)
- Allow resolved status to update state even on deduplicated alerts

**Grafana handling:**
- Process each alert in array individually (separate incident keys)
- Preserve both individual alert and envelope in rawPayload

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

**Import path correction:**
- Initial compilation error: imported from `@/server/db/schema` (doesn't exist)
- Fixed: Changed to `@/server/db/schema/alerts` and `@/server/db/schema/integrations`
- Pattern follows existing codebase convention of importing from specific schema files

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for integration:**
- Queue accepts jobs with integrationId, source, payload, receivedAt
- Worker exports both processAlertJob (for testing) and startAlertWorker (for production)
- Deduplication logic tested against schema constraints

**Next plans need:**
- Webhook API endpoints to validate and enqueue alerts (02-04)
- Integration API key generation and management (02-04)
- Worker process startup configuration (likely separate from Next.js)

**Dependencies satisfied:**
- Database schema from 02-01 (alerts, integrations, alertAuditLog)
- Fingerprinting from 02-02 (computeIncidentKey)
- Normalization from 02-02 (extractGrafanaSeverity, normalizeSeverity)
- Schemas from 02-02 (AlertJobData, GrafanaWebhookPayload, GenericWebhookPayload)

---
*Phase: 02-alert-ingestion*
*Completed: 2026-01-27*
