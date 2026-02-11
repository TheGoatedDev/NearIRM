---
phase: quick-23
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/db/schema/policies.ts
  - src/server/db/schema/notifications.ts
  - src/server/api/routers/target.ts
  - src/server/api/routers/policies.ts
  - src/lib/policies/escalation.ts
  - src/components/app-sidebar.tsx
  - src/app/(dashboard)/dashboard/targets/page.tsx
  - src/app/(dashboard)/dashboard/targets/_components/targets-page-content.tsx
  - src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx
  - src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
  - src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx
  - src/app/(dashboard)/dashboard/policies/[id]/_components/policy-form.tsx
  - src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-step-card.tsx
  - src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-timeline.tsx
autonomous: true
---

<objective>
Create a dedicated notification targets management page at `/dashboard/targets` with a table view, CRUD operations, and integrate notification targets as a new escalation step type ("target") alongside the existing team/user/schedule types in the policy escalation chain.

Purpose: Currently notification targets have no dedicated management UI and cannot be used as escalation step targets. This enables users to manage notification targets (email, slack, webhook, webpush) in one place and use them directly in escalation policies for channel-specific alerting.

Output: New `/dashboard/targets` page with table + create dialog, updated policy form supporting "target" step type, updated schema and escalation engine to handle target-type steps.
</objective>

<context>
@.planning/STATE.md
@src/server/db/schema/policies.ts
@src/server/db/schema/notifications.ts
@src/server/api/routers/target.ts
@src/server/api/routers/policies.ts
@src/lib/policies/escalation.ts
@src/components/app-sidebar.tsx
@src/app/(dashboard)/dashboard/schedules/_components/schedules-page-content.tsx
@src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
@src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
@src/app/(dashboard)/dashboard/policies/[id]/_components/policy-form.tsx
@src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-step-card.tsx
@src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-timeline.tsx
@src/server/notifications/send.ts
@src/server/queue/workers/notification.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Update DB schema - add "target" to escalation step enum and add targetNotificationTargetId column</name>
  <files>
    src/server/db/schema/policies.ts
    src/server/db/schema/notifications.ts
  </files>
  <action>
In `src/server/db/schema/policies.ts`:

1. Update the `escalationTargetType` enum to include "target":
```typescript
export const escalationTargetType = mysqlEnum("escalation_target_type", [
  "team",
  "schedule",
  "user",
  "target",
]);
```

2. Add `targetNotificationTargetId` column to the `policyEscalationSteps` table, after `targetUserId`:
```typescript
targetNotificationTargetId: varchar("target_notification_target_id", { length: 24 }).references(
  () => notificationTargets.id,
),
```
This requires importing `notificationTargets` from `./notifications`. Be careful about circular imports: `notifications.ts` already imports `alertEscalations` from `./policies`. The new import goes the other direction (policies -> notifications). This creates a circular module reference. To handle this, use a lazy reference pattern or restructure. The simplest approach: since Drizzle supports string-based FK references with `sql` or since `notificationTargets` is defined before `alertEscalations` import in notifications.ts, the circular import should resolve fine at runtime because Node.js handles circular ESM imports by providing the already-executed exports. Test with `pnpm typecheck` after.

3. Update `policyEscalationStepsRelations` to add the `targetNotificationTarget` relation:
```typescript
targetNotificationTarget: one(notificationTargets, {
  fields: [policyEscalationSteps.targetNotificationTargetId],
  references: [notificationTargets.id],
}),
```

In `src/server/db/schema/notifications.ts`:
- No changes needed to the schema itself (the FK reference goes from policies -> notifications, not the other direction).
- However, add a `policyEscalationSteps` relation to `notificationTargetsRelations` if desired for bidirectional queries:
```typescript
escalationSteps: many(policyEscalationSteps),
```
This will require importing `policyEscalationSteps` from `./policies`. Since `notifications.ts` already imports from `./policies`, this should be fine.

After changes, run `pnpm db:push` to sync schema to database.
  </action>
  <verify>
