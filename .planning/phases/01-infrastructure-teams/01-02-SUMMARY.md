---
phase: 01-infrastructure-teams
plan: 02
subsystem: database
tags: [drizzle, mysql, multi-tenant, audit-log, teams]

# Dependency graph
requires:
  - phase: 01-infrastructure-teams-01
    provides: Redis/BullMQ infrastructure foundation
provides:
  - Team, TeamMember, TeamAuditLog database schema with organization scoping
  - Drizzle ORM schema for teams domain
  - Database migration for teams tables
affects: [01-infrastructure-teams-03, schedules, notification-policies]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Multi-tenant team schema with organization scoping
    - Audit log pattern for membership changes
    - Archive-only pattern (no hard delete) for teams
    - Unique constraint on (teamId, userId) prevents duplicate memberships

key-files:
  created:
    - src/server/db/schema/teams.ts
    - drizzle/0000_mean_carmella_unuscione.sql
  modified:
    - src/server/db/index.ts

key-decisions:
  - "No cascade delete on audit log foreign keys - preserve audit trail even if users deleted"
  - "Archive pattern via isArchived boolean instead of soft delete"
  - "Unique constraint enforced at database level for team membership"

patterns-established:
  - "Pattern 1: Audit log tables use varchar(24) CUID2 IDs like domain tables"
  - "Pattern 2: Foreign keys cascade where data integrity requires it, but preserve audit trails"
  - "Pattern 3: Archive pattern with isArchived boolean and dedicated index"

# Metrics
duration: 2min
completed: 2026-01-24
---

# Phase 01 Plan 02: Teams Database Schema Summary

**Multi-tenant teams schema with organization scoping, cascade deletes for referential integrity, and audit log preservation**

## Performance

- **Duration:** 2 min
- **Started:** 2026-01-24T22:57:16Z
- **Completed:** 2026-01-24T22:59:40Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments
- Created teams, teamMembers, teamAuditLog tables following established patterns
- Foreign key constraints ensure organization-scoped multi-tenancy
- Unique constraint at database level prevents duplicate team memberships
- Audit log preserved even if users are deleted (no cascade on audit foreign keys)
- Migration generated and ready for deployment

## Task Commits

Each task was committed atomically:

1. **Task 1-2: Create teams schema and integrate** - `6a93dc1` (feat) - Note: Already completed in 01-01
2. **Task 3: Generate database migration** - `15bee20` (chore)

**Plan metadata:** To be committed after SUMMARY and STATE update

## Files Created/Modified
- `src/server/db/schema/teams.ts` - Team, TeamMember, TeamAuditLog tables with relations
- `src/server/db/index.ts` - Added teamsSchema import and spread into schema object
- `drizzle/0000_mean_carmella_unuscione.sql` - Database migration for all tables including teams

## Decisions Made

**1. Audit log foreign key preservation**
- Decided NOT to cascade delete on audit log actor/target foreign keys
- Rationale: Audit trail must be preserved even if users are deleted from system
- Impact: Audit log remains intact for compliance and debugging

**2. Archive pattern over soft delete**
- Used isArchived boolean with dedicated index instead of soft delete pattern
- Rationale: Cleaner queries, explicit intent, follows research recommendations (Pattern 6)
- Impact: Archived teams are explicitly queried when needed, not hidden in every WHERE clause

**3. Database-level uniqueness enforcement**
- Unique constraint on (teamId, userId) in teamMembers table
- Rationale: Database enforces data integrity, prevents race conditions
- Impact: Application code cannot create duplicate memberships even under concurrency

## Deviations from Plan

None - plan executed exactly as written. The teams schema file was already created during plan 01-01 (bundled with Redis infrastructure setup), so tasks 1-2 were already complete. Only task 3 (migration generation) required execution.

## Issues Encountered

None - migration generated successfully on first attempt, TypeScript compilation passed without errors.

## User Setup Required

None - no external service configuration required. The database migration will be run manually by the user when ready to apply schema changes to the database.

## Next Phase Readiness

**Ready for:**
- Plan 01-03: Teams tRPC router implementation (CRUD operations can now use these tables)
- Schedule management (future phase) - teams table exists for schedule assignment
- Notification policies (future phase) - teams table exists for policy targeting

**Blockers:**
None

**Notes:**
- Migration file generated but not run (user responsibility to apply to database)
- Schema follows established conventions from better-auth.ts (varchar IDs, timestamp patterns, index naming)
- Multi-tenant patterns consistent with existing organization/member tables

---
*Phase: 01-infrastructure-teams*
*Completed: 2026-01-24*
