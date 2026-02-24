---
phase: quick-43
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/alerts/worker.ts
  - src/server/alerts/audit.ts
autonomous: true
requirements: [QUICK-43]

must_haves:
  truths:
    - "A resolved alert receiving a new firing event creates a fresh alert record"
    - "The new alert is routed through policy and escalation as if it had never fired before"
    - "The old resolved alert remains untouched (its history is preserved)"
    - "A re-firing event on an active (firing/acknowledged) alert still deduplicates as before"
  artifacts:
    - path: "src/server/alerts/worker.ts"
      provides: "Updated deduplicateAndInsert — skips dedup when existing alert is resolved and incoming is firing"
    - path: "src/server/alerts/audit.ts"
      provides: "alert_reopened action type added to AlertAuditAction union"
  key_links:
    - from: "src/server/alerts/worker.ts"
      to: "deduplicateAndInsert"
      via: "resolved+firing guard before existingAlert branch"
      pattern: "existingAlert\\.state === \"resolved\""
---

<objective>
When an alert arrives with state=firing and an existing alert exists for the same incidentKey/integrationId, but that existing alert is already resolved, treat the incoming event as a brand-new alert rather than a duplicate. The resolved alert's occurrence count is NOT incremented — instead a fresh alert record is created, routed through policy, and a new escalation cycle begins.

Purpose: Prevents resolved incidents from silently absorbing re-fires. Each time an alert fires again after resolution, operators receive a new, distinct incident to act on.
Output: Modified deduplicateAndInsert logic + audit action type extension.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@src/server/alerts/worker.ts
@src/server/alerts/audit.ts
@src/server/alerts/resolve.ts
@prisma/app.prisma
</context>

<tasks>

<task type="auto">
  <name>Task 1: Extend AlertAuditAction with alert_reopened</name>
  <files>src/server/alerts/audit.ts</files>
  <action>
Add `"alert_reopened"` to the `AlertAuditAction` union type in `src/server/alerts/audit.ts`.

Current union ends at `"alert_auto_resolved"`. Add `| "alert_reopened"` to the union so the new code in worker.ts can use the typed `createAlertAuditEntry` helper for logging the re-open event against the old resolved alert.
  </action>
  <verify>
    <automated>pnpm typecheck 2>&1 | grep -c "alert_reopened" || echo "no type errors for alert_reopened"</automated>
  </verify>
  <done>"alert_reopened" is a valid value in the AlertAuditAction union type.</done>
</task>

<task type="auto">
  <name>Task 2: Skip dedup for resolved alerts receiving a firing event</name>
  <files>src/server/alerts/worker.ts</files>
  <action>
In `deduplicateAndInsert`, modify the `if (existingAlert)` block to add a guard at the top:

```typescript
if (existingAlert) {
  // If the existing alert is resolved and the incoming event is firing,
  // treat this as a brand-new incident rather than a duplicate.
  // The resolved alert stays untouched; we fall through to create a fresh record.
  if (existingAlert.state === "resolved" && data.state === "firing") {
    // Audit the resolved alert to record that it re-fired (optional trace)
    await db.$transaction(async (tx: TransactionClient) => {
      await createAlertAuditEntry(tx, existingAlert.id, "alert_reopened", {
        newIncidentKey: data.incidentKey,
        receivedAt: data.receivedAt,
      });
    });
    // Fall through: do NOT return here — let execution continue to the
    // "New alert" path below.
  } else {
    // Existing dedup logic for firing/acknowledged alerts
    const newCount = existingAlert.occurrenceCount + 1;
    // ... (all existing code unchanged)
  }
}
```

Restructure the block so that when state is `resolved+firing` the function does NOT return early from the `if (existingAlert)` branch — it falls through and executes the existing "New alert" creation logic beneath it.

Concretely: wrap all the existing dedup update code (the `newCount` calculation, `db.$transaction`, `resolveAlert` call, `handleAlertRefire` call, and `return { id: existingAlert.id, ... }`) inside an `else` so that the resolved+firing case bypasses it entirely.

The "New alert" block at the bottom is unchanged and handles creation + `routeAlertToPolicy` as normal.

Do NOT change the logic for:
- firing → firing (still deduplicates)
- firing → acknowledged (still deduplicates, handleAlertRefire still applies)
- resolved → resolved (still deduplicates — external re-sends of resolve are idempotent)
- No existing alert found (still creates fresh record)
  </action>
  <verify>
    <automated>pnpm typecheck 2>&1 | tail -20</automated>
    <manual>
      Manually trace through these scenarios in the updated code:
      1. existingAlert.state="resolved", data.state="firing" → audit entry on old alert, then new alert created + routed
      2. existingAlert.state="firing", data.state="firing" → occurrenceCount incremented (old behavior)
      3. existingAlert.state="acknowledged", data.state="firing" → handleAlertRefire called (old behavior)
      4. existingAlert.state="resolved", data.state="resolved" → occurrenceCount incremented (idempotent, old behavior)
      5. No existingAlert → new alert created + routed (old behavior)
    </manual>
  </verify>
  <done>
    The deduplicateAndInsert function creates a new alert record (not an update) when an existing resolved alert receives a firing event. All other dedup paths are unchanged. TypeScript compiles without errors on modified files.
  </done>
</task>

</tasks>

<verification>
After both tasks:
- `pnpm typecheck` shows no new type errors (pre-existing Prisma errors acceptable — check that no new ones were added in worker.ts or audit.ts)
- `pnpm check src/server/alerts/` passes with no Biome errors
- `pnpm test` (Vitest) passes all 17 tests
</verification>

<success_criteria>
- alert_reopened is in the AlertAuditAction union
- deduplicateAndInsert creates a new alert + routes it when existingAlert.state === "resolved" && incoming state === "firing"
- Old resolved alert receives an audit entry of type alert_reopened
- All other dedup paths (firing/acknowledged existing alerts) behave identically to before
- No TypeScript or Biome errors introduced
</success_criteria>

<output>
After completion, create `.planning/quick/43-based-on-the-correlation-key-for-the-ale/43-SUMMARY.md` using the summary template.
</output>
