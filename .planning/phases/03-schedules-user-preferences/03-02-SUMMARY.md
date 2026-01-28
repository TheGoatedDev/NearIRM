---
phase: 03-schedules-user-preferences
plan: 02
subsystem: database
tags: [drizzle, mysql, notification-preferences, whatsapp]

# Dependency graph
requires:
  - phase: 01-infrastructure-teams
    provides: Database setup with Drizzle ORM and user/organization tables
provides:
  - User notification preferences table with organization + user scoping
  - Per-severity notification channel configuration (standard, important, critical)
  - WhatsApp phone number storage in E.164 format with verification flag
affects: [04-notification-routing, 05-delivery]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Per-severity channel preferences pattern (standard/important/critical tiers)"
    - "Inline enum definitions for multiple columns of same type"

key-files:
  created:
    - src/server/db/schema/preferences.ts
  modified:
    - src/server/db/index.ts

key-decisions:
  - "Separate enum columns per severity tier to allow different channels"
  - "Inline enum definitions to avoid Drizzle ORM column name collision"
  - "WhatsApp phone in E.164 format (varchar 20) for international compatibility"
  - "Default channel is 'push' for all tiers (safe fallback)"

patterns-established:
  - "Inline mysqlEnum() calls per column avoid Drizzle reusing same column name"
  - "Unique constraint on (userId, organizationId) enforces one preference per user per org"

# Metrics
duration: 5min
completed: 2026-01-28
---

# Phase 03 Plan 02: User Notification Preferences Summary

**User notification preferences with per-severity channel selection (push, WhatsApp message, WhatsApp call) and E.164 phone storage**

## Performance

- **Duration:** 5 minutes 8 seconds
- **Started:** 2026-01-28T22:16:59Z
- **Completed:** 2026-01-28T22:22:07Z
- **Tasks:** 3
- **Files modified:** 4

## Accomplishments
- Created preferences schema with three separate channel columns (standardChannel, importantChannel, criticalChannel)
- Each severity tier can use different notification channel (push, whatsapp_message, whatsapp_call)
- WhatsApp phone number stored in E.164 format with verification flag
- Unique constraint ensures one preference record per user per organization

## Task Commits

Each task was committed atomically:

1. **Task 1: Create preferences schema file** - `ce566ad` (feat)
   - Follow-up fix: `31e9775` (fix - separate enum columns)
2. **Task 2: Integrate schema into main export** - `3c162e4` (feat)
3. **Task 3: Generate combined migration** - `8ae60ce` (feat - committed by Plan 01)

**Additional commits:**
- `e4f8d66` (fix) - Drizzle query syntax bug in test-webhook script

## Files Created/Modified
- `src/server/db/schema/preferences.ts` - UserNotificationPreferences table with notificationChannel enum
- `src/server/db/index.ts` - Integrated preferences schema into main export
- `drizzle/0000_silky_grey_gargoyle.sql` - Migration with preferences table (three channel columns)
- `scripts/test-webhook.ts` - Fixed incorrect where clause syntax (deviation)

## Decisions Made

**1. Separate enum columns per severity tier**
- Initially tried reusing same enum reference for three columns
- Drizzle ORM collapsed them into single column in migration
- Solution: Inline enum definition for each column with unique name
- Enables independent channel selection per severity (standard/important/critical)

**2. WhatsApp phone in E.164 format**
- varchar(20) accommodates international format: "+1234567890"
- Verification flag tracks whether phone number has been confirmed
- Future plan will implement verification flow

**3. Default to 'push' for all tiers**
- Safe fallback when user hasn't configured preferences
- Push notifications work without external setup
- WhatsApp requires phone number and verification

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed Drizzle query syntax in test-webhook script**
- **Found during:** Task 1 typecheck verification
- **Issue:** Incorrect where clause syntax using arrow function form (not valid for update queries)
- **Fix:** Changed to `eq(integrations.id, existing.id)` form, added eq import
- **Files modified:** scripts/test-webhook.ts
- **Verification:** pnpm typecheck passes
- **Committed in:** e4f8d66

**2. [Rule 1 - Bug] Fixed enum column collision in Drizzle schema**
- **Found during:** Task 3 migration generation
- **Issue:** Reusing same enum reference for three columns caused Drizzle to generate single column
- **Fix:** Used inline `mysqlEnum()` definitions with unique column names for each tier
- **Files modified:** src/server/db/schema/preferences.ts
- **Verification:** Migration shows three separate columns (standard_channel, important_channel, critical_channel)
- **Committed in:** 31e9775

**3. [Rule 1 - Bug] Fixed WhatsApp SDK template property syntax**
- **Found during:** Task 3 typecheck verification
- **Issue:** Linter incorrectly changed `template:` to `[MessageType.Template]:` (computed property)
- **Fix:** Corrected to use `template:` property name as expected by SDK
- **Files modified:** src/lib/whatsapp/send-message.ts (from Plan 03-03)
- **Verification:** pnpm typecheck passes
- **Note:** File was already committed by Plan 03-03, bug discovered during this plan's typecheck

---

**Total deviations:** 3 auto-fixed (3 bugs)
**Impact on plan:** All fixes necessary for correctness. Enum column fix discovered through migration review prevented incorrect schema deployment.

## Issues Encountered

**Migration coordination with Plan 01:**
- Plan 01 (schedules) and Plan 02 (preferences) both modify database schema
- Plan 01 ran db:generate which included preferences schema
- Migration file already contained both schemas when Task 3 executed
- Verified migration correctness by inspecting SQL (three channel columns present)
- No issue - plans coordinated correctly through shared migration file

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

**Ready for next phase:**
- User notification preferences table exists and is correctly structured
- Foreign keys to user and organization with cascade delete
- Unique constraint prevents duplicate preferences
- WhatsApp phone storage ready for verification flow (future plan)

**For notification routing:**
- Preferences query: `getUserPreferences(userId, organizationId)`
- Channel selection based on alert severity tier
- Graceful fallback to 'push' when preferences not configured

**No blockers.**

---
*Phase: 03-schedules-user-preferences*
*Plan: 02*
*Completed: 2026-01-28*
