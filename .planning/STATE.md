# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-01-24)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 2 - Alert Ingestion

## Current Position

Phase: 2 of 5 (Alert Ingestion)
Plan: 5 of 6
Status: In progress
Last activity: 2026-01-27 — Completed 02-05-PLAN.md (Integrations API)

Progress: [████░░░░░░] 36% (1 of 5 phases complete, 5/6 plans in phase 2)

## Performance Metrics

**Velocity:**
- Total plans completed: 9
- Average duration: 3.1min
- Total execution time: 28min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-infrastructure-teams | 4/4 | 12min | 3min |
| 02-alert-ingestion | 5/6 | 16min | 3.2min |

**Recent Trend:**
- Last 5 plans: 02-01 (5min), 02-03 (2min), 02-04 (2.6min), 02-05 (3min)
- Trend: Consistent velocity, maintaining 2-5 min per plan range

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Phase 1: Simple weekly rotations only (Reduces schedule complexity, covers 80% use case)
- Phase 1: Standard vs Important notification tiers (User controls urgency without per-alert configuration)
- Phase 1: Policy-based routing over direct assignment (Enables automation and reduces manual intervention)
- Phase 1: No SMS in v1 (Carrier integration complexity, other channels sufficient)
- 01-01: Dual Redis connections for queues vs workers (Different retry requirements)
- 01-01: 5 retry attempts with exponential backoff (Balance reliability with failure visibility)
- 01-01: Keep completed jobs 1 hour, failed jobs indefinitely (Debugging vs storage tradeoff)
- 01-02: No cascade delete on audit log foreign keys - preserve audit trail even if users deleted
- 01-02: Archive pattern via isArchived boolean instead of soft delete
- 01-02: Unique constraint enforced at database level for team membership
- 01-03: Drizzle transactions for atomic multi-table operations (team + member + audit)
- 01-03: Helper function pattern for consistent audit log creation
- 01-03: Admin protection via count queries before removal/demotion
- 02-02: xxHash64 for incident keys (15x faster than SHA-256 for non-crypto use)
- 02-02: Sort labels before hashing to ensure order-independent fingerprinting
- 02-02: Default severity mapping handles common formats (P1-P5, critical/high/medium/low/info)
- 02-02: Missing or unmapped severity defaults to 'medium'
- 02-01: 5-level severity scale (critical/high/medium/low/info) matches Grafana/Prometheus standards
- 02-01: Incident key (xxHash64) + dedupWindowHours as deduplication primitives
- 02-01: State-based alert lifecycle (firing → acknowledged → resolved) instead of boolean flags
- 02-01: Audit log with nullable actorId supports both user and system actions
- 02-03: 1s base retry for alert queue (faster than notification queue) due to time sensitivity
- 02-03: 3 attempts for alert processing (vs 5 for notifications) for faster failure visibility
- 02-03: Grafana alerts processed individually even when sent as array
- 02-03: Resolved status updates existing alerts even when deduplicated
- 02-04: HMAC-SHA256 for API key hashing prevents rainbow table attacks
- 02-04: Timing-safe comparison prevents timing attacks on key verification
- 02-04: Integration type validated at endpoint level (prevents wrong webhook URL usage)
- 02-04: 202 Accepted pattern returns immediately after enqueueing (no sync DB work)
- 02-04: API_KEY_SECRET falls back to BETTER_AUTH_SECRET if not set
- 02-05: orgGuard pattern for organization scoping (consistent with teams router)
- 02-05: API key returned only on create/regenerateKey for security (never retrievable)
- 02-05: Subscription enforcement on write operations (monetization at API layer)

### Pending Todos

None yet.

### Blockers/Concerns

**Infrastructure Decision:**
- Research recommends PostgreSQL + Graphile Worker, but PROJECT.md constraint is "stay on MySQL"
- Proceeding with MySQL + Redis + BullMQ per user's explicit technical constraint
- WhatsApp API integration needs research (Business API vs personal WhatsApp)

**Database Setup:**
- MySQL server not running locally - migration ready but not applied
- Schema files complete and TypeScript compiles successfully
- Run `pnpm db:push` when database available to apply 02-01 schema changes

## Session Continuity

Last session: 2026-01-27
Stopped at: Completed 02-05-PLAN.md (Integrations API)
Resume file: None

Config:
{
  "mode": "yolo",
  "depth": "standard",
  "parallelization": true,
  "commit_docs": true,
  "model_profile": "balanced",
  "workflow": {
    "research": true,
    "plan_check": true,
    "verifier": true
  }
}
