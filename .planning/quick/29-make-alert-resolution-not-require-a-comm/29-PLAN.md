---
phase: quick-29
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/server/alerts/resolve.ts
  - src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx
  - src/app/(dashboard)/dashboard/alerts/[id]/_components/resolve-dialog.tsx
autonomous: true
must_haves:
  truths:
    - "Clicking Resolve on an alert detail page resolves it immediately without requiring a comment"
    - "User can still optionally add a comment when resolving via the dialog"
    - "Bulk resolve continues to work without comments"
  artifacts:
    - path: "src/server/alerts/resolve.ts"
      provides: "Alert resolution logic with optional comment"
    - path: "src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx"
      provides: "Resolve button that resolves directly on click"
  key_links:
    - from: "src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx"
      to: "api.alert.resolve"
      via: "resolveMutation.mutate"
      pattern: "resolveMutation\\.mutate"
---

<objective>
Make alert resolution not require a comment. Currently, the backend enforces that manual resolution must include a comment, and the UI opens a dialog to collect one. Change this so clicking "Resolve" resolves the alert immediately, with an optional comment path available but not required.

Purpose: Reduce friction when resolving alerts -- most resolutions don't need an explanation.
Output: Updated resolve logic and UI that resolves on click without mandatory comment.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/server/alerts/resolve.ts
@src/server/api/routers/alert.ts
@src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx
@src/app/(dashboard)/dashboard/alerts/[id]/_components/resolve-dialog.tsx
@src/app/(dashboard)/dashboard/alerts/_components/bulk-actions-bar.tsx
</context>

<tasks>

<task type="auto">
  <name>Task 1: Remove mandatory comment requirement from backend and simplify UI to resolve on click</name>
  <files>
    src/server/alerts/resolve.ts
    src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx
  </files>
  <action>
1. In `src/server/alerts/resolve.ts`:
   - Remove the early return check on lines 50-53 that enforces `source === "manual" && !options?.comment`. Comment is now optional for all sources.
   - Update the JSDoc comment on line 35 ("Manual resolution requires comment") to say "Manual resolution optionally includes comment".

2. In `src/app/(dashboard)/dashboard/alerts/[id]/_components/alert-actions.tsx`:
   - Change the Resolve button behavior: instead of opening the ResolveDialog (`setResolveDialogOpen(true)`), directly call `resolveMutation.mutate({ alertId })` (no comment needed).
   - Remove the `ResolveDialog` import, the `resolveDialogOpen` state, and the `<ResolveDialog>` JSX from both the acknowledged and firing render paths.
   - Remove the `handleResolve` callback since it's no longer needed.
   - Keep the `resolveMutation` definition and its optimistic update logic unchanged.
   - Update the Resolve button in the acknowledged state (line 127-134) to call `resolveMutation.mutate({ alertId })` on click directly.
   - Update the Resolve button in the firing state (line 157-163) to call `resolveMutation.mutate({ alertId })` on click directly.
   - The `onSuccess` handler already closes the dialog and shows toast -- update it to just show the toast (remove `setResolveDialogOpen(false)` since the dialog no longer exists).
  </action>
  <verify>
    Run `pnpm typecheck` to verify no TypeScript errors from the changes.
  </verify>
  <done>
    - Backend `resolveAlert("manual")` succeeds without a comment
    - Resolve buttons in alert detail page trigger resolution directly on click without opening a dialog
    - No TypeScript errors
  </done>
</task>

<task type="auto">
  <name>Task 2: Clean up unused ResolveDialog component</name>
  <files>
    src/app/(dashboard)/dashboard/alerts/[id]/_components/resolve-dialog.tsx
  </files>
  <action>
Delete the file `src/app/(dashboard)/dashboard/alerts/[id]/_components/resolve-dialog.tsx` since it is no longer imported or used anywhere. The bulk actions bar already resolves without a dialog, and the single alert page now resolves directly on button click.

Verify no other files import from this path:
- Search for "resolve-dialog" across the codebase to confirm no other imports exist.
  </action>
  <verify>
    Run `pnpm typecheck` to confirm no broken imports. Search codebase for "resolve-dialog" to confirm zero references.
  </verify>
  <done>
    - `resolve-dialog.tsx` is deleted
    - No remaining imports reference it
    - `pnpm typecheck` passes cleanly
  </done>
</task>

</tasks>

<verification>
- `pnpm typecheck` passes with no errors
- `pnpm check` passes (Biome lint)
- No references to `resolve-dialog` remain in the codebase
</verification>

<success_criteria>
- Alert resolution works without requiring a comment in both single and bulk resolve flows
- The resolve dialog component is removed
- All type checks and lint checks pass
</success_criteria>

<output>
After completion, create `.planning/quick/29-make-alert-resolution-not-require-a-comm/29-SUMMARY.md`
</output>
