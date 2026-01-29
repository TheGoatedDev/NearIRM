---
phase: 04-notification-policies
plan: 01
subsystem: database
tags: [drizzle, mysql, schema, policies, escalation, suppression]

# Dependency graph
requires:
  - phase: 03-schedules-user-preferences
    provides: schedules, user preferences schema
  - phase: 02-alert-ingestion
    provides: alerts table
  - phase: 01-infrastructure-teams
    provides: teams table
provides:
  - notificationPolicies table with position-based routing rules
  - policyEscalationSteps table for multi-step escalation
  - alertEscalations table for tracking escalation state
  - suppressionWindows table for maintenance periods
  - MatchingRules interface for policy criteria
affects: [routing-engine, api-policies, escalation-worker]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "JSON column for matching rules with TypeScript type"
    - "Position-based ordering for policy priority"
    - "Nullable target FKs for flexible routing"

key-files:
  created:
    - src/server/db/schema/policies.ts
  modified:
    - src/server/db/index.ts

key-decisions:
  - "JSON matching rules with severity, source, and label matchers"
  - "Three target types: team, schedule, user (nullable FKs)"
  - "No cascade delete on alertEscalations->policy to preserve history"
  - "Position integer for policy priority (lower = higher priority)"

patterns-established:
  - "Escalation steps store timeout and notification tier per step"
  - "Alert escalations track current step and acknowledgment state"
  - "Suppression windows use UTC timestamps with org scoping"

# Metrics
duration: 2min
completed: 2026-01-29
---

# Phase 4 Plan 1: Notification Policies Schema Summary

**Four tables for policy-based routing with escalation steps, alert tracking, and maintenance windows**

## Performance

- **Duration:** 2 min
- **Started:** 2026-01-29T12:11:32Z
- **Completed:** 2026-01-29T12:13:25Z
- **Tasks:** 3
- **Files modified:** 2

## Accomplishments
- Database schema for notification policies with position-based priority
- Escalation steps with flexible target routing (team/schedule/user)
- Alert escalation tracking with acknowledgment state
- Suppression windows for maintenance periods

## Task Commits

Each task was committed atomically:

1. **Task 1: Create notification policies and escalation steps schema** - `9448de6` (feat)
2. **Task 2 & 3: Export policy schema and push to database** - `eda8858` (feat)

**Note:** Tasks 2 and 3 were combined since Task 2 (adding relations) was completed inline with Task 1, and Task 3 was purely the export and db:push operation.

## Files Created/Modified
- `src/server/db/schema/policies.ts` - Four tables: notificationPolicies, policyEscalationSteps, alertEscalations, suppressionWindows
- `src/server/db/index.ts` - Added policiesSchema import and export

## Decisions Made

1. **JSON matching rules** - Used json column with TypeScript type for flexibility in matching criteria (severity, sources, labels)
2. **Position-based priority** - Integer position field for policy ordering (lower = higher priority)
3. **Nullable target FKs** - Three optional target columns (team/schedule/user) with targetType enum to indicate which is active
4. **Preserve escalation history** - alertEscalations -> notificationPolicies FK without cascade delete to maintain audit trail even if policy deleted
5. **UTC timestamps for suppression** - Suppression windows stored in UTC for consistent timezone handling

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - schema followed established patterns from existing tables and compiled cleanly.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Schema is ready for:
- **Routing engine** to query policies and match alerts
- **Escalation worker** to process timeouts and advance steps
- **Policies API** to manage CRUD operations
- **Suppression checks** during alert processing

Tables created successfully in MySQL with proper indexes for:
- Policy lookup by organization and position
- Escalation step queries by policy
- Alert escalation tracking by alert, status, and policy
- Suppression window time range queries

---
*Phase: 04-notification-policies*
*Completed: 2026-01-29*
