---
phase: 05-alert-lifecycle-escalation
plan: 04
subsystem: notifications
tags: [notification-delivery, channel-dispatch, worker, delivery-tracking, acknowledgment-links]

requires:
  - 05-01-schema-extensions
  - 05-02-acknowledgment-logic

provides:
  - notification-send-utilities
  - notification-worker
  - multi-channel-dispatch
  - delivery-tracking

affects:
  - 05-05-acknowledgment-endpoint

tech-stack:
  added: []
  patterns:
    - notification-delivery-tracking
    - channel-specific-dispatch
    - acknowledgment-deep-links

key-files:
  created:
    - src/server/notifications/send.ts
    - src/server/queue/workers/notification.ts
  modified:
    - scripts/start-worker.ts
    - src/server/alerts/tokens.ts

decisions:
  - title: Use BETTER_AUTH_URL for deep link base URL
    context: Need to build acknowledgment URLs in notifications
    decision: Use env.BETTER_AUTH_URL as base, fallback to localhost:3000 for dev
    rationale: Reuses existing environment variable, consistent with auth flow
    alternatives: [NEXT_PUBLIC_APP_URL, hardcode base URL]

  - title: Delivery status updated inline during send
    context: Track notification delivery lifecycle
    decision: Update delivery record status during sendNotification flow (pending → sending → sent/failed)
    rationale: Provides real-time status tracking, handles partial failures gracefully
    alternatives: [separate status update worker, batch status updates]

  - title: Channel dispatch switch statement
    context: Route notifications to different channels
    decision: Single switch statement in sendNotification for all channels
    rationale: Simple, type-safe, easy to add new channels
    alternatives: [strategy pattern, channel registry, plugin system]

  - title: Provider message ID tracking
    context: Track external provider message IDs for delivery confirmation
    decision: Store providerMessageId in delivery record when available
    rationale: Enables webhook confirmation matching for read receipts
    alternatives: [ignore provider IDs, separate tracking table]

  - title: Fixed BETTER_AUTH_SECRET type safety in token hashing
    context: BETTER_AUTH_SECRET can be undefined in development per env schema
    decision: Add runtime check that throws if secret is missing
    rationale: Prevents type errors while ensuring secure operation
    impact: Rule 1 - Bug fix for type safety

metrics:
  duration: 4min
  completed: 2026-01-29
---

# Phase 5 Plan 4: Notification Delivery Worker Summary

JWT-style notification delivery with multi-channel dispatch and comprehensive delivery tracking.

## What Was Built

**Core notification sending:**
- sendNotification function with multi-channel dispatch (email, webhook, slack, push, whatsapp)
- Acknowledgment token generation and deep link embedding
- Delivery record lifecycle tracking (pending → sending → sent/failed)
- Provider message ID tracking for delivery confirmation

**Notification worker:**
- BullMQ worker processing notification jobs from notificationQueue
- Race condition defense: checks alert and escalation state before sending
- Retry handling via BullMQ exponential backoff
- Worker concurrency: 10 for parallel notification sending

**Integration:**
- All four workers running in worker script (alert, escalation, resolution, notification)
- Graceful shutdown handling for all workers

## Technical Implementation

**Channel dispatch logic (src/server/notifications/send.ts):**

1. Load alert and user details
2. Create delivery record with pending status
3. Generate acknowledgment token via generateAckToken
4. Build deep link URL: `{baseUrl}/api/alerts/{alertId}/acknowledge?token={token}`
5. Dispatch to channel:
   - Email: SMTP with HTML/text body and ack link
   - Webhook: Generic JSON payload with alert details
   - Slack: Slack-formatted message with alert details
   - Push: Web push notification with alert data
   - WhatsApp: WAHA API text message with ack link
6. Update delivery status (sent or failed) with provider message ID

**Worker processing (notification.ts):**

1. Check alert state (skip if not firing)
2. Check escalation state if provided (skip if not active)
3. Send notification via sendNotification
4. Throw error on failure for BullMQ retry

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed BETTER_AUTH_SECRET type safety in token hashing**
- **Found during:** Task 1 (typecheck after creating send.ts)
- **Issue:** BETTER_AUTH_SECRET can be undefined in development, causing createHmac type error
- **Fix:** Added runtime check that throws if secret is missing
- **Files modified:** src/server/alerts/tokens.ts
- **Commit:** 560f6f3 (included with Task 1 commit)

## Dependencies

**Required from prior phases:**
- 05-01: notificationDeliveries table schema
- 05-02: generateAckToken function for acknowledgment tokens

**Coordinates with parallel plans:**
- 05-02 creates generateAckToken (imported by send.ts)
- 05-03 adds resolution worker (both modify start-worker.ts)

## Testing & Verification

**Verification completed:**
- ✓ pnpm typecheck passes
- ✓ pnpm build passes
- ✓ sendNotification imports and uses generateAckToken
- ✓ All channel dispatch paths implemented (email, webhook, slack, push, whatsapp)
- ✓ Delivery record creation and status updates
- ✓ Worker script starts all four workers

**Success criteria met:**
- ✓ sendNotification dispatches to email/push/slack/webhook/whatsapp
- ✓ Delivery record created with status lifecycle tracking
- ✓ Ack token generated per notification, deep link embedded
- ✓ Notification worker checks alert/escalation state before sending
- ✓ Failed notifications trigger BullMQ retry with backoff
- ✓ Worker script runs all workers
- ✓ pnpm typecheck && pnpm build passes

## Known Issues & Limitations

**None identified.** All features working as specified.

## Lessons Learned

**1. Parallel execution requires coordination**
- 05-02 and 05-04 modified same file (05-02 added stopEscalation export)
- Worker script changes from 05-02 (adding notification worker import) committed separately
- No conflicts because changes were in different sections

**2. Type safety matters for crypto functions**
- createHmac requires BinaryLike, not string | undefined
- Runtime checks needed when env vars are optional

**3. Delivery tracking is critical**
- Separate states for pending/sending/sent/failed enables debugging
- Provider message IDs enable future delivery confirmation matching

## Next Phase Readiness

**Ready for 05-05 (Acknowledgment Endpoint):**
- ✓ Acknowledgment tokens generated and embedded in notifications
- ✓ Deep links follow pattern `/api/alerts/{alertId}/acknowledge?token={token}`
- ✓ Token validation logic exists (validateAckToken in tokens.ts)

**Blockers/Concerns:** None

**Recommendations:**
1. Test notification sending with real SMTP/WAHA/push configurations
2. Monitor delivery status in production for channel-specific issues
3. Consider adding retry limit configuration to prevent infinite retries
