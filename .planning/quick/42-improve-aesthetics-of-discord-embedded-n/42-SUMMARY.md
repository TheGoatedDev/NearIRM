---
phase: quick-42
plan: "01"
subsystem: notifications
tags: [discord, notifications, ux]
dependency-graph:
  requires: [alert-system, notification-targets, org-management]
  provides: [enhanced-discord-embeds]
  affects: [notification-delivery]
tech-stack:
  added: []
  patterns: [discord-webhook-embeds, emoji-visual-indicators]
key-files:
  created: []
  modified:
    - src/server/notifications/senders.ts
    - src/server/notifications/send.ts
    - src/server/api/routers/target.ts
decisions:
  - "Used separate DiscordEmbedPayload interface instead of modifying shared WebhookPayload type to avoid breaking other channel senders"
  - "Fetch organization name only in Discord case to avoid extra DB queries for other channels"
  - "Limited labels display to first 5 entries to prevent embed overflow"
  - "Truncated alert ID to 8 chars with backtick formatting for readability"
  - "Added emoji severity indicators: 🔴 critical, 🟠 high/warning, 🔵 medium, 🟢 low/info, ⚪ default"
metrics:
  duration: 131s
  tasks_completed: 2
  files_modified: 3
  completed_at: 2026-02-15
---

# Quick Task 42: Improve Discord Embedded Notification Aesthetics

**One-liner:** Enhanced Discord embeds with org branding, acknowledge links, emoji severity indicators, source context, and labels

## Summary

Enhanced Discord notification embeds to provide richer context and actionable links. Users can now see the organization name in the author field for branding, click an acknowledge link directly from Discord, identify severity at a glance with emoji indicators, and view source and label metadata for better alert triage.

## Tasks Completed

| Task | Name | Status | Commit |
|------|------|--------|--------|
| 1 | Extend Discord sender signature and build rich embed | ✅ Complete | ec01ca4 |
| 2 | Pass extended data from send.ts to Discord sender | ✅ Complete | ec01ca4 |

## Changes Made

### Discord Sender Enhancement (senders.ts)

Created a dedicated `DiscordEmbedPayload` interface with fields for organization name, source, labels, and acknowledge URL. This keeps the Discord sender isolated from the shared `WebhookPayload` type used by other channels.

Enhanced the Discord embed structure:
- **Author field**: Shows organization name for branding context
- **Description**: Includes alert body followed by clickable acknowledge link
- **Severity field**: Prefixed with emoji for visual scanning (🔴 critical, 🟠 high/warning, 🔵 medium, 🟢 low/info)
- **Source field**: Shows alert source system
- **Alert ID field**: Truncated to 8 characters with backtick formatting
- **Labels field**: Conditionally displayed if present (limited to first 5 labels to prevent overflow)

### Notification Send Logic (send.ts)

Updated the Discord case in `sendNotification` to:
1. Fetch organization name from database (only for Discord notifications)
2. Extract labels from alert.labels JSON field with type-safe casting
3. Pass extended payload to Discord sender including org name, source, labels, and ackUrl

### Test Notification Update (target.ts)

Updated the Discord test notification in the `sendTest` mutation to fetch organization name and provide all required fields including placeholder test values for source and ackUrl.

## Deviations from Plan

None - plan executed exactly as written.

## Technical Details

### Emoji Severity Mapping

```typescript
critical: "🔴" // RED_CIRCLE
high: "🟠"     // ORANGE_CIRCLE
warning: "🟠"  // ORANGE_CIRCLE
medium: "🔵"   // BLUE_CIRCLE
low: "🟢"      // GREEN_CIRCLE
info: "🟢"     // GREEN_CIRCLE
default: "⚪"  // WHITE_CIRCLE
```

### Labels Handling

Labels are extracted from the Prisma `Json` type with type-safe checking:
```typescript
const labels = (alert.labels && typeof alert.labels === "object" && !Array.isArray(alert.labels))
  ? (alert.labels as Record<string, string>)
  : undefined;
```

Limited to first 5 labels to prevent Discord embed field overflow.

### Organization Fetch Scope

Organization name fetch is scoped to the Discord case block only, avoiding unnecessary database queries for other notification channels.

## Verification

- ✅ `pnpm typecheck` passes with no errors
- ✅ `pnpm build` succeeds (confirms no runtime import issues)
- ✅ Discord embed structure includes all required fields
- ✅ Other channel senders (webhook, slack, push, email, whatsapp) remain unchanged
- ✅ WebhookPayload type unchanged (backward compatibility maintained)

## Self-Check: PASSED

**Created files:**
- None (modifications only)

**Modified files:**
- ✅ FOUND: src/server/notifications/senders.ts
- ✅ FOUND: src/server/notifications/send.ts
- ✅ FOUND: src/server/api/routers/target.ts

**Commits:**
- ✅ FOUND: ec01ca4

## Impact

### User Experience
- Users can acknowledge alerts directly from Discord without navigating to the web app
- Organization branding in author field provides multi-org context
- Emoji severity indicators enable faster visual scanning in busy Discord channels
- Source and label metadata enables better alert triage and context gathering

### Code Quality
- Type-safe Discord payload interface prevents runtime errors
- Isolated Discord changes don't affect other notification channels
- Clean separation of concerns between channel-specific logic

### Backward Compatibility
- No breaking changes to existing notification channels
- WebhookPayload type remains unchanged for slack/webhook/push senders
- Existing Discord webhooks continue to work (Discord API is backward compatible)
