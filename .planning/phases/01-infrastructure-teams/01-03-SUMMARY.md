# Phase 01 Plan 03: Teams tRPC Router Summary

**One-liner:** Complete tRPC router for team CRUD operations with full audit logging, role-based access, and business rule enforcement

---
phase: 01-infrastructure-teams
plan: 03
subsystem: api-teams
tags: [trpc, teams, audit-logging, authorization]

dependency-graph:
  requires:
    - 01-02 (team schema and database tables)
  provides:
    - api.teams.list - List non-archived teams in organization with member counts
    - api.teams.get - Get team details with full member list
    - api.teams.listMyTeams - List teams current user belongs to
    - api.teams.getMembers - Get all members of a team with user details
    - api.teams.create - Create team and add creator as admin
    - api.teams.update - Update team name/description
    - api.teams.archive - Soft delete team (isArchived = true)
    - api.teams.addMember - Add org member to team with role
    - api.teams.removeMember - Remove member from team (with admin protection)
    - api.teams.updateMemberRole - Change member's role (with admin protection)
  affects:
    - 01-04 (team UI will consume these APIs)
    - Phase 02 (schedule management needs team membership)
    - Phase 03 (policy routing will reference teams)

tech-stack:
  added: []
  patterns:
    - Drizzle transactions for atomic multi-table operations
    - Helper functions for consistent audit log creation
    - Business rule enforcement in mutation layer
    - orgGuard/orgGuardWithSubscription middleware pattern

key-files:
  created:
    - src/server/api/routers/teams.ts (546 lines)
  modified:
    - src/server/api/root.ts (added teams router registration)

decisions:
  - slug: transaction-atomicity
    choice: Use Drizzle transactions for all multi-step mutations
    context: Team creation needs team + member + audit entry; member changes need delete/update + audit entry
    rationale: Prevents partial writes on failure, maintains data consistency

  - slug: audit-helper-function
    choice: Create reusable createAuditEntry helper instead of inline audit code
    context: Six mutations all need audit logging with similar structure
    rationale: DRY principle, ensures consistent audit format, easier to maintain

  - slug: admin-protection-rules
    choice: Count admins before removal/demotion, throw BAD_REQUEST if last admin
    context: Teams must always have at least one admin
    rationale: Prevents teams from becoming unmanageable, enforced at API layer

  - slug: metadata-json-storage
    choice: Store audit metadata as JSON string in text column
    context: Different actions have different metadata shapes (role changes, name updates, etc)
    rationale: Flexible storage, can query by action type and parse relevant metadata

duration: 2.5min
completed: 2026-01-24
---

## What Was Built

Created the complete tRPC API layer for team management within organizations, implementing TEAM-01, TEAM-02, and TEAM-03 requirements from the roadmap.

**Queries (4):**
- `list` - List all non-archived teams in organization with member counts using SQL aggregation
- `get` - Get single team with full member details (names, emails)
- `listMyTeams` - List teams current user belongs to (filtered by userId in teamMembers)
- `getMembers` - Get all members of a team with user details and roles

**Mutations (6):**
- `create` - Create team, add creator as admin, log creation (transaction)
- `update` - Update name/description, log changes (transaction)
- `archive` - Soft delete via isArchived flag, log archival (transaction)
- `addMember` - Add org member to team with role, verify not duplicate, log addition (transaction)
- `removeMember` - Remove member, prevent last admin removal, log removal (transaction)
- `updateMemberRole` - Change role, prevent last admin demotion, log role change (transaction)

**Business Rules Enforced:**
- Only organization members can be added to teams (uses requireOrgMember guard)
- Users cannot be added to same team twice (unique constraint + pre-check)
- Cannot remove last admin from team (count query before delete)
- Cannot demote last admin to member (count query before update)
- All membership changes create audit log entries
- Teams can only be archived, not deleted (soft delete pattern)

