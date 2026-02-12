---
phase: quick-35
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/app/(dashboard)/dashboard/schedules/_components/edit-schedule-dialog.tsx
  - src/app/(dashboard)/dashboard/schedules/_components/delete-schedule-dialog.tsx
  - src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
  - src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
  - src/app/(dashboard)/dashboard/schedules/_components/schedules-page-content.tsx
  - src/app/(dashboard)/dashboard/schedules/[id]/_components/schedule-detail-content.tsx
autonomous: true
must_haves:
  truths:
    - "Clicking Edit on a schedule in the list opens a pre-populated edit dialog"
    - "Clicking Edit Settings on the schedule detail page opens the same edit dialog"
    - "Editing schedule name/description/timezone and saving persists changes"
    - "Editing rotation teams/handoff time/start date and saving persists changes"
    - "Clicking Delete on a schedule shows confirmation and deletes on confirm"
  artifacts:
    - path: "src/app/(dashboard)/dashboard/schedules/_components/edit-schedule-dialog.tsx"
      provides: "Edit schedule dialog with pre-populated form using Zod schema validation"
    - path: "src/app/(dashboard)/dashboard/schedules/_components/delete-schedule-dialog.tsx"
      provides: "Delete confirmation dialog using AlertDialog pattern"
  key_links:
    - from: "edit-schedule-dialog.tsx"
      to: "schedules.update + schedules.updateRotation"
      via: "tRPC mutations"
      pattern: "api\\.schedules\\.(update|updateRotation)\\.useMutation"
    - from: "schedule-columns.tsx"
      to: "edit-schedule-dialog.tsx"
      via: "state + dialog props"
      pattern: "EditScheduleDialog"
    - from: "schedule-detail-content.tsx"
      to: "edit-schedule-dialog.tsx"
      via: "state + dialog props"
      pattern: "EditScheduleDialog"
---

<objective>
Implement schedule editing and deletion features so that the "Edit" actions in both the
schedule list table and schedule detail page open a pre-populated form dialog, and the
"Delete" action shows a confirmation dialog.

Purpose: Currently the Edit and Delete actions in the schedule UI are non-functional stubs.
This makes the schedule CRUD workflow complete.

Output: EditScheduleDialog, DeleteScheduleDialog components wired into list and detail views.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/api/routers/schedules.ts - tRPC router with existing `update`, `updateRotation`, and `delete` mutations
@src/app/(dashboard)/dashboard/schedules/_components/create-schedule-dialog.tsx - Form pattern to follow (Zod validation, state, UI structure)
@src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx - Table columns with stub ScheduleActions dropdown
@src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx - Table component
@src/app/(dashboard)/dashboard/schedules/_components/schedules-page-content.tsx - List page wrapper
@src/app/(dashboard)/dashboard/schedules/[id]/_components/schedule-detail-content.tsx - Detail page with stub "Edit Settings" button
@src/lib/schemas/schedules.ts - Zod schemas: timezoneSchema, handoffTimeSchema, teamIdsSchema
@src/app/(dashboard)/dashboard/teams/[teamId]/_components/archive-team-dialog.tsx - AlertDialog pattern for destructive actions
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create EditScheduleDialog and DeleteScheduleDialog components</name>
  <files>
    src/app/(dashboard)/dashboard/schedules/_components/edit-schedule-dialog.tsx
    src/app/(dashboard)/dashboard/schedules/_components/delete-schedule-dialog.tsx
  </files>
  <action>
**EditScheduleDialog** (`edit-schedule-dialog.tsx`):

Create a Dialog component following the exact pattern of `create-schedule-dialog.tsx` with these differences:

1. Props interface:
   - `open: boolean`, `onOpenChange: (open: boolean) => void`, `organizationId: string`
   - `schedule: { id: string; name: string; description: string | null; timezone: string; }` - schedule metadata to pre-populate
   - `layer: { handoffTime: string; rotationStartDate: Date; teams: Array<{ teamId: string; teamName: string; orderIndex: number }> } | null` - first layer data to pre-populate rotation fields (null if no layers)

