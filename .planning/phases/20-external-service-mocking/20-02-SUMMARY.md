---
phase: 20-external-service-mocking
plan: 02
subsystem: testing
tags: [playwright, e2e, webhook, polling, mocking, bullmq, polar, hmac, svix]

# Dependency graph
requires:
  - phase: 18-playwright-foundation
    provides: E2E test infrastructure with global setup and browser automation
  - phase: 19-test-data-fixtures
    provides: Database helpers and test data generation utilities
provides:
  - Database polling utilities for async job verification with configurable timeouts
  - Polar webhook replay with Svix-compatible HMAC signature generation
  - Reusable page.route() patterns for browser-side API interception
affects: [21-user-flows, 22-integration-tests, 23-alert-scenarios]

# Tech tracking
tech-stack:
  added: [crypto (node:crypto for HMAC)]
  patterns: [database polling with timeout/interval, webhook signature generation, tRPC response mocking]

key-files:
  created:
    - e2e/utils/job-helpers.ts
    - e2e/utils/webhook-replay.ts
    - e2e/utils/route-helpers.ts
  modified: []

key-decisions:
  - "Used Svix signature format (webhook-id, webhook-timestamp, webhook-signature headers) matching Polar's webhook provider"
  - "Database polling uses Date.now() for timing accuracy instead of attempt counting"
  - "Alert state column named 'state' (not 'status') with values: firing, acknowledged, resolved"
  - "All route helpers return tRPC batched format: [{ result: { data } }]"

patterns-established:
  - "Generic pollDatabase() with domain-specific wrappers (waitForNotificationDelivery, waitForAlertEscalation, waitForAlertStatus)"
  - "Webhook event factories provide realistic default data matching syncPolarSubscriptionToDb expectations"
  - "Route helpers must be called before page.goto() for interception to work"

# Metrics
duration: 136s
completed: 2026-02-08
---

# Phase 20 Plan 02: Test Utility Modules Summary

**Database polling utilities with configurable timeouts, Polar webhook replay with Svix HMAC signatures, and tRPC-aware page.route() patterns for E2E test mocking**

## Performance

- **Duration:** 2 min 16 sec
- **Started:** 2026-02-08T13:51:47Z
- **Completed:** 2026-02-08T13:54:03Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Generic database polling with configurable timeout/interval eliminates boilerplate in async job tests
- Polar webhook replay generates valid Svix-format HMAC signatures matching production webhook verification
- Reusable page.route() helpers for tRPC queries/mutations reduce test setup code

## Task Commits

Each task was committed atomically:

1. **Task 1: Create database polling utilities for BullMQ job verification** - `115d74f` (feat)
   - pollDatabase() generic function with timeout/interval/label options
   - waitForNotificationDelivery() for notification_delivery status checks
   - waitForAlertEscalation() for alert_escalation lastEscalatedAt checks
   - waitForAlertStatus() for alert state changes (firing/acknowledged/resolved)

2. **Task 2: Create webhook replay utilities and page.route() helper patterns** - `cdc5bd8` (feat)
   - replayPolarWebhook() with Svix signature generation (webhook-id, webhook-timestamp, webhook-signature headers)
   - generatePolarWebhookSignature() using base64-decoded secret for HMAC-SHA256
   - Event factories: createSubscriptionCreatedEvent, createSubscriptionCancelledEvent, createSubscriptionUpdatedEvent
   - Route helpers: mockBillingStatus, mockSubscriptionCheckout, mockTrpcQuery, mockTrpcMutation, mockTrpcError

## Files Created/Modified

- `e2e/utils/job-helpers.ts` - Database polling utilities for BullMQ job verification
  - Exports: pollDatabase, waitForNotificationDelivery, waitForAlertEscalation, waitForAlertStatus
- `e2e/utils/webhook-replay.ts` - Polar webhook event replay with HMAC signature generation
  - Exports: PolarWebhookEvent interface, generatePolarWebhookSignature, replayPolarWebhook, createSubscriptionCreatedEvent, createSubscriptionCancelledEvent, createSubscriptionUpdatedEvent
- `e2e/utils/route-helpers.ts` - Reusable page.route() patterns for browser-side API interception
  - Exports: mockBillingStatus, mockSubscriptionCheckout, mockTrpcQuery, mockTrpcMutation, mockTrpcError

## Decisions Made

1. **Alert schema uses 'state' column (not 'status')**: Discovery during implementation revealed alerts table uses `state` enum with values "firing", "acknowledged", "resolved". Updated waitForAlertStatus() parameter type to match.

2. **Svix webhook signature format**: Polar uses Svix for webhooks, requiring specific header format (webhook-id, webhook-timestamp, webhook-signature) and base64-decoded secret for HMAC key. Implemented to match BetterAuth's Polar plugin verification.

3. **Date.now() timing over attempt counting**: pollDatabase() uses elapsed milliseconds for accurate timeout checks rather than counting attempts, which could vary with interval changes.

4. **Event factories include metadata.referenceId**: Webhook event factories provide realistic subscription data including metadata.referenceId, matching syncPolarSubscriptionToDb() expectations for organization association.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None - straightforward implementation following existing codebase patterns (drizzle queries, node:crypto HMAC, Playwright page.route()).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- All three utility modules ready for use in E2E tests
- Database polling utilities enable async job verification (MOCK-03 pattern)
- Webhook replay utilities enable Polar event simulation (MOCK-05 pattern)
- Route helpers enable browser-side API mocking (MOCK-04 pattern)
- Ready for Phase 21 user flow tests and Phase 22 integration tests

---
*Phase: 20-external-service-mocking*
*Completed: 2026-02-08*

## Self-Check: PASSED

All files and commits verified:
- ✓ e2e/utils/job-helpers.ts exists
- ✓ e2e/utils/webhook-replay.ts exists
- ✓ e2e/utils/route-helpers.ts exists
- ✓ Commit 115d74f exists
- ✓ Commit cdc5bd8 exists