`pnpm typecheck` passes. `pnpm db:push` completes without errors. The new column exists in the database.
  </verify>
  <done>
`policyEscalationSteps` table has `targetNotificationTargetId` nullable FK column. `escalation_target_type` enum includes "target". Relations are properly defined.
  </done>
</task>

<task type="auto">
  <name>Task 2: Update target tRPC router - add update mutation and getById query</name>
  <files>
    src/server/api/routers/target.ts
  </files>
  <action>
Add two new procedures to `targetRouter`:

1. `getById` query (orgGuard): Takes `organizationId` + `id`, returns single target or throws NOT_FOUND.
```typescript
getById: orgGuard
  .input(z.object({
    organizationId: z.string().min(1),
    id: z.string().min(1),
  }))
  .query(async ({ ctx, input }) => {
    const target = await ctx.db.query.notificationTargets.findFirst({
      where: and(
        eq(notificationTargets.id, input.id),
        eq(notificationTargets.organizationId, input.organizationId),
      ),
    });
    if (!target) {
      throw new TRPCError({ code: "NOT_FOUND" });
    }
    return target;
  }),
```

2. `update` mutation (orgGuardWithSubscription): Takes `organizationId`, `id`, optional `name`, optional `enabled` boolean, optional type+config (same discriminated union as create). Validates the target exists and belongs to org before updating.
```typescript
update: orgGuardWithSubscription
  .input(z.object({
    organizationId: z.string().min(1),
    id: z.string().min(1),
    name: z.string().min(1).optional(),
    enabled: z.boolean().optional(),
  }))
  .mutation(async ({ ctx, input }) => {
    // Verify target belongs to org
    const existing = await ctx.db.query.notificationTargets.findFirst({
      where: and(
        eq(notificationTargets.id, input.id),
        eq(notificationTargets.organizationId, input.organizationId),
      ),
    });
    if (!existing) {
      throw new TRPCError({ code: "NOT_FOUND" });
    }
    const updateData: Record<string, unknown> = {};
    if (input.name !== undefined) updateData.name = input.name;
    if (input.enabled !== undefined) updateData.enabled = input.enabled;
    if (Object.keys(updateData).length === 0) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "No updates provided" });
    }
    await ctx.db.update(notificationTargets)
      .set(updateData)
      .where(eq(notificationTargets.id, input.id));
    return { success: true };
  }),
```

Import `and` from drizzle-orm if not already imported (it is already imported).
  </action>
  <verify>
`pnpm typecheck` passes. The new `target.update` and `target.getById` procedures are available on the router.
  </verify>
  <done>
Target router has `list`, `create`, `getById`, `update`, and `delete` procedures covering full CRUD.
  </done>
</task>

<task type="auto">
  <name>Task 3: Update policies router - accept "target" as escalation step targetType</name>
  <files>
    src/server/api/routers/policies.ts
  </files>
  <action>
1. Update `escalationStepSchema` to include "target" in the targetType enum:
```typescript
const escalationStepSchema = z.object({
  targetType: z.enum(["team", "schedule", "user", "target"]),
  targetTeamId: z.string().optional(),
  targetScheduleId: z.string().optional(),
  targetUserId: z.string().optional(),
  targetNotificationTargetId: z.string().optional(),
  timeoutMinutes: z.number().int().min(1).max(1440),
  notificationTier: z.enum(["standard", "important", "critical"]).default("standard"),
});
```

