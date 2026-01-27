---
phase: 02-alert-ingestion
plan: 01
subsystem: database
tags: [drizzle, mysql, schema, integrations, alerts, audit-log]

# Dependency graph
requires:
  - phase: 01-infrastructure-teams
    provides: Organization and user tables, better-auth integration
provides:
  - Integration table for API key-based webhook authentication
  - Updated alert schema for webhook ingestion with deduplication support
  - Alert audit log for state change tracking
  - Severity mapping and dedup window configuration per integration
affects: [02-webhook-api, 02-alert-processing, 03-routing-policies]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "JSON columns for flexible mapping (severityMapping, labels, annotations)"
    - "Time-bounded deduplication via dedupWindowHours + incidentKey"
    - "State machine pattern for alert lifecycle (firing → acknowledged → resolved)"
    - "Audit log pattern with nullable actorId for system actions"

key-files:
  created:
    - src/server/db/schema/integrations.ts
  modified:
    - src/server/db/schema/alerts.ts
    - src/server/db/index.ts
    - src/server/api/routers/alert.ts
    - src/app/_components/alerts-section.tsx
    - src/app/_components/deliveries-section.tsx
    - src/server/api/routers/delivery.ts

key-decisions:
  - "5-level severity scale (critical/high/medium/low/info) instead of 4-level"
  - "Incident key as primary dedup mechanism (xxHash64 of alertname + labels)"
  - "State-based lifecycle instead of boolean flags"
  - "Audit log with nullable actorId for both user and system actions"

patterns-established:
  - "Integration pattern: apiKeyHash (SHA-256) + apiKeyPrefix (first 8 chars for UI)"
  - "Alert deduplication: incidentKey + occurrenceCount + firstSeenAt/lastSeenAt"
  - "Audit trail: separate log table with action + actorId + metadata"

# Metrics
duration: 5min
completed: 2026-01-27
---

# Phase 02 Plan 01: Database Schema for Integrations & Alerts Summary

**Integration table with API key hashing, webhook-ready alert schema with incident keys and audit logging**

## Performance

- **Duration:** 5 min
- **Started:** 2026-01-27T22:55:33Z
- **Completed:** 2026-01-27T23:01:16Z
- **Tasks:** 3
- **Files modified:** 7

## Accomplishments
- Integration table created with SHA-256 API key hashing and configurable severity mapping
- Alert schema transformed from manual creation to webhook ingestion model
- Alert audit log established for tracking state changes and deduplication events
- All schema exports integrated into Drizzle db instance

## Task Commits

Each task was committed atomically:

1. **Task 1: Create integrations schema** - `5015787` (feat)
   - Bonus fix: `3cd9adb` (fix) - TypeScript error in fingerprint utility
   - Bonus fix: `63c5ad3` (fix) - Type annotation in extractGrafanaSeverity
2. **Task 2: Update alerts schema for webhook ingestion** - `4679fc0` (feat)
3. **Task 3: Export schemas and run migration** - `028679f` (feat)

**Total commits:** 5 (3 planned tasks + 2 auto-fixes)

## Files Created/Modified

**Created:**
- `src/server/db/schema/integrations.ts` - Integration table with API key hash, type enum, severity mapping, dedup window

**Modified:**
- `src/server/db/schema/alerts.ts` - Complete schema transformation: added alertSeverity/alertState enums, webhook ingestion fields, alertAuditLog table
- `src/server/db/index.ts` - Export integrations schema
- `src/server/api/routers/alert.ts` - Remove manual alert creation endpoint
- `src/app/_components/alerts-section.tsx` - Update UI for alertname, disable create tab, add info severity
- `src/app/_components/deliveries-section.tsx` - Use alertname instead of title
- `src/server/api/routers/delivery.ts` - Map alertname/labels to delivery payload

## Decisions Made

