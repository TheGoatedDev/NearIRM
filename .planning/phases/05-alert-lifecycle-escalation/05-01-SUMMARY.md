---
phase: 05-alert-lifecycle-escalation
plan: 01
subsystem: database
tags: [drizzle, mysql, schema, bullmq, tokens, acknowledgment, notifications]

# Dependency graph
requires:
  - phase: 04-notification-policies
    provides: notification policies, alertEscalations table, escalation queue
provides:
  - acknowledgment_tokens table with secure token hash storage
  - notification_delivery table with channel-specific status tracking
  - Policy-level lifecycle configuration (autoResolveTimeoutMinutes, reAckBehavior)
  - Resolution queue for auto-resolve delayed jobs
affects: [05-02, 05-03, 05-04, acknowledgment-flow, resolution-logic, delivery-tracking]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Secure token storage with HMAC-SHA256 hash instead of plaintext"
    - "Channel-specific delivery status lifecycle (pending→sending→sent→delivered→read)"
    - "Policy-level lifecycle timeout configuration with organization defaults"

key-files:
  created:
    - src/server/db/schema/tokens.ts
  modified:
    - src/server/db/schema/notifications.ts
    - src/server/db/schema/policies.ts
    - src/server/queue/queues.ts
    - src/server/db/index.ts

key-decisions:
  - "Store tokenHash (HMAC-SHA256) instead of plaintext tokens for security"
  - "Track usedAt timestamp to prevent token reuse"
  - "Inline enum definition for reAckBehavior to avoid Drizzle column name collision (per 03-02 decision)"
  - "Null autoResolveTimeoutMinutes defaults to organization-wide 60-minute timeout"

patterns-established:
  - "Token hash storage: Store HMAC-SHA256 hash with tokenHash field (64 chars), never plaintext"
  - "Delivery lifecycle: pending→sending→sent→delivered→read with channel-specific capabilities"
  - "Policy overrides: Null values use organization defaults (60min auto-resolve, keep_acknowledged behavior)"

# Metrics
duration: 3min
completed: 2026-01-29
---

# Phase 5 Plan 1: Schema Extensions Summary

**Acknowledgment tokens with secure hash storage, notification delivery tracking with channel-specific status, and policy-level lifecycle configuration**

## Performance

- **Duration:** 3 min
- **Started:** 2026-01-29T18:53:44Z
- **Completed:** 2026-01-29T18:56:45Z
- **Tasks:** 3
- **Files modified:** 5

## Accomplishments
- Created acknowledgment_tokens table with HMAC-SHA256 hash storage and 24-hour expiry
- Added notification_delivery table tracking sent/delivered/read status per channel
- Extended notification policies with autoResolveTimeoutMinutes and reAckBehavior configuration
- Added resolutionQueue for scheduling auto-resolution delayed jobs

## Task Commits

Each task was committed atomically:

1. **Task 1: Create acknowledgment tokens schema** - `af33d75` (feat)
2. **Task 2: Extend notification delivery schema** - `1a772ea` (feat)
3. **Task 3: Extend policies schema and add resolution queue** - `50738c5` (feat)

## Files Created/Modified
- `src/server/db/schema/tokens.ts` - Acknowledgment tokens with secure hash storage, expiry, and consumption tracking
- `src/server/db/schema/notifications.ts` - Added notification_delivery table with channel-specific status lifecycle
- `src/server/db/schema/policies.ts` - Extended notificationPolicies with autoResolveTimeoutMinutes and reAckBehavior enum
- `src/server/queue/queues.ts` - Added resolutionQueue for auto-resolve delayed job scheduling
- `src/server/db/index.ts` - Added tokens schema to barrel exports

## Decisions Made

**1. Secure token storage with hash-only persistence**
- Store HMAC-SHA256 hash (64-char hex) instead of plaintext tokens
- Follows existing pattern from src/server/alerts/auth.ts for API key hashing
- Prevents token theft from database breach

**2. Token consumption tracking with usedAt timestamp**
- Added usedAt field (nullable) to prevent token reuse
- Mark as used on successful acknowledgment
- Validation checks usedAt is null before accepting token

**3. Inline enum definition for reAckBehavior**
- Used inline `mysqlEnum()` definition per 03-02 decision
- Avoids Drizzle ORM column name collision bug with exported enums
- Pattern: `const enumName = mysqlEnum("db_name", [...])` inside file

**4. Nullable autoResolveTimeoutMinutes for organization defaults**
- Null value signals "use organization default" (60 minutes per RESEARCH.md)
- Policy can override with specific timeout value
- Simplifies configuration - most policies use default

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - schema changes applied cleanly, all type checks passed.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Schema layer complete for alert lifecycle management. Ready for:
- Phase 5 Plan 2: Acknowledgment token generation and validation logic
- Phase 5 Plan 3: Acknowledgment flow implementation
- Phase 5 Plan 4: Auto-resolution and external resolution handlers
- Phase 5 Plan 5: Delivery tracking and status webhook receivers

**Key tables available:**
- `acknowledgment_tokens` - 24-hour tokens with secure hash storage
- `notification_delivery` - Channel-specific delivery status tracking
- `notification_policy.autoResolveTimeoutMinutes` - Policy-level timeout configuration
- `notification_policy.reAckBehavior` - Re-acknowledgment behavior control

**BullMQ infrastructure:**
- `resolutionQueue` - Delayed job queue for auto-resolution scheduling

---
*Phase: 05-alert-lifecycle-escalation*
*Completed: 2026-01-29*
