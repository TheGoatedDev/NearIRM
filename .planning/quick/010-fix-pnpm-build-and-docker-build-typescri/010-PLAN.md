---
phase: quick
plan: 010
type: execute
wave: 1
depends_on: []
files_modified:
  - src/types/tanstack-table.d.ts
  - src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
  - src/app/(dashboard)/dashboard/teams/_components/team-columns.tsx
autonomous: true

must_haves:
  truths:
    - "pnpm build completes without TypeScript errors"
    - "Docker build succeeds through builder stage"
    - "TanStack Table ColumnMeta type augmentation works for all column files"
  artifacts:
    - path: "src/types/tanstack-table.d.ts"
      provides: "Single shared ColumnMeta module augmentation"
      contains: "declare module"
  key_links:
    - from: "src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx"
      to: "src/types/tanstack-table.d.ts"
      via: "TypeScript module augmentation"
    - from: "src/app/(dashboard)/dashboard/teams/_components/team-columns.tsx"
      to: "src/types/tanstack-table.d.ts"
      via: "TypeScript module augmentation"
---

<objective>
Fix TypeScript duplicate declaration error breaking pnpm build and Docker build.

Purpose: Both `pnpm build` and Docker builds fail with "All declarations of 'ColumnMeta' must have identical type parameters" because two files have duplicate `declare module "@tanstack/react-table"` blocks.

Output: Single shared type declaration file, clean builds.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md

Root cause: TypeScript doesn't allow duplicate module augmentations even when identical.
- `src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx` (lines 26-32)
- `src/app/(dashboard)/dashboard/teams/_components/team-columns.tsx` (lines 23-29)

Both have identical:
```typescript
declare module "@tanstack/react-table" {
  interface ColumnMeta<_TData, _TValue> {
    className?: string;
  }
}
```
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create shared TanStack Table type declaration</name>
  <files>src/types/tanstack-table.d.ts</files>
  <action>
Create `src/types/tanstack-table.d.ts` with the ColumnMeta module augmentation:

```typescript
import "@tanstack/react-table";

declare module "@tanstack/react-table" {
  interface ColumnMeta<TData extends RowData, TValue> {
    className?: string;
  }
}
```

Note: Use `TData extends RowData` to match TanStack Table's actual type parameter constraint (not underscore-prefixed unused params).
  </action>
  <verify>File exists at src/types/tanstack-table.d.ts</verify>
  <done>Shared type declaration file created</done>
</task>

<task type="auto">
  <name>Task 2: Remove duplicate declarations from column files</name>
  <files>
    src/app/(dashboard)/dashboard/schedules/_components/schedule-columns.tsx
    src/app/(dashboard)/dashboard/teams/_components/team-columns.tsx
  </files>
  <action>
Remove the duplicate `declare module "@tanstack/react-table"` blocks from both files:

1. In `schedule-columns.tsx`: Remove lines 26-32 (the comment and declare module block)
2. In `team-columns.tsx`: Remove lines 23-29 (the comment and declare module block)

The shared declaration in `src/types/tanstack-table.d.ts` will be automatically picked up by TypeScript.
  </action>
  <verify>Neither file contains "declare module"</verify>
  <done>Duplicate declarations removed from both column files</done>
</task>

<task type="auto">
  <name>Task 3: Verify builds succeed</name>
  <files></files>
  <action>
Run `pnpm build` to verify:
1. TypeScript compilation succeeds (no ColumnMeta errors)
2. Next.js build completes

If build fails, check:
- Type declaration syntax matches TanStack Table's expected interface
- No other duplicate module augmentations exist
  </action>
  <verify>`pnpm build` exits with code 0</verify>
  <done>Build succeeds without TypeScript errors</done>
</task>

</tasks>

<verification>
- `pnpm build` completes successfully
- No "All declarations of 'ColumnMeta' must have identical type parameters" error
- Column meta className property still works in schedules and teams tables
</verification>

<success_criteria>
- TypeScript builds without errors
- Single shared type declaration exists
- No duplicate module augmentations in codebase
</success_criteria>

<output>
After completion, create `.planning/quick/010-fix-pnpm-build-and-docker-build-typescri/010-SUMMARY.md`
</output>
