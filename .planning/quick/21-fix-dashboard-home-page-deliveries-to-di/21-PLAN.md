---
phase: quick-21
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/api/routers/delivery.ts
  - src/app/_components/deliveries-section.tsx
autonomous: true
must_haves:
  truths:
    - "Deliveries table shows alert names instead of alert UUIDs"
    - "Deliveries table shows target names instead of target UUIDs"
  artifacts:
    - path: "src/server/api/routers/delivery.ts"
      provides: "Delivery list query with alert and target relations"
      contains: "with:"
    - path: "src/app/_components/deliveries-section.tsx"
      provides: "Delivery table rendering with human-readable names"
      contains: "alertname"
  key_links:
    - from: "src/server/api/routers/delivery.ts"
      to: "src/server/db/schema/notifications.ts"
      via: "Drizzle relational query with: { alert, target }"
      pattern: "with.*alert.*target"
    - from: "src/app/_components/deliveries-section.tsx"
      to: "src/server/api/routers/delivery.ts"
      via: "tRPC query consuming joined data"
      pattern: "delivery\\.alert"
---

<objective>
Fix the dashboard home page Deliveries table to display human-readable alert names and target names instead of raw UUIDs.

Purpose: The deliveries table currently shows `alertId` and `targetId` (opaque CUID strings) which are meaningless to users. They should see the alert's `alertname` and the notification target's `name`.

Output: Updated tRPC query with joined relations and updated component rendering.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/api/routers/delivery.ts
@src/app/_components/deliveries-section.tsx
@src/server/db/schema/notifications.ts (alertDeliveriesRelations at lines 152-168, notificationTargets.name at line 31)
@src/server/db/schema/alerts.ts (alerts.alertname at line 52)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add alert and target relations to delivery list query</name>
  <files>src/server/api/routers/delivery.ts</files>
  <action>
In the `list` procedure (line 55), add a `with` clause to the `findMany` call to include the `alert` and `target` relations. Specifically, add:

```typescript
with: {
  alert: {
    columns: { alertname: true },
  },
  target: {
    columns: { name: true },
  },
},
```

This uses the existing `alertDeliveriesRelations` defined in `src/server/db/schema/notifications.ts` (lines 152-168) which already defines:
- `alert` relation -> `alerts` table (has `alertname` varchar field)
- `target` relation -> `notificationTargets` table (has `name` varchar field)

The `columns` selection keeps the join lightweight by only fetching the display fields needed.
  </action>
  <verify>Run `pnpm typecheck` to confirm the `with` clause is valid against the Drizzle schema and relation definitions.</verify>
  <done>The `delivery.list` tRPC query returns each delivery with nested `alert: { alertname }` and `target: { name }` objects.</done>
</task>

<task type="auto">
  <name>Task 2: Update deliveries table to render names instead of IDs</name>
  <files>src/app/_components/deliveries-section.tsx</files>
  <action>
In the table body (lines 147-151), update the two cells that currently display raw IDs:

1. **Alert column** (line 148): Change `{delivery.alertId}` to `{delivery.alert?.alertname ?? delivery.alertId}`. This shows the alert name when the relation is loaded, falling back to the ID if somehow null.

2. **Target column** (line 151): Change `{delivery.targetId}` to `{delivery.target?.name ?? delivery.targetId}`. This shows the target name when the relation is loaded, falling back to the ID if somehow null.

The fallback to IDs is defensive — with the `with` clause from Task 1, these should always be populated for valid deliveries.
  </action>
  <verify>Run `pnpm typecheck` to confirm the component correctly accesses the new nested relation fields without type errors.</verify>
  <done>The Alert column shows human-readable alert names (e.g., "HighCPUUsage") and the Target column shows target names (e.g., "Ops Slack Channel") instead of CUID strings.</done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes with no errors
2. `pnpm check` passes (Biome lint)
3. Manual verification: Navigate to dashboard home page, deliveries section shows readable names in Alert and Target columns
</verification>

<success_criteria>
- Deliveries table Alert column displays `alertname` values instead of UUID strings
- Deliveries table Target column displays notification target `name` values instead of UUID strings
- TypeScript compilation succeeds
- No runtime errors when deliveries data loads
</success_criteria>

<output>
After completion, create `.planning/quick/21-fix-dashboard-home-page-deliveries-to-di/21-SUMMARY.md`
</output>
