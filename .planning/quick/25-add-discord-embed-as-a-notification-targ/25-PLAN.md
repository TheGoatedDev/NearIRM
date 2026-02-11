---
phase: quick-25
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/db/schema/notifications.ts
  - src/server/api/routers/target.ts
  - src/server/notifications/senders.ts
  - src/server/notifications/send.ts
  - src/lib/policies/escalation.ts
  - src/lib/notifications/channels.ts
  - src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx
  - src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
autonomous: true
must_haves:
  truths:
    - "User can create a Discord notification target with a webhook URL"
    - "Discord targets send rich embed messages when alerts fire"
    - "Discord targets appear in the targets list with correct type badge and destination"
    - "Discord targets work as escalation policy steps via target type"
  artifacts:
    - path: "src/server/notifications/senders.ts"
      provides: "sendDiscordEmbed function"
      contains: "sendDiscordEmbed"
    - path: "src/server/db/schema/notifications.ts"
      provides: "discord in notification target type enum"
      contains: "discord"
    - path: "src/server/api/routers/target.ts"
      provides: "discord validation in targetConfigSchema"
      contains: "discord"
  key_links:
    - from: "src/server/notifications/send.ts"
      to: "src/server/notifications/senders.ts"
      via: "sendDiscordEmbed import and case in switch"
      pattern: "sendDiscordEmbed"
    - from: "src/lib/policies/escalation.ts"
      to: "notification target type discord"
      via: "discord case in resolveEscalationTarget switch"
      pattern: "discord"
---

<objective>
Add Discord embed as a notification target type across the full stack: database schema, tRPC validation, sender function, escalation routing, notification dispatch, and UI.

Purpose: Allow users to send alert notifications to Discord channels via webhook URLs with rich embed formatting (color-coded severity, structured fields).
Output: Fully functional Discord notification target type usable in targets list and escalation policies.
</objective>

<execution_context>
@.planning/STATE.md
</execution_context>

<context>
@src/server/db/schema/notifications.ts
@src/server/db/schema/policies.ts
@src/server/api/routers/target.ts
@src/server/notifications/senders.ts
@src/server/notifications/send.ts
@src/lib/policies/escalation.ts
@src/lib/notifications/channels.ts
@src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx
@src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Add Discord target type to schema, validation, channels, and sender</name>
  <files>
    src/server/db/schema/notifications.ts
    src/server/api/routers/target.ts
    src/server/notifications/senders.ts
    src/lib/notifications/channels.ts
  </files>
  <action>
  1. In `src/server/db/schema/notifications.ts`, add `"discord"` to the `notificationTargets.type` mysqlEnum. Current values: `["email", "webpush", "slack", "webhook"]`. New: `["email", "webpush", "slack", "webhook", "discord"]`.

  2. In `src/lib/notifications/channels.ts`, add `"discord"` to `ALL_TARGET_CHANNELS` array. Current: `["email", "webpush", "slack", "webhook"]`. New: `["email", "webpush", "slack", "webhook", "discord"]`.

  3. In `src/server/api/routers/target.ts`, add a Discord option to the `targetConfigSchema` discriminated union:
     ```
     z.object({
       type: z.literal("discord"),
       config: z.object({
         webhookUrl: z.string().url(),
       }),
     }),
     ```
     Also update the `TargetType` union in the file (if it exists as a type).

  4. In `src/server/notifications/senders.ts`, add a `sendDiscordEmbed` function that sends a rich embed to a Discord webhook URL. Discord webhook API accepts JSON with `embeds` array. Use the existing `WebhookPayload` type as input. The embed should include:
     - `title`: payload.title
     - `description`: payload.body
     - `color`: severity-mapped hex integer (critical=0xDC2626 red, high/warning=0xF59E0B amber, medium=0x3B82F6 blue, low/info=0x22C55E green, default=0x6B7280 gray)
     - `fields`: array with Severity field (inline), Alert ID field (inline)
     - `timestamp`: ISO 8601 current timestamp
     - `footer`: `{ text: "NEAR IRM" }`

     The function signature should be:
     ```typescript
     export const sendDiscordEmbed = async (
       webhookUrl: string,
       payload: WebhookPayload,
     ) => { ... }
     ```

     Send via `fetch(webhookUrl, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ embeds: [...] }) })`. Check `response.ok` and throw `Discord webhook failed: ${response.status}` on failure.

  5. Create a manual migration script at `scripts/add-discord-target-type.sql` with the ALTER TABLE statement to add 'discord' to the notification_target type enum:
     ```sql
     ALTER TABLE notification_target MODIFY COLUMN type ENUM('email', 'webpush', 'slack', 'webhook', 'discord') NOT NULL;
     ```
     Then run `pnpm db:push` to sync the schema. If interactive prompts block db:push, run the SQL script directly against the database instead. Note: Since this is a local dev environment and the user will need to run db:push or the migration, just ensure the schema file is correct.
  </action>
  <verify>
    - `pnpm typecheck` passes with no errors
    - `pnpm check` passes (Biome lint)
    - Grep for "discord" in `src/server/db/schema/notifications.ts` confirms enum updated
    - Grep for "sendDiscordEmbed" in `src/server/notifications/senders.ts` confirms function exists
  </verify>
  <done>
    Discord target type exists in DB schema enum, tRPC validation accepts discord config with webhookUrl, sendDiscordEmbed function sends rich embed via Discord webhook API, and discord is in the enabled target channels list.
  </done>
