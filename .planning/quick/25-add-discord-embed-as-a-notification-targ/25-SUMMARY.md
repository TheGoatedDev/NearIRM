---
phase: quick-25
plan: 01
subsystem: notifications
tags: [discord, webhook, notifications, embeddings, alert-delivery]

# Dependency graph
requires:
  - phase: quick-23
    provides: Notification targets infrastructure with database schema and UI
provides:
  - Discord webhook notification target type with rich embed formatting
  - sendDiscordEmbed function with severity-colored embeds
  - Full integration across schema, API, escalation routing, and UI
affects: [alert-delivery, escalation-policies, notification-preferences]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - Discord webhook embed format with severity-based color mapping
    - Rich embed structure with fields, footer, and timestamp

key-files:
  created: []
  modified:
    - src/server/db/schema/notifications.ts
    - src/server/api/routers/target.ts
    - src/server/notifications/senders.ts
    - src/lib/notifications/channels.ts
    - src/server/notifications/send.ts
    - src/lib/policies/escalation.ts
    - src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx
    - src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx

key-decisions:
  - "Discord embeds use hex integer color codes (0xDC2626 for critical red, 0xF59E0B for amber, 0x3B82F6 for blue, 0x22C55E for green)"
  - "Discord webhook URL stored in config.webhookUrl (matches Slack pattern)"
  - "Discord targets display as '(Discord Webhook)' in targets table (similar to Slack)"

patterns-established:
  - "sendDiscordEmbed function follows same signature pattern as sendSlackWebhook and sendGenericWebhook"
  - "Discord channel routing in escalation.ts uses same switch-case pattern as other target types"

# Metrics
duration: 4min
completed: 2026-02-11
---

# Quick Task 25: Add Discord Embed as Notification Target

**Discord webhook notification target with severity-colored rich embeds, full integration across schema, API, escalation routing, and UI**

## Performance

- **Duration:** 4 minutes
- **Started:** 2026-02-11T15:48:20Z
- **Completed:** 2026-02-11T15:52:33Z
- **Tasks:** 2
- **Files modified:** 8

## Accomplishments
- Discord target type added to database schema enum and tRPC validation
- sendDiscordEmbed function sends rich embeds with severity-based color coding, structured fields, and footer
- Discord fully integrated into notification dispatch, escalation routing, and UI
- Users can create Discord targets in the UI with webhook URL input
- Discord targets appear in targets table with correct type badge and destination label

## Task Commits

Each task was committed atomically:

1. **Task 1: Add Discord target type to schema, validation, channels, and sender** - `b7561ac` (feat)
2. **Task 2: Wire Discord into notification dispatch, escalation routing, and UI** - `1e6f71b` (feat)

## Files Created/Modified
- `src/server/db/schema/notifications.ts` - Added "discord" to notification target type enum
- `src/server/api/routers/target.ts` - Added discord validation schema with webhookUrl field
- `src/server/notifications/senders.ts` - Added sendDiscordEmbed function with rich embed formatting
- `src/lib/notifications/channels.ts` - Added "discord" to ALL_TARGET_CHANNELS enabled channels list
- `src/server/notifications/send.ts` - Added discord case in notification dispatcher to call sendDiscordEmbed
- `src/lib/policies/escalation.ts` - Added discord case in resolveEscalationTarget to resolve webhook URL
- `src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx` - Added Discord type option, webhook URL input, and submit handler
- `src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx` - Added discord to TargetListItem type and destination display logic

## Decisions Made
- Discord embeds use hex integer color codes for severity (critical=0xDC2626 red, high/warning=0xF59E0B amber, medium=0x3B82F6 blue, low/info=0x22C55E green, default=0x6B7280 gray)
- Discord webhook URL stored in `config.webhookUrl` to match Slack pattern for consistency
- Discord targets display as "(Discord Webhook)" in targets table for privacy (similar to Slack)
- Embed structure includes title, description, color, fields (Severity and Alert ID inline), timestamp, and footer ("NEAR IRM")

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Updated TargetListItem type to include discord**
- **Found during:** Task 1 (TypeScript type checking)
- **Issue:** TargetListItem type union in target-columns.tsx did not include "discord", causing TypeScript error when DB schema returned discord targets
- **Fix:** Added "discord" to TargetListItem.type union type
- **Files modified:** src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
- **Verification:** `pnpm typecheck` passed after fix
- **Committed in:** b7561ac (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 blocking type error)
**Impact on plan:** Auto-fix was necessary to unblock TypeScript compilation. No scope creep.

## Issues Encountered
None - plan executed smoothly with one blocking type error resolved via Rule 3.

## User Setup Required
None - no external service configuration required. Users provide their own Discord webhook URLs when creating targets.

**Database migration note:** The `discord` value has been added to the notification_target type enum in the schema. Run `pnpm db:push` to sync the schema to the database before creating Discord targets.

## Next Phase Readiness
- Discord notification target type is fully functional and tested via build verification
- Ready for user creation of Discord targets via UI
- Discord targets will work seamlessly in escalation policies alongside other target types
- No blockers or concerns

---
*Phase: quick-25*
*Completed: 2026-02-11*

## Self-Check: PASSED

All claims verified:
- 8 modified files exist
- 2 commits exist (b7561ac, 1e6f71b)
- sendDiscordEmbed function exists in senders.ts
- Discord integration complete across all layers
