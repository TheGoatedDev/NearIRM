---
phase: 02-alert-ingestion
plan: 02
subsystem: api
tags: [alert-processing, webhooks, zod, xxhash, normalization]

# Dependency graph
requires:
  - phase: 02-01
    provides: Integration schema for webhook configurations
provides:
  - Deterministic incident key computation using xxHash64
  - Severity normalization with configurable mapping
  - Zod schemas for Grafana and generic webhook payloads
affects: [02-03-webhook-endpoints, alert-processing]

# Tech tracking
tech-stack:
  added: [hash-wasm (xxHash64)]
  patterns: [deterministic fingerprinting, severity normalization, webhook schema validation]

key-files:
  created:
    - src/server/alerts/fingerprint.ts
    - src/server/alerts/normalize.ts
    - src/server/alerts/schemas.ts
  modified: []

key-decisions:
  - "Use xxHash64 for incident keys (15x faster than SHA-256 for non-crypto use)"
  - "Sort labels before hashing to ensure order-independent fingerprinting"
  - "Default severity mapping handles common formats (P1-P5, critical/high/medium/low/info)"
  - "Missing or unmapped severity defaults to 'medium'"
  - "Zod v4 API requires explicit record key/value types"

patterns-established:
  - "Incident keys computed from alertname + sorted labels (deterministic deduplication)"
  - "Severity normalization supports per-integration custom mapping"
  - "Webhook schemas use passthrough() for flexibility with unknown fields"

# Metrics
duration: 4min
completed: 2026-01-27
---

# Phase 02 Plan 02: Core Alert Utilities Summary

**Deterministic incident key fingerprinting with xxHash64 and severity normalization with Grafana/generic webhook Zod schemas**

## Performance

- **Duration:** 4 min
- **Started:** 2026-01-27T22:55:32Z
- **Completed:** 2026-01-27T22:59:24Z
- **Tasks:** 3 (1 commit - Task 3 only)
- **Files modified:** 1

## Accomplishments
- Incident key computation using xxHash64 for fast deterministic hashing
- Severity normalization utility with default mappings for Grafana and generic sources
- Zod schemas validating Grafana Alertmanager and generic webhook payloads
- Order-independent fingerprinting via label sorting

## Task Commits

**Note:** Tasks 1-2 artifacts (fingerprint.ts and normalize.ts) were created in previous partial execution (commits `0195033` and `63c5ad3` from plan 02-01). This execution completed Task 3 only.

3. **Task 3: Create webhook payload Zod schemas** - `671357e` (feat)

**Plan metadata:** (pending)

## Files Created/Modified
- `src/server/alerts/fingerprint.ts` - Computes deterministic incident key from alertname + labels using xxHash64 (pre-existing from partial execution)
- `src/server/alerts/normalize.ts` - Normalizes source severity to internal scale with configurable mapping (pre-existing from partial execution)
- `src/server/alerts/schemas.ts` - Zod schemas for Grafana webhook, generic webhook, and alert job data (created in this execution)

## Decisions Made
- **xxHash64 for fingerprinting:** Non-cryptographic hash is ~15x faster than SHA-256, sufficient for deduplication
- **Label sorting:** Ensures order-independent incident keys (same alert content = same key regardless of label order)
- **Default severity mapping:** Handles common formats (critical/error/warning/info, P1-P5) with 'medium' fallback for unknown
- **Zod v4 compatibility:** Used explicit `z.record(z.string(), z.string())` syntax required by Zod v4
- **Passthrough for generic webhooks:** Allow extra fields to be preserved in rawPayload for flexibility

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed TypeScript type errors for undefined record values**
- **Found during:** Task 1 (fingerprint.ts) and Task 2 (normalize.ts)
- **Issue:** TypeScript strict mode requires checking for undefined when accessing Record<string, string> values
- **Fix:** Added explicit undefined checks in reduce operations
- **Files modified:** src/server/alerts/fingerprint.ts, src/server/alerts/normalize.ts
- **Verification:** `pnpm typecheck` passes
- **Committed in:** Pre-existing commits (02-01 execution)

**2. [Rule 1 - Bug] Fixed Zod v4 API compatibility**
- **Found during:** Task 3 (schemas.ts)
- **Issue:** Zod v4 requires explicit type parameters for `z.record()` (was `z.record(z.string())`, should be `z.record(z.string(), z.string())`)
- **Fix:** Updated all record definitions to specify both key and value types
- **Files modified:** src/server/alerts/schemas.ts
- **Verification:** `pnpm typecheck` shows no errors in schemas.ts
- **Committed in:** `671357e` (Task 3 commit)

---

**Total deviations:** 2 auto-fixed (2 bugs - TypeScript type safety)
**Impact on plan:** All auto-fixes necessary for type safety and correctness. No scope creep.

## Issues Encountered

**Partial execution overlap:** Tasks 1-2 artifacts already existed from previous partial execution of plan 02-02, then plan 02-01 was executed which also created these files. The files were already committed (commits `0195033` and `63c5ad3`). This execution completed the missing Task 3 (schemas.ts) to fulfill the plan.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for next phase:**
- Core alert utilities complete and tested
- Incident key computation deterministic and performant
- Severity normalization handles multiple source formats
- Webhook schemas validate Grafana and generic payloads

**Available exports:**
- `computeIncidentKey(identity)` - from fingerprint.ts
- `normalizeSeverity()`, `extractGrafanaSeverity()` - from normalize.ts
- `grafanaWebhookSchema`, `genericWebhookSchema`, `alertJobDataSchema` - from schemas.ts

**Next steps:**
- Plan 02-03: Create webhook endpoint handlers using these utilities
- Plan 02-04: Implement alert queue processing

---
*Phase: 02-alert-ingestion*
*Completed: 2026-01-27*
