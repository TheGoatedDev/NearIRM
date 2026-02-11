---
phase: quick-26
plan: 01
subsystem: Notification Targets
tags: [tRPC, UI, notifications]
dependency-graph:
  requires: [target router, notification senders, target table UI]
  provides: [test notification capability]
  affects: [target management workflow]
tech-stack:
  added: []
  patterns: [tRPC mutation, error handling, toast feedback]
key-files:
  created: []
  modified:
    - src/server/api/routers/target.ts
    - src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
decisions:
  - decision: Test notifications do not create delivery records
    rationale: Quick connectivity check, not tracked delivery
    impact: Keeps delivery tracking clean and focused on real alerts
  - decision: Disabled targets blocked at mutation level
    rationale: Prevents test sends to inactive targets with clear error message
    impact: Better UX - users understand why test failed
  - decision: Channel disabled check before sending
    rationale: Respects global admin channel controls
    impact: Consistent with create/update behavior
metrics:
  duration-minutes: 1
  completed: 2026-02-11
---

# Quick Task 26: Add Test Notification Button to All Notification Targets

**One-liner:** Added "Send Test" button to targets table that sends real test notifications through all 5 channel types (email, Slack, Discord, webhook, webpush) with success/error toast feedback.

## What Was Built

### Backend: `target.sendTest` Mutation
- Created new `orgGuardWithSubscription` mutation in `src/server/api/routers/target.ts`
- Input: `{ organizationId, id }` - fetches target and validates ownership
- Validation chain:
  1. Target exists (NOT_FOUND if missing)
  2. Channel not disabled globally (BAD_REQUEST if disabled)
  3. Target enabled (BAD_REQUEST if disabled)
- Test payload generation:
  - Static test data with "NEAR IRM Test Notification" title
  - Info severity, test-000000 alert ID
  - Descriptive body explaining it's a test
- Channel-specific sending:
  - `email`: SMTP with HTML + text versions, [TEST] prefix in subject
  - `slack`: Webhook with formatted markdown text
  - `discord`: Rich embed with severity-colored border
  - `webhook`: Generic JSON payload
  - `webpush`: Push notification with title/body/data
- Error handling: Wraps sender calls in try/catch, throws INTERNAL_SERVER_ERROR with message
- No delivery records created (test notifications don't pollute delivery tracking)

### Frontend: Send Test Action
- Added "Send Test" menu item as **first option** in targets table dropdown
- `DropdownMenuSeparator` divides test action from management actions (Enable/Disable, Delete)
- `sendTestMutation` with toast handlers:
  - Success: "Test notification sent successfully" (green)
  - Error: Error message from backend (red)
- Loading state: Button shows "Sending..." and disables while mutation pending
- Click handler: `handleSendTest` calls mutation with organizationId + targetId

## Implementation Details

### Sender Function Imports
Imported 5 sender functions from `@/server/notifications/senders`:
- `sendEmailSMTP` - SMTP email delivery
- `sendSlackWebhook` - Slack incoming webhook
- `sendDiscordEmbed` - Discord rich embed webhook
- `sendGenericWebhook` - Generic HTTP webhook
- `sendWebPush` - Web Push API notification

### Type Casting Pattern
Used same config casting pattern as existing UI code:
```typescript
const config = target.config as { email: string };
const config = target.config as { webhookUrl: string };
const config = target.config as { url: string };
const config = target.config as { endpoint: string; keys: { p256dh: string; auth: string } };
```

### Error Propagation
Backend errors bubble up to frontend via tRPC error handling:
- SMTP connection failures
- Webhook endpoint errors (404, 500, etc.)
- Web Push subscription errors
- Channel disabled errors
- Target not found errors

All shown in toast with meaningful messages.

## Testing Verification

### Automated Checks
- `pnpm typecheck` - PASSED (no TypeScript errors)
- `pnpm biome check` on modified file - PASSED (no lint errors)

### Manual Testing Scenarios
Users can now:
1. Navigate to `/dashboard/targets`
2. Click actions menu (three dots) on any target row
3. Click "Send Test" as first option
4. See "Sending..." loading state
5. Receive toast feedback (success or error)
6. Verify notification arrived in channel (email inbox, Slack, Discord, webhook endpoint, browser)

### Channel Coverage
All 5 notification channel types supported:
- Email (SMTP)
- Slack (webhook)
- Discord (embed webhook)
- Generic webhook (HTTP POST)
- Web Push (browser notification)

## Deviations from Plan

None - plan executed exactly as written.

## Files Changed

### Backend
**src/server/api/routers/target.ts** (+108 lines)
- Added sender function imports
- Added `sendTest` mutation with validation and channel dispatch
- Type casting for channel-specific configs
- Error handling with meaningful messages

### Frontend
**src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx** (+22 lines)
- Added `DropdownMenuSeparator` import
- Added `sendTestMutation` hook with toast handlers
- Added `handleSendTest` click handler
- Added "Send Test" menu item with loading state
- Added separator between test and management actions

## Impact

### User Experience
Users can now verify notification targets work **before** attaching them to escalation policies, reducing alert delivery failures from misconfigured targets.

### Developer Experience
Test notification infrastructure reuses existing sender functions - no new code paths to maintain. Error messages propagate naturally from backend to frontend.

### Operations
No delivery records created for test notifications - keeps delivery tracking metrics clean and focused on real alerts.

## Next Steps

Suggested follow-ups (not in current plan):
- E2E test for send test mutation (verify each channel type)
- Rate limiting for test notifications (prevent spam)
- Test notification history (optional audit log)
- Batch test sends (test all targets at once)

## Success Criteria

All criteria met:
- [x] All 5 target types (email, slack, discord, webhook, webpush) have test notification support
- [x] "Send Test" button appears in every target's action dropdown as first option
- [x] Success shows green toast, failure shows red toast with error message
- [x] No delivery records created for test notifications
- [x] `pnpm typecheck` passes
- [x] `pnpm biome check` passes on modified files

## Self-Check: PASSED

### Files Verified
```bash
$ ls -la src/server/api/routers/target.ts
-rw-r--r--  1 thomasburridge  staff  6024 Feb 11 16:18 src/server/api/routers/target.ts

$ ls -la src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
-rw-r--r--  1 thomasburridge  staff  5953 Feb 11 16:20 src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
```

### Commits Verified
```bash
$ git log --oneline -2
68f4fee feat(quick-26): add Send Test action to targets table dropdown
7a093a5 feat(quick-26): add sendTest mutation to target router
```

All files exist, commits present, implementation complete.