</task>

<task type="auto">
  <name>Task 2: Wire Discord into notification dispatch, escalation routing, and UI</name>
  <files>
    src/server/notifications/send.ts
    src/lib/policies/escalation.ts
    src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx
    src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
  </files>
  <action>
  1. In `src/server/notifications/send.ts`:
     - Import `sendDiscordEmbed` from `./senders`
     - Add a `case "discord":` block in the channel switch statement (after the `case "slack":` block). It should call:
       ```typescript
       case "discord": {
         await sendDiscordEmbed(destination, {
           title,
           body,
           severity,
           alertId,
           organizationId: alert.organizationId,
         });
         break;
       }
       ```

  2. In `src/lib/policies/escalation.ts` in the `resolveEscalationTarget` function, add a `case "discord":` to the switch inside the `step.targetType === "target"` block:
     ```typescript
     case "discord":
       channel = "discord";
       destination = (config as { webhookUrl: string }).webhookUrl;
       break;
     ```

  3. In `src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx`:
     - Add `"discord"` to the `TargetType` union: `type TargetType = "email" | "slack" | "webhook" | "webpush" | "discord";`
     - Add a `<SelectItem value="discord">Discord</SelectItem>` in the type selector (after Slack)
     - Add a `discordWebhookUrl` state variable (useState(""))
     - Add conditional fields for `type === "discord"`: a single input for "Discord Webhook URL" with placeholder "https://discord.com/api/webhooks/..."
     - Add the discord submit case in `handleSubmit`:
       ```typescript
       } else if (type === "discord") {
         if (!discordWebhookUrl) {
           toast.error("Discord Webhook URL is required");
           return;
         }
         createMutation.mutate({
           organizationId,
           name: name.trim(),
           type: "discord",
           config: { webhookUrl: discordWebhookUrl },
         });
       }
       ```
     - Reset `discordWebhookUrl` in `resetForm`

  4. In `src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx`:
     - Add `"discord"` to the `TargetListItem.type` union: `type: "email" | "webpush" | "slack" | "webhook" | "discord";`
     - Add a `case "discord":` in the destination cell switch:
       ```typescript
       case "discord":
         destination = "(Discord Webhook)";
         break;
       ```
  </action>
  <verify>
    - `pnpm typecheck` passes with no errors
    - `pnpm check` passes (Biome lint)
    - `pnpm build` succeeds
    - Grep for "discord" in all modified files confirms integration
  </verify>
  <done>
    Discord channel is fully wired: notification dispatch sends rich embeds via sendDiscordEmbed, escalation routing resolves discord targets to the discord channel with webhookUrl destination, create target dialog allows selecting Discord type with webhook URL input, and targets table displays Discord targets with "(Discord Webhook)" destination label.
  </done>
</task>

</tasks>

<verification>
- `pnpm typecheck` — no TypeScript errors
- `pnpm check` — Biome lint passes
- `pnpm build` — production build succeeds
- All existing notification target types still work (no regressions in enum or switch statements)
- Discord target type is selectable in the UI and persists to DB
</verification>

<success_criteria>
- Discord appears as a target type option in the create target dialog
- Creating a Discord target with a webhook URL succeeds via tRPC
- Discord targets display correctly in the targets table with type badge and destination
- Discord targets in escalation policies resolve to the discord channel with rich embed delivery
- The sendDiscordEmbed function sends properly formatted Discord embeds with severity-colored borders
- All existing target types (email, slack, webhook, webpush) continue to work unchanged
</success_criteria>

<output>
After completion, create `.planning/quick/25-add-discord-embed-as-a-notification-targ/25-SUMMARY.md`
</output>
