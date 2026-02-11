---
phase: quick-26
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/api/routers/target.ts
  - src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
autonomous: true
must_haves:
  truths:
    - "User can send a test notification to any target type from the targets table"
    - "Test notification uses the real sender for that channel type (email, slack, discord, webhook, webpush)"
    - "User sees success/failure feedback via toast after sending"
  artifacts:
    - path: "src/server/api/routers/target.ts"
      provides: "sendTest mutation"
      contains: "sendTest"
    - path: "src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx"
      provides: "Send Test button in actions dropdown"
      contains: "Send Test"
  key_links:
    - from: "target-columns.tsx"
      to: "target.sendTest"
      via: "tRPC mutation"
      pattern: "api\\.target\\.sendTest"
    - from: "target.ts sendTest"
      to: "senders.ts"
      via: "direct function calls"
      pattern: "sendEmailSMTP|sendSlackWebhook|sendGenericWebhook|sendWebPush|sendDiscordEmbed"
---

<objective>
Add a "Send Test" button to the notification targets table actions dropdown that sends a test notification through the actual channel, allowing users to verify their target configuration works before relying on it for real alerts.

Purpose: Users need to verify notification targets (webhook URLs, email addresses, Slack/Discord webhooks) actually work before attaching them to escalation policies.
Output: A new tRPC mutation `target.sendTest` and a "Send Test" menu item in the targets table actions dropdown.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/api/routers/target.ts
@src/server/notifications/senders.ts
@src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add sendTest tRPC mutation to target router</name>
  <files>src/server/api/routers/target.ts</files>
  <action>
Add a `sendTest` mutation to the `targetRouter` in `src/server/api/routers/target.ts`.

Input: `{ organizationId: string, id: string }` (uses `orgGuardWithSubscription` since it's a write-like action).

Implementation:
1. Import the sender functions from `@/server/notifications/senders`: `sendEmailSMTP`, `sendSlackWebhook`, `sendGenericWebhook`, `sendWebPush`, `sendDiscordEmbed`.
2. Import `isChannelDisabled` from `@/lib/notifications` (already imported).
3. Fetch the target by id + organizationId (same pattern as `update` mutation). Throw `NOT_FOUND` if missing.
4. Check `isChannelDisabled(target.type)` - throw `BAD_REQUEST` with message if disabled.
5. Check `target.enabled` - throw `BAD_REQUEST` with "Target is disabled" if not enabled.
6. Build a static test payload:
   ```ts
   const testPayload = {
     title: "NEAR IRM Test Notification",
     body: "This is a test notification to verify your target configuration is working correctly.",
     severity: "info",
     alertId: "test-000000",
     organizationId: input.organizationId,
   };
   ```
7. Switch on `target.type` and call the appropriate sender:
   - `"email"`: Call `sendEmailSMTP({ to: (config as { email: string }).email, subject: "[TEST] NEAR IRM Test Notification", html: "<h2>Test Notification</h2><p>This is a test from NEAR IRM to verify your email notification target is configured correctly.</p>", text: "Test Notification\n\nThis is a test from NEAR IRM to verify your email notification target is configured correctly." })`
   - `"slack"`: Call `sendSlackWebhook((config as { webhookUrl: string }).webhookUrl, testPayload)`
   - `"discord"`: Call `sendDiscordEmbed((config as { webhookUrl: string }).webhookUrl, testPayload)`
   - `"webhook"`: Call `sendGenericWebhook((config as { url: string }).url, testPayload)`
   - `"webpush"`: Call `sendWebPush({ subscription: { endpoint: (config as { endpoint: string }).endpoint, keys: (config as { keys: { p256dh: string; auth: string } }).keys }, payload: testPayload })`
8. Cast `target.config` as appropriate type using the same patterns already used in `target-columns.tsx`.
9. Wrap the send call in try/catch. On success return `{ success: true }`. On error, throw a `TRPCError` with code `INTERNAL_SERVER_ERROR` and the error message so the client gets a meaningful error.

Do NOT create delivery records for test notifications - this is a quick connectivity check, not a tracked delivery.
  </action>
  <verify>Run `pnpm typecheck` to verify no type errors.</verify>
  <done>The `target.sendTest` mutation exists, accepts organizationId + id, fetches the target, and dispatches a test notification through the correct sender for each channel type (email, slack, discord, webhook, webpush).</done>
</task>

<task type="auto">
  <name>Task 2: Add Send Test action to targets table dropdown</name>
  <files>src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx</files>
  <action>
In `src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx`, update the `TargetActions` component:

1. Add a `sendTest` mutation using `api.target.sendTest.useMutation()` with:
   - `onSuccess`: `toast.success("Test notification sent successfully")`
   - `onError`: `(err) => toast.error(err.message || "Failed to send test notification")`

2. Add a `handleSendTest` function (same pattern as `handleToggle`):
   ```ts
   const handleSendTest = (e: React.MouseEvent) => {
     e.stopPropagation();
     sendTestMutation.mutate({ organizationId, id: targetId });
   };
   ```

3. In the `DropdownMenuContent`, add a "Send Test" `DropdownMenuItem` as the FIRST item (before "Disable"/"Enable" and "Delete"):
   ```tsx
   <DropdownMenuItem
     disabled={sendTestMutation.isPending}
     onClick={handleSendTest}
   >
     {sendTestMutation.isPending ? "Sending..." : "Send Test"}
   </DropdownMenuItem>
   ```

4. Add a `DropdownMenuSeparator` between "Send Test" and the existing items ("Enable"/"Disable" and "Delete"). Import `DropdownMenuSeparator` from `@/components/ui/dropdown-menu`.

Biome import sorting: ensure the `DropdownMenuSeparator` import is added in the correct alphabetical position within the existing destructured import from `@/components/ui/dropdown-menu`.
  </action>
  <verify>Run `pnpm typecheck && pnpm check` to verify no type or lint errors.</verify>
  <done>The targets table actions dropdown shows "Send Test" as the first option for every target row. Clicking it calls the `target.sendTest` mutation and shows a success or error toast. The button shows "Sending..." while the mutation is in flight.</done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes with no errors
2. `pnpm check` passes with no lint errors
3. Manual verification: Navigate to /dashboard/targets, click the actions menu on any target, see "Send Test" option, click it, observe toast feedback
</verification>

<success_criteria>
- All 5 target types (email, slack, discord, webhook, webpush) have test notification support in the backend mutation
- The "Send Test" button appears in every target's action dropdown
- Success shows a green toast, failure shows a red toast with the error message
- No delivery records are created for test notifications
- `pnpm typecheck` and `pnpm check` both pass
</success_criteria>

<output>
After completion, create `.planning/quick/26-add-test-notification-button-to-all-noti/26-SUMMARY.md`
</output>