2. Form fields (same as create dialog):
   - Name (required, validated with `z.string().min(1).max(255)`)
   - Description (optional)
   - Timezone (required, validated with `timezoneSchema` from `@/lib/schemas/schedules`)
   - Handoff Time (required, validated with `handoffTimeSchema` from `@/lib/schemas/schedules`)
   - Rotation Start Date (required)
   - Teams in Rotation (required, validated with `teamIdsSchema` from `@/lib/schemas/schedules`)

3. Pre-population: When the dialog opens, initialize all form state from the `schedule` and `layer` props. Use `useEffect` keyed on `open` and the schedule/layer props to reset form state when the dialog opens with new data.

4. Submission: On submit, call TWO mutations sequentially:
   - `api.schedules.update.useMutation` with `{ organizationId, scheduleId: schedule.id, name, description, timezone }` - only if schedule metadata fields changed
   - `api.schedules.updateRotation.useMutation` with `{ organizationId, scheduleId: schedule.id, teamIds, handoffTime, rotationStartDate }` - only if rotation fields changed
   - On success of both: toast.success("Schedule updated"), close dialog, invalidate `schedules.list` and `schedules.get`
   - On error: toast.error with the error message

5. Use the same timezone list helper (`commonTimezones`, `getUserTimezone`, `getAllTimezones`) as the create dialog. Extract or duplicate these -- duplicating is fine since they are small pure functions.

6. Use the same Zod validation approach (individual field validators with error state) as the create dialog.

7. Dialog title: "Edit Schedule". Description: "Update schedule settings and rotation configuration."

8. Submit button: "Save Changes" / "Saving..." when pending.

**DeleteScheduleDialog** (`delete-schedule-dialog.tsx`):

Create an AlertDialog component following the pattern in `archive-team-dialog.tsx`:

1. Props: `open: boolean`, `onOpenChange: (open: boolean) => void`, `scheduleId: string`, `scheduleName: string`, `organizationId: string`

2. Uses `api.schedules.delete.useMutation`. On success: toast.success("Schedule deleted"), invalidate `schedules.list`, redirect to `/dashboard/schedules` via `useRouter().push()`.

3. Title: "Delete schedule". Description: "Are you sure you want to delete **{scheduleName}**? This will permanently remove the schedule, all layers, team assignments, and overrides. This action cannot be undone."

4. Cancel button and destructive "Delete Schedule" / "Deleting..." button.
  </action>
  <verify>
    Run `pnpm typecheck` - no type errors in the new files.
    Run `pnpm check` - no lint errors.
  </verify>
  <done>
    EditScheduleDialog renders a pre-populated form matching the create dialog layout.
    DeleteScheduleDialog renders a confirmation dialog with destructive action.
    Both compile without type errors.
  </done>
</task>

<task type="auto">
  <name>Task 2: Wire edit and delete dialogs into schedule list and detail pages</name>
  <files>
    src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
    src/app/(dashboard)/dashboard/schedules/_components/schedules-table.tsx
    src/app/(dashboard)/dashboard/schedules/_components/schedules-page-content.tsx
    src/app/(dashboard)/dashboard/schedules/[id]/_components/schedule-detail-content.tsx
  </files>
  <action>
**schedule-columns.tsx** changes:

1. The `ScheduleActions` component currently takes `_scheduleId` and `scheduleName` but does nothing with the dropdown items. Update it to:
   - Accept additional props: `organizationId: string`, `onEdit: (scheduleId: string) => void`, `onDelete: (scheduleId: string, scheduleName: string) => void`
   - Remove the underscore prefix from `_scheduleId`
   - Wire the "Edit" DropdownMenuItem: `onClick={() => onEdit(scheduleId)}`
   - Wire the "Delete" DropdownMenuItem: `onClick={() => onDelete(scheduleId, scheduleName)}`

2. Update the `scheduleColumns` definition: Since the actions column now needs `organizationId`, `onEdit`, and `onDelete` callbacks, change `scheduleColumns` from a static array to a function: `export function getScheduleColumns(params: { organizationId: string; onEdit: (scheduleId: string) => void; onDelete: (scheduleId: string, scheduleName: string) => void }): ColumnDef<ScheduleListItem>[]`. It returns the same array but passes the callbacks to `ScheduleActions` in the actions cell renderer.