**Implementation Details:**
- All mutations use Drizzle transactions for atomicity
- Helper function `createAuditEntry` ensures consistent audit logging
- Follows existing orgGuard/orgGuardWithSubscription middleware pattern
- Uses SQL aggregation for efficient member counts in list view
- Metadata stored as JSON string for flexible audit trail

## Verification Results

**TypeScript Compilation:**
✓ `pnpm typecheck` - No errors

**Build Verification:**
✓ `SKIP_ENV_VALIDATION=1 pnpm build` - Build succeeded

**Router Exports:**
✓ 10 procedures exported (4 queries + 6 mutations)

**Integration:**
✓ Teams router registered in root router at `api.teams.*`

**Code Quality:**
- All queries verify team belongs to organization before access
- All mutations use transactions for data consistency
- Error messages provide clear user feedback
- Type safety maintained throughout with Zod schemas

## Deviations from Plan

None - plan executed exactly as written.

## Decisions Made

**1. Transaction Helper Function Type**
- **Issue:** TypeScript error when passing transaction to helper function
- **Decision:** Use `Parameters<Parameters<typeof db.transaction>[0]>[0]` for transaction type
- **Rationale:** Drizzle transaction type differs from db type, this extracts the correct transaction parameter type
- **Impact:** Type-safe audit logging helper, works correctly in all transactions

**2. SQL Aggregation for Member Counts**
- **Decision:** Use `sql<number>\`count(${teamMembers.id})\`` with LEFT JOIN and GROUP BY
- **Rationale:** Single query instead of N+1 queries for member counts
- **Impact:** Better performance in list view, scales well with many teams

**3. Role Metadata in Audit Log**
- **Decision:** Include role in member_added/member_removed metadata, include old/new role in role_changed
- **Rationale:** Provides context for what changed, supports audit trail reconstruction
- **Impact:** Richer audit history for compliance and debugging

## Test Strategy

**Manual Testing Required (01-04):**
- Create team and verify creator becomes admin
- Add org members to teams with different roles
- Attempt to remove last admin (should fail)
- Attempt to demote last admin (should fail)
- Verify audit log entries created for all actions
- Archive team and verify it disappears from active lists

**Integration Testing:**
- Verify transactions roll back on error
- Test concurrent member additions to same team
- Verify org membership required before team membership
- Test team access across different organizations (isolation)

## Next Phase Readiness

**Unblocks:**
- 01-04 (Team UI) - All APIs ready for frontend consumption

**Readiness for Phase 02 (Schedules):**
- ✓ Team membership queries available for schedule assignment
- ✓ Team admin role available for schedule management permissions
- ✓ listMyTeams supports "my on-call shifts" UI

**Readiness for Phase 03 (Policies):**
- ✓ Teams can be referenced in policy routing rules
- ✓ getMembers supports notification target resolution

**No blockers or concerns.**

## Key Learnings

**1. Drizzle Transaction Types**
- Transaction callbacks receive a transaction object with different type than db
- Use `Parameters<Parameters<typeof db.transaction>[0]>[0]` to extract correct type
- Helper functions working with transactions need this type, not `typeof db`

**2. Business Rule Enforcement**
- Admin protection rules implemented via count queries before mutations
- Clear error messages guide users to correct actions (e.g., "Add another admin first")
- Enforcement at API layer ensures rules apply regardless of UI implementation

**3. Audit Log Design**
- JSON metadata provides flexibility for different action types
- Helper function ensures consistency across mutations
- Text column sufficient for metadata, no need for JSON column type yet

## Supporting Artifacts

**Commits:**
- d0ca149: feat(01-03): create teams router with CRUD operations
- 0e2c6cf: feat(01-03): integrate teams router into root router

**Files Created:**
- src/server/api/routers/teams.ts (546 lines)

**Files Modified:**
- src/server/api/root.ts (+2 lines)

---

*Plan completed: 2026-01-24*
*Duration: 2.5 minutes*
*Status: ✓ Complete*