2. In the `updateSteps` mutation's validation loop, add a validation case for "target" type:
```typescript
if (step.targetType === "target" && step.targetNotificationTargetId) {
  const target = await ctx.db.query.notificationTargets.findFirst({
    where: and(
      eq(notificationTargets.id, step.targetNotificationTargetId),
      eq(notificationTargets.organizationId, input.organizationId),
    ),
  });
  if (!target) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Notification target ${step.targetNotificationTargetId} not found in organization`,
    });
  }
}
```

3. In both `create` and `updateSteps` mutations where step values are built, include the new field:
```typescript
targetNotificationTargetId: step.targetNotificationTargetId,
```
Add this to the object in the `.map()` calls where `stepValues` are constructed.

4. Import `notificationTargets` from `@/server/db/schema/notifications` at the top of the file.
  </action>
  <verify>
`pnpm typecheck` passes. Creating/updating policies with `targetType: "target"` and a `targetNotificationTargetId` works via the API.
  </verify>
  <done>
Policies router accepts "target" as a valid escalation step type, validates the notification target exists in the org, and persists `targetNotificationTargetId` to the database.
  </done>
</task>

<task type="auto">
  <name>Task 4: Update escalation engine - handle "target" step type in resolveEscalationTarget</name>
  <files>
    src/lib/policies/escalation.ts
  </files>
  <action>
In the `resolveEscalationTarget` function, add a new branch for `step.targetType === "target"` BEFORE the final `throw new Error` line.

When the step type is "target", we bypass user preference resolution entirely. Instead, we look up the notification target's type and config directly and send to it.

1. Import `notificationTargets` from `@/server/db/schema/notifications`:
```typescript
import { notificationTargets } from "@/server/db/schema/notifications";
```

2. Add the "target" branch:
```typescript
if (step.targetType === "target") {
  if (!step.targetNotificationTargetId) {
    throw new Error(
      `Step ${step.id} has targetType "target" but no targetNotificationTargetId`,
    );
  }

  const target = await db.query.notificationTargets.findFirst({
    where: eq(notificationTargets.id, step.targetNotificationTargetId),
  });

  if (!target || !target.enabled) {
    // Target deleted or disabled - skip silently
    return [];
  }

  // Map notification target type to channel and destination
  const config = target.config as Record<string, unknown>;
  let channel: string;
  let destination: string;

  switch (target.type) {
    case "email":
      channel = "email";
      destination = (config as { email: string }).email;
      break;
    case "slack":
      channel = "slack";
      destination = (config as { webhookUrl: string }).webhookUrl;
      break;
    case "webhook":
      channel = "webhook";
      destination = (config as { url: string }).url;
      break;
    case "webpush":
      channel = "push";
      destination = JSON.stringify({
        endpoint: (config as { endpoint: string }).endpoint,
        keys: (config as { keys: { p256dh: string; auth: string } }).keys,
      });
      break;
    default:
      throw new Error(`Unknown notification target type: ${target.type}`);
  }

  // For notification targets, we don't have a specific user.
  // Use the target's createdById as the "user" for delivery tracking.
  // This is a reasonable default since notification targets are org-level resources.
  return [
    {
      userId: target.createdById,
      channel,
      destination,
      usedFallback: false,
    },
  ];
}
```

NOTE: The notification delivery system requires a `userId` for delivery tracking (see `sendNotification` in `src/server/notifications/send.ts`). For notification targets, we use `createdById` as the tracking user. This is acceptable because notification targets (webhook, slack) are org-level resources, not user-specific. The userId is primarily used for delivery record creation.

3. Update the JSDoc for `resolveEscalationTarget` to document the fourth target type:
```
* - target: Direct notification target (email, slack, webhook, webpush)
```
  </action>
  <verify>
`pnpm typecheck` passes. The escalation engine can resolve "target" type steps to notification targets.
  </verify>
  <done>
Escalation engine handles all four target types: user, team, schedule, and target. When a "target" step executes, it looks up the notification target's config and sends directly to the configured channel/destination.
  </done>
</task>

<task type="auto">
  <name>Task 5: Create /dashboard/targets page with table view</name>
  <files>
    src/app/(dashboard)/dashboard/targets/page.tsx
    src/app/(dashboard)/dashboard/targets/_components/targets-page-content.tsx
    src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx
    src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx
  </files>
  <action>
Follow the exact pattern from the schedules page (`src/app/(dashboard)/dashboard/schedules/`).

**`src/app/(dashboard)/dashboard/targets/page.tsx`:**
Server component with metadata. Renders `<TargetsPageContent />`.
```typescript
import type { Metadata } from "next";
import { TargetsPageContent } from "./_components/targets-page-content";

