# Database Schema

**Created:** 2026-01-29
**Last Updated:** 2026-01-29

<overview>
## Overview

Database Schema defines all data models using Drizzle ORM with MySQL, covering auth, alerts, policies, schedules, teams, and notifications. The schema uses relational design with proper foreign keys and indexes.

</overview>

<current_state>
## Current State

- **ORM**: Drizzle ORM with MySQL2 driver
- **Schema Files**: 9 domain-separated files
  - `better-auth.ts` - User, organization, session, subscription (Better-Auth managed)
  - `alerts.ts` - Alerts, audit log
  - `integrations.ts` - Webhook integrations, API keys
  - `notifications.ts` - Notification delivery tracking
  - `policies.ts` - Notification policies, escalation steps, suppressions
  - `preferences.ts` - User notification preferences, WhatsApp verification
  - `schedules.ts` - Schedules, layers, layer teams, overrides
  - `teams.ts` - Teams, team members, team audit log
  - `tokens.ts` - Acknowledgment tokens
- **Connection**: Pooled MySQL connection, cached in development for HMR

</current_state>

<rules>
## Rules/Conventions

- **Primary Keys**: Use `cuid2` for all IDs (createId from @paralleldrive/cuid2)
- **Timestamps**: Use `timestamp({ fsp: 3 })` for millisecond precision
- **Archive Pattern**: Use `isArchived` boolean instead of soft delete
- **Cascade Deletes**: Apply to org-scoped data (alerts, teams, schedules)
- **No Cascade on Audit**: Preserve audit trail even if referenced entities deleted
- **Inline Enums**: Define mysqlEnum inline to avoid Drizzle column name collision
- **Unique Constraints**: Enforce at database level, not just application
- **Relations**: Define bidirectional relations for query builder support
- **Indexes**: Add indexes for common query patterns (orgId, status, timestamps)

</rules>

<related_files>
## Related Files

### Entry Point
- `src/server/db/index.ts` - Database connection and schema export

### Schema Files
- `src/server/db/schema/better-auth.ts` - User, organization, member, session, subscription
- `src/server/db/schema/alerts.ts` - alerts, alertAuditLog
- `src/server/db/schema/integrations.ts` - integrations, integrationApiKeys
- `src/server/db/schema/notifications.ts` - notificationDelivery, notificationTargets
- `src/server/db/schema/policies.ts` - notificationPolicies, policyEscalationSteps, alertEscalations, suppressionWindows
- `src/server/db/schema/preferences.ts` - userNotificationPreferences, whatsappVerificationCodes
- `src/server/db/schema/schedules.ts` - schedules, scheduleLayers, scheduleLayerTeams, scheduleOverrides
- `src/server/db/schema/teams.ts` - teams, teamMembers, teamAuditLog
- `src/server/db/schema/tokens.ts` - acknowledgmentTokens

### Migrations
- `drizzle/` - Migration files

</related_files>