**schedules-table.tsx** changes:

1. Update `SchedulesTableProps` to accept `organizationId: string`, `onEdit: (scheduleId: string) => void`, and `onDelete: (scheduleId: string, scheduleName: string) => void`.
2. Replace the `scheduleColumns` import with `getScheduleColumns` and call `getScheduleColumns({ organizationId, onEdit, onDelete })` in the table config. Wrap in `useMemo` with deps `[organizationId, onEdit, onDelete]`.

**schedules-page-content.tsx** changes:

1. Add state: `editScheduleId: string | null`, `deleteScheduleId: string | null`, `deleteScheduleName: string`.
2. When `editScheduleId` is set, fetch the full schedule data using `api.schedules.get.useQuery({ organizationId, scheduleId: editScheduleId }, { enabled: !!editScheduleId })` to get the layers and teams for the edit dialog.
3. Render `<EditScheduleDialog>` passing the fetched schedule data and layer. Only open when `editScheduleId` is set and data is loaded.
4. Render `<DeleteScheduleDialog>` passing `deleteScheduleId` and `deleteScheduleName`.
5. Pass `onEdit={(id) => setEditScheduleId(id)}` and `onDelete={(id, name) => { setDeleteScheduleId(id); setDeleteScheduleName(name); }}` and `organizationId` to `<SchedulesTable>`.

**schedule-detail-content.tsx** changes:

1. Add state: `editDialogOpen: boolean` (default false).
2. Wire the "Edit Settings" button's onClick to `() => setEditDialogOpen(true)`.
3. Render `<EditScheduleDialog>` after the existing `<OverrideFormDialog>`, passing:
   - `open={editDialogOpen}`, `onOpenChange={setEditDialogOpen}`
   - `organizationId={activeOrganization.id}`
   - `schedule={{ id: scheduleId, name: schedule.name, description: schedule.description, timezone: schedule.timezone }}`
   - `layer={schedule.layers[0] ? { handoffTime: schedule.layers[0].handoffTime, rotationStartDate: schedule.layers[0].rotationStartDate, teams: schedule.layers[0].teams } : null}`
4. The query invalidation in the edit dialog will automatically refresh the detail page data.
  </action>
  <verify>
    Run `pnpm typecheck` - no type errors across all modified files.
    Run `pnpm check` - no lint errors.
    Run `pnpm build` - production build succeeds.
  </verify>
  <done>
    - Clicking "Edit" in the schedule list dropdown opens the EditScheduleDialog pre-populated with that schedule's data.
    - Clicking "Edit Settings" on the schedule detail page opens the EditScheduleDialog pre-populated with current schedule data.
    - Clicking "Delete" in the schedule list dropdown shows a confirmation dialog and deletes the schedule on confirm.
    - All form validations use Zod schemas from `@/lib/schemas/schedules`.
    - After successful edit, the list and detail views refresh with updated data.
    - After successful delete, the user is redirected to the schedules list.
  </done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes with no errors
2. `pnpm check` passes with no lint issues
3. `pnpm build` succeeds
4. Manual: Navigate to /dashboard/schedules, click the actions dropdown on a schedule, click Edit -- dialog opens with schedule data pre-populated
5. Manual: On a schedule detail page, click "Edit Settings" -- dialog opens with current data
6. Manual: Edit name/timezone and save -- changes reflected in list and detail
7. Manual: Click Delete on a schedule, confirm -- schedule removed, redirected to list
</verification>

<success_criteria>
- Edit and Delete actions are fully functional in both the schedule list and detail views
- Forms are pre-populated with current schedule data
- Zod schemas (timezoneSchema, handoffTimeSchema, teamIdsSchema) are used for validation
- tRPC mutations (update, updateRotation, delete) are called correctly
- UI follows existing dialog patterns in the codebase
- Build passes without errors
</success_criteria>

<output>
After completion, create `.planning/quick/35-implement-schedule-editing-feature-with-/35-SUMMARY.md`
</output>