export const metadata: Metadata = {
  title: "Notification Targets",
  description: "Manage your notification targets",
};

export default function TargetsPage() {
  return <TargetsPageContent />;
}
```

**`src/app/(dashboard)/dashboard/targets/_components/targets-page-content.tsx`:**
"use client" component. Pattern from `schedules-page-content.tsx`:
- Uses `authClient.useActiveOrganization()` for org context
- Uses `useSetPageHeader` with breadcrumbs: Dashboard > Notification Targets
- Queries `api.target.list` with organizationId
- Shows "No organization selected" state if no org
- Shows skeleton loading state
- Shows empty state with "No notification targets yet" message + create button
- Shows `<TargetsTable>` when data exists
- Has create button in header that opens `<CreateTargetDialog>`
- Import CreateTargetDialog from `./create-target-dialog`

**`src/app/(dashboard)/dashboard/targets/_components/target-columns.tsx`:**
"use client" column definitions for TanStack React Table. Follow `schedule-columns.tsx` pattern.

Define interface:
```typescript
export interface TargetListItem {
  id: string;
  name: string;
  type: "email" | "webpush" | "slack" | "webhook";
  config: unknown;
  enabled: boolean;
  createdAt: Date;
}
```

Define columns:
1. **Name** - sortable, font-medium. Show the target name.
2. **Type** - Badge with the channel type. Use variant="secondary". Capitalize first letter.
3. **Destination** - Extract destination from config based on type: email shows email address, slack shows "(Slack Webhook)", webhook shows URL (truncated), webpush shows "(Web Push)". Use `text-muted-foreground text-sm`. Hidden on mobile with `meta: { className: "hidden md:table-cell" }`.
4. **Status** - Badge: enabled = "Active" (variant="default"), disabled = "Inactive" (variant="outline"). Same pattern as schedule isActive column.
5. **Actions** - DropdownMenu with "Toggle Enable/Disable" and "Delete" options. The actions column needs `organizationId` prop passed via a wrapper component or closure. Use a `TargetActions` component that takes `targetId`, `targetName`, `enabled`, `organizationId` props. The toggle calls `api.target.update.useMutation` to flip `enabled`. Delete calls `api.target.delete.useMutation` with a confirmation (use window.confirm for simplicity). Both invalidate `api.target.list` on success and show toast.

NOTE: The actions component needs access to tRPC hooks. Since column definitions can't use hooks directly, use the same pattern as schedule-columns: define a separate function component `TargetActions` within the file that uses hooks, and render it from the cell.

However, `organizationId` is needed. Pass it by adding it to `TargetListItem` or by using a context/prop approach. Simplest: add `organizationId` to `TargetListItem` (the page content will map it in).

**`src/app/(dashboard)/dashboard/targets/_components/targets-table.tsx`:**
"use client". Follow `schedules-table.tsx` pattern exactly:
- Takes `data: TargetListItem[]` prop
- Uses `useReactTable` with `getCoreRowModel`, `getSortedRowModel`
- Renders Table/TableHeader/TableBody with `flexRender`
- NO row click navigation (targets don't have detail pages)
- Empty state: "No results."
  </action>
  <verify>
`pnpm typecheck` passes. Navigate to `/dashboard/targets` and see the table with columns for Name, Type, Destination, Status, Actions.
  </verify>
  <done>
`/dashboard/targets` page renders a table of all notification targets with sortable columns, type badges, destination display, enabled status, and action dropdown for toggle/delete.
  </done>
</task>

<task type="auto">
  <name>Task 6: Create target dialog for the targets page</name>
  <files>
    src/app/(dashboard)/dashboard/targets/_components/create-target-dialog.tsx
  </files>
  <action>
Create a "use client" dialog component for creating notification targets. Use Shadcn Dialog + form pattern.

Props: `open: boolean`, `onOpenChange: (open: boolean) => void`, `organizationId: string`

Form fields:
1. **Name** (required) - Input, min 1 char
2. **Type** (required) - Select with options: Email, Slack, Webhook, Web Push
3. **Config fields** (conditional on type):
   - Email: `email` input (type="email")
   - Slack: `webhookUrl` input (type="url", placeholder="https://hooks.slack.com/...")
   - Webhook: `url` input (type="url", placeholder="https://...")
   - Web Push: `endpoint` input (type="url"), `p256dh` input, `auth` input

On submit:
- Call `api.target.create.useMutation` with the form data matching the discriminated union shape expected by the router
- On success: toast.success("Target created"), invalidate `api.target.list`, close dialog, reset form
- On error: toast.error with message

Use controlled form state with useState (matching the pattern in policy-form.tsx). Reset all fields when dialog closes.

Import from Shadcn: Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, Button, Input, Label, Select/SelectTrigger/SelectValue/SelectContent/SelectItem.
  </action>
  <verify>
`pnpm typecheck` passes. Opening the create dialog, filling in fields, and submitting creates a target that appears in the table.
  </verify>
  <done>
Create target dialog works for all four notification target types (email, slack, webhook, webpush) with proper form validation and tRPC mutation.
  </done>
</task>

<task type="auto">
  <name>Task 7: Add Targets link to sidebar navigation</name>
  <files>
    src/components/app-sidebar.tsx
  </files>
  <action>
In `src/components/app-sidebar.tsx`:

1. Import the `Crosshair` icon from lucide-react (or `Radio` or `Bell` - use `Bell` as it represents notifications well, but check it's not already used. `Bell` is NOT in the current imports. Alternatively use `Target` from lucide-react). Use `Crosshair` as it's semantically closest to "notification targets" and distinct from other icons in the nav.

Actually, looking at the existing icons: AlertTriangle (Alerts), Calendar (Schedules), Shield (Policies), Users (Teams), Settings, LayoutDashboard. Use `Radio` from lucide-react which represents broadcasting/notifications well and is visually distinct.

2. Add the targets nav item to the `navItems` array, positioned between "Policies" and "Settings":
```typescript
{
  title: "Targets",
  icon: Radio,
  href: "/dashboard/targets",
},
```

The full order should be: Dashboard, Teams, Alerts, Schedules, Policies, Targets, Settings.
  </action>
  <verify>
`pnpm typecheck` passes. The sidebar shows "Targets" link between Policies and Settings. Clicking it navigates to `/dashboard/targets`.
  </verify>
  <done>
Sidebar navigation includes "Targets" link with Radio icon, positioned logically after Policies.
  </done>
</task>

<task type="auto">
  <name>Task 8: Update policy form and escalation step card to support "target" step type</name>
  <files>
    src/app/(dashboard)/dashboard/policies/[id]/_components/policy-form.tsx
    src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-step-card.tsx
    src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-timeline.tsx
  </files>
  <action>
**`src/app/(dashboard)/dashboard/policies/[id]/_components/policy-form.tsx`:**

1. Update the `StepData` interface to include "target":
```typescript
export interface StepData {
  targetType: "team" | "schedule" | "user" | "target";
  targetId: string;
  timeoutMinutes: number;
  notificationTier: "standard" | "important" | "critical";
}
```

2. Update `escalationStepsToStepData` to handle "target" type. Add a case for targetType === "target" that reads `step.targetNotificationTargetId`:
```typescript
targetId:
  step.targetType === "team"
    ? (step.targetTeamId ?? "")
    : step.targetType === "schedule"
      ? (step.targetScheduleId ?? "")
      : step.targetType === "user"
        ? (step.targetUserId ?? "")
        : (step.targetNotificationTargetId ?? ""),
