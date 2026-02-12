---
phase: quick-33
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - src/lib/schemas/enums.ts
  - src/lib/schemas/targets.ts
autonomous: true
must_haves:
  truths:
    - "All 13 Prisma-derived enum arrays and types in enums.ts are sourced from generated Zod schemas, not hardcoded"
    - "LABEL_MATCHER_OPERATORS and TEAM_ROLES remain as manual definitions (not Prisma enums)"
    - "All existing imports from @/lib/schemas/enums continue to work with identical types"
    - "targets.ts discriminated union references generated enum values instead of hardcoded string literals"
    - "TypeScript compilation passes with no errors"
  artifacts:
    - path: "src/lib/schemas/enums.ts"
      provides: "Re-exports enum arrays and types derived from generated Prisma Zod schemas"
      contains: "AlertSeveritySchema"
    - path: "src/lib/schemas/targets.ts"
      provides: "Discriminated union using generated enum values"
      contains: "NotificationTargetTypeSchema"
  key_links:
    - from: "src/lib/schemas/enums.ts"
      to: "src/lib/schemas/generated/schemas/enums/*.schema.ts"
      via: "import and .options derivation"
      pattern: "Schema\\.options"
    - from: "src/lib/schemas/targets.ts"
      to: "src/lib/schemas/enums.ts"
      via: "import of NOTIFICATION_TARGET_TYPES"
      pattern: "NOTIFICATION_TARGET_TYPES"
---

<objective>
Replace hand-written enum constant arrays in `src/lib/schemas/enums.ts` with derivations from the auto-generated Prisma Zod schemas, and update `src/lib/schemas/targets.ts` to reference the generated enum values instead of hardcoded string literals.

Purpose: Eliminate drift between Prisma schema and runtime enum definitions. When the Prisma schema changes and `pnpm db:generate` runs, the enum values propagate automatically instead of requiring manual updates to enums.ts.
Output: Updated `enums.ts` and `targets.ts` that derive from generated schemas.
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@src/lib/schemas/enums.ts
@src/lib/schemas/targets.ts
@src/lib/schemas/generated/schemas/enums/AlertSeverity.schema.ts (example of generated schema format)
@src/lib/schemas/generated/schemas/enums/NotificationTargetType.schema.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rewrite enums.ts to derive from generated Prisma Zod schemas</name>
  <files>src/lib/schemas/enums.ts</files>
  <action>
Rewrite `src/lib/schemas/enums.ts` to import the 13 generated Zod enum schemas and derive the constant arrays and types from them instead of hardcoding values.

For each of the 13 Prisma enums, follow this pattern:
```ts
import { AlertSeveritySchema } from "@/lib/schemas/generated/schemas/enums/AlertSeverity.schema";
export const ALERT_SEVERITIES = AlertSeveritySchema.options;
export type AlertSeverity = z.infer<typeof AlertSeveritySchema>;
```

The full mapping of imports:
- AlertSeveritySchema -> ALERT_SEVERITIES / AlertSeverity
- AlertStateSchema -> ALERT_STATES / AlertState
- IntegrationTypeSchema -> INTEGRATION_TYPES / IntegrationType
- NotificationTargetTypeSchema -> NOTIFICATION_TARGET_TYPES / NotificationTargetType
- EscalationTargetTypeSchema -> ESCALATION_TARGET_TYPES / EscalationTargetType
- NotificationTierSchema -> NOTIFICATION_TIERS / NotificationTier
- EscalationStatusSchema -> ESCALATION_STATUSES / EscalationStatus
- ReAckBehaviorSchema -> RE_ACK_BEHAVIORS / ReAckBehavior
- NotificationChannelSchema -> NOTIFICATION_CHANNELS / NotificationChannel
- RotationTypeSchema -> ROTATION_TYPES / RotationType
- OverrideStatusSchema -> OVERRIDE_STATUSES / OverrideStatus
- DeliveryStatusSchema -> DELIVERY_STATUSES / DeliveryStatus
- AlertDeliveryStatusSchema -> ALERT_DELIVERY_STATUSES / AlertDeliveryStatus

