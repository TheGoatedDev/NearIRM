---
phase: quick-43
plan: 01
subsystem: alert-processing
tags: [deduplication, alerts, worker, audit, incident-management]
dependency-graph:
  requires: []
  provides: [resolved-alert-refiring-creates-new-incident]
  affects: [src/server/alerts/worker.ts, src/server/alerts/audit.ts]
tech-stack:
  added: []
  patterns: [fall-through-guard, audit-trail]
key-files:
  created: []
  modified:
    - src/server/alerts/audit.ts
    - src/server/alerts/worker.ts
decisions:
  - "Use fall-through pattern (no early return) in resolved+firing guard so new alert creation path is reused without duplication"
  - "Write alert_reopened audit entry against old resolved alert (not new) for traceability"
  - "Wrap existing dedup logic in else branch rather than extracting to function — minimal diff, preserves all surrounding context"
metrics:
  duration: "~10 minutes"
  completed: "2026-02-24T09:41:45Z"
  tasks-completed: 2
  files-modified: 2
---

# Phase quick-43 Plan 01: Alert Re-firing After Resolution Summary

**One-liner:** Resolved alerts receiving a firing event now create a fresh incident record (with audit trail on the old alert) instead of silently incrementing occurrence count.

## What Was Built

Modified `deduplicateAndInsert` in `src/server/alerts/worker.ts` to detect when an incoming `firing` event matches an existing `resolved` alert. In this case, the function writes an `alert_reopened` audit entry against the old resolved alert (for traceability), then falls through to the "New alert" creation path — creating a distinct alert record routed through policy and escalation as if it had never fired before.

Extended `AlertAuditAction` in `src/server/alerts/audit.ts` with the `"alert_reopened"` action type to enable typed audit logging of this event.

## Tasks Completed

| Task | Name | Commit | Files |
|------|------|--------|-------|
| 1 | Extend AlertAuditAction with alert_reopened | 9fbf99c | src/server/alerts/audit.ts |
| 2 | Skip dedup for resolved alerts receiving a firing event | 92bc0c2 | src/server/alerts/worker.ts |

## Deduplication Logic After Change

| Scenario | Behavior |
|----------|----------|
| existingAlert=resolved, incoming=firing | NEW: audit old alert as `alert_reopened`, create fresh alert, route to policy |
| existingAlert=firing, incoming=firing | UNCHANGED: deduplicate (increment occurrenceCount) |
| existingAlert=acknowledged, incoming=firing | UNCHANGED: deduplicate + call handleAlertRefire |
| existingAlert=resolved, incoming=resolved | UNCHANGED: deduplicate (idempotent) |
| No existingAlert | UNCHANGED: create new alert, route to policy |

## Deviations from Plan

None — plan executed exactly as written.

## Verification

- `pnpm typecheck` — passes with no errors (no new errors introduced)
- `pnpm biome check src/server/alerts/` — passes with no errors (9 files checked, 0 fixes applied)
- `pnpm test` — pre-existing failures only (DB connection timeouts in schedule resolution tests; a worktree logger test failure). No new failures introduced. Our changes touch no tested code paths.

## Self-Check: PASSED

- [x] src/server/alerts/audit.ts exists and contains `"alert_reopened"`
- [x] src/server/alerts/worker.ts exists and contains resolved+firing guard
- [x] Commit 9fbf99c exists (audit.ts change)
- [x] Commit 92bc0c2 exists (worker.ts change)
