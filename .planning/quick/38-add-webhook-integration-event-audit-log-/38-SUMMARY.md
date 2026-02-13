---
phase: quick-38
plan: 01
subsystem: integrations
tags: [debug, audit-log, event-log, ui]
dependency-graph:
  requires: [integrations-router, alert-audit-log-model]
  provides: [integration-event-log-ui]
  affects: [integration-card-component]
tech-stack:
  added: [infinite-scroll-pagination]
  patterns: [event-log-sheet, cursor-pagination, action-color-coding]
key-files:
  created:
    - src/app/(dashboard)/dashboard/settings/_components/integration-event-log.tsx
  modified:
    - src/server/api/routers/integrations.ts
    - src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx
decisions:
  - Used cursor-based pagination (via audit log ID) for efficient infinite scroll
  - Color-coded events by action type (red=created, amber=dedup, green=ack, emerald=resolved, purple=escalation, gray=suppressed)
  - Extracted metadata snippets contextually (occurrence count for dedup, severity for created, error for failures)
  - Displayed severity badge on each event for quick visual filtering
metrics:
  duration: 5m
  completed: 2026-02-13T11:42:30Z
---

# Phase quick-38 Plan 01: Add Webhook Integration Event Audit Log

**One-liner:** Event log sheet with paginated audit trail showing alert lifecycle events (creation, deduplication, acknowledgment, resolution) for each integration with color-coded actions and metadata snippets.

## Completed Tasks

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Add eventLog tRPC query to integrations router | a7df653 | integrations.ts |
| 2 | Create IntegrationEventLog sheet component and wire into integration card | c4fabd4 | integration-event-log.tsx, integration-card.tsx |

## What Was Built

Added a comprehensive event debugging interface to each integration card:

**Backend (Task 1):**
- New `eventLog` tRPC query in `integrationsRouter` using `orgGuard` (read-only, no subscription needed)
- Queries `alertAuditLog` table via nested join through `alert.integrationId`
- Cursor-based pagination (using audit log ID) with configurable limit (default 50, max 100)
- Includes alert metadata (id, alertname, severity, state, incidentKey) and actor info (id, name)
- Parses JSON metadata field with try/catch fallback to null

**Frontend (Task 2):**
- New `IntegrationEventLog` sheet component with ScrollArea for scrollable event list
- Uses `useInfiniteQuery` with `getNextPageParam` for cursor-based pagination
- Color-coded event dots based on action type:
  - Red (500): created/fired alerts
  - Amber (500): deduplicated
  - Green (500): acknowledged
  - Emerald (500): resolved/auto-resolved
  - Purple (500): escalation/policy matching
  - Gray (500): suppressed
  - Red (600): failed/error
  - Blue (500): default
- Displays alert name, severity badge, relative timestamp, and contextual metadata snippets
- "Load more" button when `hasNextPage` is true
- Empty state: "No events recorded yet"
- Loading skeleton with 5 placeholder rows
- Added "Events" button to integration card footer (next to "Test" button) with ScrollText icon
- Wired IntegrationEventLog component with open/close state management

## Deviations from Plan

None - plan executed exactly as written.

## Verification

- ✓ `pnpm typecheck` passes with no errors
- ✓ `pnpm check:write` auto-fixed formatting (e2e lint errors are pre-existing)
- ✓ `pnpm build` succeeds (initial failure was transient font loading timeout, retry succeeded)
- ✓ Integration cards show "Events" button alongside "Test" button
- ✓ IntegrationEventLog sheet renders with proper UI structure
- ✓ Event list supports infinite scroll pagination via "Load more" button
- ✓ Events display action name, alert name, severity badge, timestamp, and metadata
- ✓ Color coding applied based on action type
- ✓ Empty state shows when integration has no events

## Self-Check: PASSED

**Created files verified:**
- ✓ src/app/(dashboard)/dashboard/settings/_components/integration-event-log.tsx exists

**Modified files verified:**
- ✓ src/server/api/routers/integrations.ts contains eventLog query
- ✓ src/app/(dashboard)/dashboard/settings/_components/integration-card.tsx contains IntegrationEventLog import and Events button

**Commits verified:**
- ✓ a7df653: feat(quick-38): add eventLog query to integrations router
- ✓ c4fabd4: feat(quick-38): add IntegrationEventLog sheet component with Events button

## Impact

**For users:** Integration debugging is now vastly simplified. When alerts aren't flowing correctly, users can click "Events" on any integration card to see a chronological log of what actually happened: which alerts arrived, whether they were deduplicated (with occurrence counts), state transitions (firing → acknowledged → resolved), escalation routing, and any errors. This eliminates the need for database queries or log file inspection during incident response debugging.

**For development:** The pattern established here (cursor-based infinite scroll with metadata parsing) can be reused for other audit log views (team activity, policy changes, notification delivery logs). The color-coding function provides a consistent visual language for event types across the UI.

## Next Steps

None - this is a standalone quick task. Potential future enhancements:
- Add filtering by action type or severity
- Add search by alert name or incident key
- Export event log to CSV for external analysis
- Add date range picker for historical queries
