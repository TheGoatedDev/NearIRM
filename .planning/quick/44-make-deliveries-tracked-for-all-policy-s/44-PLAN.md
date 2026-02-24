---
phase: quick-44
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/lib/policies/escalation.ts
autonomous: true
requirements: []
must_haves:
  truths:
    - "Every notification job enqueued by executeEscalationStep includes escalationId"
    - "Every notification job enqueued by executeReEscalation includes escalationId"
    - "NotificationDelivery records created by sendNotification are linked to their escalation via escalationId"
  artifacts:
    - path: "src/lib/policies/escalation.ts"
      provides: "Escalation execution engine with full escalationId propagation"
      contains: "escalationId"
  key_links:
    - from: "src/lib/policies/escalation.ts"
      to: "src/server/notifications/send.ts"
      via: "notificationQueue.add with escalationId field"
      pattern: "escalationId.*escalationId"
---

<objective>
Ensure every notification enqueued during policy escalation (team, schedule, notification target, or individual user) passes escalationId through to the notification job payload so that NotificationDelivery records are linked to their escalation.

Purpose: Currently executeEscalationStep and executeReEscalation enqueue notification jobs without escalationId, leaving deliveries unlinked to escalations. sendNotification already accepts and stores escalationId — the fix is purely in the callers.

Output: Updated src/lib/policies/escalation.ts with escalationId propagated in all notificationQueue.add calls.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
</context>

<tasks>

<task type="auto">
  <name>Task 1: Propagate escalationId in all notificationQueue.add calls</name>
  <files>src/lib/policies/escalation.ts</files>
  <action>
In executeEscalationStep (around line 146-154), the loop that adds notification jobs to the queue does NOT include escalationId:

```ts
await notificationQueue.add("send-notification", {
  userId: target.userId,
  alertId,
  tier: step.notificationTier,
  channel: target.channel,
  destination: target.destination,
  // escalationId is MISSING here
});
```

Add escalationId to this call so the NotificationDelivery record created by sendNotification is linked to its escalation:

```ts
await notificationQueue.add("send-notification", {
  userId: target.userId,
  alertId,
  tier: step.notificationTier,
  channel: target.channel,
  destination: target.destination,
  escalationId,
});
```

In executeReEscalation (around line 469-475), the re-escalation notification also lacks escalationId:

```ts
await notificationQueue.add("send-notification", {
  userId: acknowledgedBy,
  alertId,
  tier: "important",
  channel: resolution.channel,
  destination: resolution.destination,
  // escalationId is MISSING here
});
```

Add escalationId here too:

```ts
await notificationQueue.add("send-notification", {
  userId: acknowledgedBy,
  alertId,
  tier: "important",
  channel: resolution.channel,
  destination: resolution.destination,
  escalationId,
});
```

These are the ONLY two call sites. Do NOT change anything else in the file — no logic changes, no new functions, no new imports. The notificationJobDataSchema already has escalationId as optional (src/lib/schemas/jobs.ts line 13) and sendNotification already stores it (src/server/notifications/send.ts line 86). This is a two-line addition.

After editing, run: pnpm check:write to auto-fix any Biome formatting issues.
  </action>
  <verify>
    <automated>pnpm typecheck 2>&1 | grep -v "prisma/generated" | grep "escalation" || echo "no escalation type errors"</automated>
    <manual>Grep src/lib/policies/escalation.ts to confirm both notificationQueue.add calls now include escalationId: search for "escalationId" — should appear in both the executeEscalationStep loop and the executeReEscalation block.</manual>
  </verify>
  <done>Both notificationQueue.add calls in escalation.ts include escalationId. pnpm check passes with no new errors. NotificationDelivery records created during policy escalations will have a non-null escalation_id column linking them to their AlertEscalation.</done>
</task>

</tasks>

<verification>
After completing the task:
1. pnpm check — no new Biome errors
2. pnpm test — all 17 Vitest tests still passing
3. Search escalation.ts for "escalationId" — confirm two occurrences inside notificationQueue.add calls (one in executeEscalationStep, one in executeReEscalation)
</verification>

<success_criteria>
- Both notificationQueue.add calls in src/lib/policies/escalation.ts include escalationId
- pnpm check passes cleanly
- pnpm test passes (17 tests)
- No schema changes required (escalationId is already optional on NotificationDelivery and already in notificationJobDataSchema)
</success_criteria>

<output>
After completion, create `.planning/quick/44-make-deliveries-tracked-for-all-policy-s/44-SUMMARY.md` using the summary template.
</output>
