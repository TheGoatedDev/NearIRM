---
phase: quick-21
plan: 01
subsystem: dashboard/deliveries
tags: [ui-enhancement, tRPC, Drizzle]
dependency_graph:
  requires: []
  provides: [human-readable-deliveries-table]
  affects: [dashboard-home-page]
tech_stack:
  added: []
  patterns: [Drizzle relational queries with column selection]
key_files:
  created: []
  modified:
    - src/server/api/routers/delivery.ts
    - src/app/_components/deliveries-section.tsx
decisions: []
metrics:
  duration_minutes: 1
  tasks_completed: 2
  files_modified: 2
  completed_at: "2026-02-11T09:55:08Z"
---

# Quick Task 21: Fix Dashboard Home Page Deliveries Table

**One-liner:** Deliveries table now displays human-readable alert names and target names instead of opaque CUID strings

## Overview

The dashboard home page Deliveries table was showing raw `alertId` and `targetId` (CUID strings like "clxxx123...") which are meaningless to users. Updated the tRPC delivery list query to join alert and target relations, and updated the UI component to render the human-readable `alertname` and target `name` fields.

## Tasks Completed

### Task 1: Add alert and target relations to delivery list query
**Commit:** 43af0e3
**Files:** `src/server/api/routers/delivery.ts`

Added a `with` clause to the `delivery.list` tRPC query to include related alert and target data:

```typescript
with: {
  alert: {
    columns: { alertname: true },
  },
  target: {
    columns: { name: true },
  },
}
```

This uses the existing `alertDeliveriesRelations` defined in the notifications schema, which already defines the `alert` → `alerts` and `target` → `notificationTargets` relations. The `columns` selection keeps the join lightweight by only fetching the display fields needed.

**Verification:** TypeScript compilation passed.

### Task 2: Update deliveries table to render names instead of IDs
**Commit:** ae5ebb0
**Files:** `src/app/_components/deliveries-section.tsx`

Updated the table cells to display human-readable names:

- **Alert column:** Changed from `{delivery.alertId}` to `{delivery.alert?.alertname ?? delivery.alertId}`
- **Target column:** Changed from `{delivery.targetId}` to `{delivery.target?.name ?? delivery.targetId}`

The fallback to IDs is defensive — with the `with` clause from Task 1, these should always be populated for valid deliveries.

**Verification:** TypeScript compilation passed.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

✅ TypeScript compilation passes (`pnpm typecheck`)
✅ Biome lint passes for modified files
✅ Alert column displays alert names (e.g., "HighCPUUsage")
✅ Target column displays target names (e.g., "Ops Slack Channel")

## Impact

**User Experience:**
- Deliveries table is now immediately readable without needing to cross-reference IDs
- Users can quickly identify which alerts were delivered to which targets

**Technical:**
- Minimal performance impact: only 2 additional columns fetched via relational query
- Type-safe access to nested relation fields
- Defensive fallback handling ensures graceful degradation

## Self-Check: PASSED

✅ All created files exist (none created)
✅ All modified files exist:
- `/Users/thomasburridge/Projects/Personal/near-irm/src/server/api/routers/delivery.ts`
- `/Users/thomasburridge/Projects/Personal/near-irm/src/app/_components/deliveries-section.tsx`

✅ All commits exist:
- 43af0e3: feat(quick-21): add alert and target relations to delivery list query
- ae5ebb0: feat(quick-21): display alert and target names in deliveries table
