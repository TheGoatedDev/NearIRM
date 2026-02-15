---
phase: quick-42
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/notifications/senders.ts
  - src/server/notifications/send.ts
autonomous: true
must_haves:
  truths:
    - "Discord embed includes an acknowledge link users can click"
    - "Discord embed shows source, labels, and organization name for context"
    - "Discord embed uses author field for org branding and has better visual hierarchy"
    - "Alert IDs are truncated for readability in Discord"
    - "Existing webhook/slack/push senders continue to work unchanged"
  artifacts:
    - path: "src/server/notifications/senders.ts"
      provides: "Enhanced Discord embed with ackUrl, org name, source, labels, truncated ID"
    - path: "src/server/notifications/send.ts"
      provides: "Passes extended data to Discord sender"
  key_links:
    - from: "src/server/notifications/send.ts"
      to: "src/server/notifications/senders.ts"
      via: "sendDiscordEmbed call with extended payload"
      pattern: "sendDiscordEmbed\\(destination"
---

<objective>
Improve the Discord embedded notification aesthetics and usefulness.

Purpose: Discord notifications currently show minimal info (title, body, severity, alert ID). Users need an acknowledge link, source context, org branding, and better visual hierarchy to act on alerts directly from Discord.

Output: Enhanced Discord embed with acknowledge URL, source/labels, org name in author field, and truncated alert IDs.
</objective>

<execution_context>
@/Users/thomasburridge/.ccs/instances/personal/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.ccs/instances/personal/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/notifications/senders.ts
@src/server/notifications/send.ts
@prisma/app.prisma (Alert model: alertname, severity, labels Json, annotations Json, source, organizationId)
@prisma/auth.prisma (Organization model: id, name, slug, logo)
</context>

<tasks>

<task type="auto">
  <name>Task 1: Extend Discord sender signature and build rich embed</name>
  <files>src/server/notifications/senders.ts</files>
  <action>
Create a new `DiscordEmbedPayload` interface specific to the Discord sender (do NOT modify the shared `WebhookPayload` type). The new interface extends what Discord needs:

```typescript
interface DiscordEmbedPayload {
  title: string;
  body: string;
  severity: string;
  alertId: string;
  organizationName: string;
  source: string;
  labels?: Record<string, string>;
  ackUrl: string;
}
```

Update `sendDiscordEmbed` to accept `DiscordEmbedPayload` instead of `WebhookPayload`. Build a richer embed:

1. **Author field** for org branding:
   ```typescript
   author: { name: payload.organizationName }
   ```

2. **Description** - Include the alert body followed by a clickable acknowledge link on its own line:
   ```
   {body}

   [Acknowledge Alert]({ackUrl})
   ```
   Discord markdown renders `[text](url)` as a clickable link in embed descriptions.

3. **Fields** - Restructure for better visual hierarchy:
   - "Severity" (inline: true) - Use severity emoji prefix: critical = RED_CIRCLE (unicode \ud83d\udd34), high/warning = ORANGE_CIRCLE (unicode \ud83d\udfe0), medium = BLUE_CIRCLE (unicode \ud83d\udd35), low/info = GREEN_CIRCLE (unicode \ud83d\udfe2), default = WHITE_CIRCLE (unicode \u26aa)
   - "Source" (inline: true) - `payload.source`
   - "Alert ID" (inline: false) - Truncate to first 8 chars with backtick formatting: `` `${payload.alertId.slice(0, 8)}...` ``
   - If `payload.labels` has entries (and is not empty), add a "Labels" field (inline: false) with key=value pairs joined by ", " (limit to first 5 labels to avoid embed overflow)

4. **Keep existing**: color mapping, timestamp, footer ("NEAR IRM").

5. The rest of the function (fetch call, error handling) stays the same.
  </action>
  <verify>Run `pnpm typecheck` to confirm no type errors from the signature change.</verify>
  <done>sendDiscordEmbed accepts DiscordEmbedPayload with ackUrl, organizationName, source, labels. Embed includes author, acknowledge link in description, emoji-prefixed severity, source field, truncated alert ID, and optional labels field.</done>
</task>

<task type="auto">
  <name>Task 2: Pass extended data from send.ts to Discord sender</name>
  <files>src/server/notifications/send.ts</files>
  <action>
In the `sendNotification` function, update the `case "discord":` block to:

1. Fetch the organization name. The alert already has `organizationId`. Add a query to fetch the org name:
   ```typescript
   const org = await db.organization.findFirst({
     where: { id: alert.organizationId },
     select: { name: true },
   });
   ```
   Place this query INSIDE the `case "discord"` block so it only runs for Discord notifications (avoid extra DB calls for other channels).

2. Build labels object from `alert.labels` - it's a `Json` type. Cast it safely:
   ```typescript
   const labels = (alert.labels && typeof alert.labels === "object" && !Array.isArray(alert.labels))
     ? (alert.labels as Record<string, string>)
     : undefined;
   ```

3. Call `sendDiscordEmbed` with the new payload shape:
   ```typescript
   await sendDiscordEmbed(destination, {
     title,
     body,
     severity,
     alertId,
     organizationName: org?.name ?? "Unknown Organization",
     source: alert.source,
     labels,
     ackUrl,
   });
   ```

4. The `ackUrl` is already generated earlier in the function (line 144). It is available in scope for the discord case.

5. Do NOT change any other channel's case block. The shared `WebhookPayload` type remains untouched for slack/webhook/push.
  </action>
  <verify>Run `pnpm typecheck` to confirm no type errors. Run `pnpm check` to confirm no lint issues.</verify>
  <done>Discord case passes organizationName, source, labels, and ackUrl to sendDiscordEmbed. No other channels affected. Types check clean.</done>
</task>

</tasks>

<verification>
- `pnpm typecheck` passes with no errors
- `pnpm check` passes with no lint warnings
- `pnpm build` succeeds (confirms no runtime import issues)
- Review the embed structure manually: author shows org name, description has ack link, fields include emoji severity + source + truncated ID + optional labels
</verification>

<success_criteria>
- Discord embeds include an acknowledge link in the description
- Org name appears in the embed author field
- Source and labels (when present) are shown as fields
- Alert ID is truncated to 8 chars for readability
- Severity field has emoji prefix for visual scanning
- No changes to WebhookPayload type or other channel senders
- All type checks and lint checks pass
</success_criteria>

<output>
After completion, create `.planning/quick/42-improve-aesthetics-of-discord-embedded-n/42-SUMMARY.md`
</output>
