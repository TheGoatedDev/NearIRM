# Team Management

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Team Management handles teams and members within organizations with role-based access, audit logging, and archive pattern. Teams are the primary unit for on-call rotation and notification targeting.

</overview>

<current_state>
## Current State

- **Organization Scoping**: All teams belong to an organization
- **Member Roles**: "admin" or "member" (stored as varchar for flexibility)
- **Uniqueness**: Unique constraint on (teamId, userId) prevents duplicate membership
- **Archive Pattern**: Use isArchived boolean instead of hard delete
- **Audit Logging**: All team actions logged with actor, target user, and metadata
- **Added By**: Track who added each member for accountability

</current_state>

<rules>
## Rules/Conventions

- **Admin Protection**: Query admin count before removal/demotion to prevent orphaned teams
- **Atomic Operations**: Use Drizzle transactions for team + member + audit log operations
- **Audit Helper**: Use consistent helper function for audit log creation
- **Unique Constraint**: Enforce membership uniqueness at database level (not just application)
- **No Cascade on Audit FKs**: Preserve audit trail even if user accounts deleted
- **Archive Over Delete**: Never hard delete teams - archive instead to preserve references

</rules>

<related_files>
## Related Files

### Schema
- `src/server/db/schema/teams.ts` - teams, teamMembers, teamAuditLog tables with relations

### API
- `src/server/api/routers/teams.ts` - Team CRUD and member management

</related_files>