**5-level severity scale:**
- Added "info" severity level to match Grafana/Prometheus alerting standards
- Research specified 5 levels (critical/high/medium/low/info) vs original 4-level schema

**Incident key as deduplication primitive:**
- incidentKey (xxHash64 of alertname + labels) is the core dedup mechanism
- Combined with dedupWindowHours for time-bounded deduplication
- occurrenceCount tracks how many times alert fired within window

**State-based lifecycle:**
- Replaced boolean flags with explicit alertState enum (firing/acknowledged/resolved)
- Enables clear state transitions and audit trail
- Supports future workflow features (escalation, snoozing)

**Audit log design:**
- Nullable actorId allows both user actions (acknowledged_by_user) and system actions (alert_created, alert_deduplicated)
- metadata column (text/JSON) provides flexibility for action-specific context

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed TypeScript error in fingerprint utility**
- **Found during:** Task 1 (TypeScript compilation check)
- **Issue:** Record<string, string> index access could return undefined, causing type error on line 25
- **Fix:** Used proper generic type annotation for reduce accumulator
- **Files modified:** src/server/alerts/fingerprint.ts
- **Verification:** `npx tsc --noEmit` passed
- **Committed in:** 3cd9adb (separate fix commit)

**2. [Rule 1 - Bug] Added type annotation to extractGrafanaSeverity**
- **Found during:** Task 1 (TypeScript compilation check)
- **Issue:** severityValue implicitly typed as string | undefined
- **Fix:** Explicit type annotation for clarity
- **Files modified:** src/server/alerts/normalize.ts
- **Verification:** TypeScript compilation passed
- **Committed in:** 63c5ad3 (separate fix commit)

**3. [Rule 3 - Blocking] Updated existing code for schema changes**
- **Found during:** Task 2 (TypeScript compilation after schema update)
- **Issue:** Breaking schema change - removed title/body/createdById, added alertname/labels/integrationId
- **Fix:** Updated all references in UI components and API routers to use new schema
- **Files modified:** alert.ts, alerts-section.tsx, deliveries-section.tsx, delivery.ts
- **Verification:** Full TypeScript compilation passed, all schema references updated
- **Committed in:** 4679fc0 (Task 2 commit)

---

**Total deviations:** 3 auto-fixed (2 bug fixes, 1 blocking schema update)
**Impact on plan:** All auto-fixes necessary for compilation and correctness. Schema update was expected breaking change noted in plan.

## Issues Encountered

**Database migration blocked:**
- `pnpm db:push` failed with ECONNREFUSED - MySQL server not running locally
- Schema files are complete and TypeScript compiles successfully
- Migration is ready but requires running database instance to apply

**Resolution:** Schema export committed with note that migration needs to be applied when database is available. This is an environmental dependency, not a code issue.

## User Setup Required

**Database migration pending:**
When MySQL database is available, run:
```bash
pnpm db:push
```

This will:
- Create integration table
- Drop and recreate alert table (breaking schema change)
- Create alert_audit_log table
- Apply all indexes and foreign keys

**Expected data loss:** Existing alerts will be dropped as schema changed from manual creation model to webhook ingestion model. This is acceptable for development - old structure was placeholder.

## Next Phase Readiness

**Ready for next phase:**
- Integration and alert schemas complete
- API key authentication pattern established (hash + prefix)
- Deduplication primitives in place (incidentKey, occurrenceCount, dedupWindowHours)
- Audit trail mechanism established

**Blockers/Concerns:**
- Database migration must be applied before webhook ingestion can be tested
- Integration creation API needed (not in current plan but required for webhook endpoints)
- API key generation and hashing logic needed in integration creation

**Affects future plans:**
- 02-02 (webhook API): Will reference integrations table for API key validation
- 02-03 (alert processing): Will use incidentKey for deduplication, audit log for tracking
- 03-routing-policies: Will query alerts by state, severity, labels

---
*Phase: 02-alert-ingestion*
*Completed: 2026-01-27*