```

Also update the `PolicyFormProps.policy.escalationSteps` array type to include `targetNotificationTargetId: string | null`.

3. Update `stepDataToApiFormat` to map "target" type:
```typescript
function stepDataToApiFormat(steps: StepData[]) {
  return steps.map((step) => ({
    targetType: step.targetType,
    targetTeamId: step.targetType === "team" ? step.targetId : undefined,
    targetScheduleId: step.targetType === "schedule" ? step.targetId : undefined,
    targetUserId: step.targetType === "user" ? step.targetId : undefined,
    targetNotificationTargetId: step.targetType === "target" ? step.targetId : undefined,
    timeoutMinutes: step.timeoutMinutes,
    notificationTier: step.notificationTier,
  }));
}
```

**`src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-timeline.tsx`:**

1. Add a query for notification targets:
```typescript
const { data: targets, isPending: targetsLoading } =
  api.target.list.useQuery(
    { organizationId },
    { enabled: Boolean(organizationId) },
  );
```

2. Update `isLoading` to include `targetsLoading`.

3. Pass `targets` to each `EscalationStepCard`:
```typescript
targets={targets ?? []}
```

**`src/app/(dashboard)/dashboard/policies/[id]/_components/escalation-step-card.tsx`:**

1. Add `targets` to `EscalationStepCardProps`:
```typescript
targets: Array<{ id: string; name: string; type: string }>;
```

2. Update `getTargetOptions` to handle "target" type:
```typescript
case "target":
  return targets.map((t) => ({
    id: t.id,
    label: `${t.name} (${t.type})`,
  }));