Keep these two as manual definitions (they are NOT Prisma enums):
- LABEL_MATCHER_OPERATORS / LabelMatcherOperator (["equals", "exists"])
- TEAM_ROLES / TeamRole (["member", "admin"])

Keep the section comment headers for readability. Add `import { z } from "zod"` at the top for the `z.infer` usage.

Also re-export the Zod schemas themselves so consumers can use them if needed:
```ts
export { AlertSeveritySchema } from "@/lib/schemas/generated/schemas/enums/AlertSeverity.schema";
```
This combined import/re-export keeps the module as a single entry point for both runtime arrays and Zod schemas.
  </action>
  <verify>Run `pnpm typecheck` to confirm no TypeScript errors. Verify that all existing imports from `@/lib/schemas/enums` in these files still resolve correctly:
- `src/lib/schemas/teams.ts` (imports TEAM_ROLES)
- `src/lib/schemas/policies.ts` (imports LABEL_MATCHER_OPERATORS)
- `src/app/(dashboard)/dashboard/policies/[id]/_components/policy-form.tsx` (imports EscalationTargetType, NotificationTier)
  </verify>
  <done>All 13 Prisma-derived enums in enums.ts use `.options` from generated schemas. LABEL_MATCHER_OPERATORS and TEAM_ROLES remain manual. All existing consumer imports compile without errors.</done>
</task>

<task type="auto">
  <name>Task 2: Update targets.ts to reference generated enum values</name>
  <files>src/lib/schemas/targets.ts</files>
  <action>
Update `src/lib/schemas/targets.ts` to eliminate hardcoded string literals in the discriminated union. Import `NOTIFICATION_TARGET_TYPES` from `@/lib/schemas/enums` and use the enum values.

The discriminated union currently uses `z.literal("email")`, `z.literal("webpush")`, etc. These string literals duplicate the `NotificationTargetType` enum values. While a fully dynamic approach would be complex (discriminated unions require static literal types), we can at minimum:

1. Import `NOTIFICATION_TARGET_TYPES` from `@/lib/schemas/enums` at the top of the file.
2. Add a type-level assertion that ensures the discriminated union stays in sync with the enum. Add this after the `targetConfigSchema` definition:
```ts
// Type-level sync check: ensures targetConfigSchema covers all NotificationTargetTypes
type TargetConfigTypes = TargetConfigValue["type"];
type _AssertAllCovered = [NotificationTargetType] extends [TargetConfigTypes]
  ? [TargetConfigTypes] extends [NotificationTargetType]
    ? true
    : never
  : never;
// If this errors, a NotificationTargetType was added/removed without updating targetConfigSchema
const _syncCheck: _AssertAllCovered = true;
```

Also import the `NotificationTargetType` type from `@/lib/schemas/enums`.

This way, if a new NotificationTargetType is added to the Prisma schema, TypeScript will produce a compile error in targets.ts until the discriminated union is updated to handle the new type.
  </action>
  <verify>Run `pnpm typecheck` to confirm no TypeScript errors. The sync check assertion should compile successfully since all 5 current types (email, webpush, slack, webhook, discord) are present in both the enum and the discriminated union.</verify>
  <done>targets.ts has a compile-time assertion that catches any drift between NotificationTargetType enum and the discriminated union. TypeScript compilation passes.</done>
</task>

</tasks>

<verification>
1. `pnpm typecheck` passes with zero errors
2. `pnpm check` (Biome lint) passes
3. `pnpm build` succeeds (confirms runtime compatibility)
4. Grep `enums.ts` for hardcoded arrays: only LABEL_MATCHER_OPERATORS and TEAM_ROLES should have `as const` literal arrays
</verification>

<success_criteria>
- enums.ts derives all 13 Prisma enum arrays from generated Zod schemas via `.options`
- Only LABEL_MATCHER_OPERATORS and TEAM_ROLES remain as manual `as const` definitions
- targets.ts has a type-level sync assertion against NotificationTargetType
- All existing imports from `@/lib/schemas/enums` continue to work
- `pnpm typecheck` and `pnpm build` pass
</success_criteria>

<output>
After completion, create `.planning/quick/33-consolidate-hand-written-enums-ts-to-re-/33-SUMMARY.md`
</output>