```

3. Add "Notification Target" option to the target type Select:
```typescript
<SelectItem value="target">Notification Target</SelectItem>
```

4. Update the dynamic label for the target selection field:
```typescript
{step.targetType === "team"
  ? "Team"
  : step.targetType === "schedule"
    ? "Schedule"
    : step.targetType === "user"
      ? "User"
      : "Notification Target"}
```
  </action>
  <verify>
`pnpm typecheck` passes. When editing/creating a policy, the escalation step card shows "Notification Target" as an option in the "Notify" dropdown. Selecting it populates the target selector with notification targets from the org. Saving the policy correctly persists the target type step.
  </verify>
  <done>
Policy form fully supports "target" as a fourth escalation step type. Users can select notification targets directly in escalation chains. The form correctly serializes/deserializes the target type for create and edit flows.
  </done>
</task>

<task type="auto">
  <name>Task 9: Sync database schema and verify full flow</name>
  <files></files>
  <action>
1. Run `pnpm db:push` to ensure the schema changes are applied to the database.
2. Run `pnpm typecheck` to verify all TypeScript compiles correctly.
3. Run `pnpm check` to verify Biome linting passes (sorted imports, etc).
4. Run `pnpm check:write` if there are any auto-fixable Biome issues.
5. Run `pnpm build` to verify the production build succeeds.
  </action>
  <verify>
All commands pass without errors: `pnpm db:push`, `pnpm typecheck`, `pnpm check`, `pnpm build`.
  </verify>
  <done>
Full build pipeline passes. Schema is synced. All TypeScript types are correct. Biome lint is clean. The feature is ready for manual testing.
  </done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes
2. `pnpm check` passes
3. `pnpm build` succeeds
4. `/dashboard/targets` page loads and shows notification targets table
5. Create target dialog works for all 4 types (email, slack, webhook, webpush)
6. Toggle enable/disable works from the actions menu
7. Delete works from the actions menu
8. "Targets" appears in the sidebar navigation
9. Policy form shows "Notification Target" as a step type option
10. Selecting "Notification Target" in a policy step shows org targets in the dropdown
11. Creating/editing a policy with a "target" step type persists correctly
</verification>

<success_criteria>
- New `/dashboard/targets` page displays all notification targets in a sortable table
- Users can create, toggle, and delete notification targets from the dedicated page
- "Targets" appears in the sidebar navigation between Policies and Settings
- Policy escalation steps support "Notification Target" as a fourth target type
- The escalation engine correctly resolves "target" step types to their configured channels
- All TypeScript, lint, and build checks pass
</success_criteria>

<output>
After completion, create `.planning/quick/23-create-separate-notification-targets-pag/23-SUMMARY.md`
</output>
