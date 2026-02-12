---
phase: quick-33
plan: 01
subsystem: schemas
tags: [refactor, prisma, type-safety, enum-derivation]
dependency_graph:
  requires: [prisma-zod-generator, generated-enum-schemas]
  provides: [enum-arrays-from-schemas, type-level-enum-sync]
  affects: [enums.ts, targets.ts]
tech_stack:
  added: []
  patterns: [schema-derivation, type-level-assertions]
key_files:
  created: []
  modified:
    - src/lib/schemas/enums.ts
    - src/lib/schemas/targets.ts
decisions: []
metrics:
  duration_minutes: 2
  completed: 2026-02-12
---

# Quick Task 33: Consolidate Enums to Re-export from Generated Schemas

**One-liner:** Derived all 13 Prisma enum arrays from auto-generated Zod schemas via `.options` to eliminate drift between schema and runtime definitions

## Summary

Refactored `src/lib/schemas/enums.ts` to derive enum constant arrays and types from the auto-generated Prisma Zod schemas instead of hardcoding values. When the Prisma schema changes and `pnpm db:generate` runs, enum values now propagate automatically.

Updated `src/lib/schemas/targets.ts` to add a type-level sync assertion that ensures the discriminated union stays in sync with the `NotificationTargetType` enum. If a new notification target type is added to Prisma without updating the discriminated union, TypeScript will produce a compile error.

**Impact:**
- Eliminates manual enum maintenance and drift
- Provides compile-time safety against schema changes
- Single source of truth for all enum values
- Type errors surface immediately when schemas change

## Tasks Completed

### Task 1: Rewrite enums.ts to derive from generated Prisma Zod schemas

**Status:** Complete
**Commit:** dc4cefc

**Implementation:**
- Imported 13 generated Zod enum schemas from `@/lib/schemas/generated/schemas/enums/`
- Derived constant arrays via `.options` property (e.g., `AlertSeveritySchema.options`)
- Derived types via `z.infer<typeof Schema>`
- Re-exported Zod schemas for consumer use
- Kept `LABEL_MATCHER_OPERATORS` and `TEAM_ROLES` as manual definitions (not Prisma enums)
- Added `import type { z }` for type inference

**Enums derived from Prisma:**
1. `ALERT_SEVERITIES` / `AlertSeverity`
2. `ALERT_STATES` / `AlertState`
3. `INTEGRATION_TYPES` / `IntegrationType`
4. `NOTIFICATION_TARGET_TYPES` / `NotificationTargetType`
5. `ESCALATION_TARGET_TYPES` / `EscalationTargetType`
6. `NOTIFICATION_TIERS` / `NotificationTier`
7. `ESCALATION_STATUSES` / `EscalationStatus`
8. `RE_ACK_BEHAVIORS` / `ReAckBehavior`
9. `NOTIFICATION_CHANNELS` / `NotificationChannel`
10. `ROTATION_TYPES` / `RotationType`
11. `OVERRIDE_STATUSES` / `OverrideStatus`
12. `DELIVERY_STATUSES` / `DeliveryStatus`
13. `ALERT_DELIVERY_STATUSES` / `AlertDeliveryStatus`

**Manual enums (not Prisma):**
- `LABEL_MATCHER_OPERATORS` / `LabelMatcherOperator`
- `TEAM_ROLES` / `TeamRole`

**Files modified:**
- `src/lib/schemas/enums.ts` (59 insertions, 66 deletions)

### Task 2: Update targets.ts to reference generated enum values

**Status:** Complete
**Commit:** a693e24

**Implementation:**
- Imported `NotificationTargetType` type from `@/lib/schemas/enums`
- Added type-level sync assertion using TypeScript's type system
- Assertion ensures `TargetConfigValue["type"]` and `NotificationTargetType` are bidirectionally assignable
- If they diverge, TypeScript compilation fails with a descriptive error
- Applied Biome lint fixes (import type optimization)

**Type-level assertion pattern:**
```typescript
type TargetConfigTypes = TargetConfigValue["type"];
type _AssertAllCovered = [NotificationTargetType] extends [TargetConfigTypes]
  ? [TargetConfigTypes] extends [NotificationTargetType]
    ? true
    : never
  : never;
const _syncCheck: _AssertAllCovered = true;
```

**Files modified:**
- `src/lib/schemas/targets.ts` (15 insertions, 2 deletions)

## Verification

- ✅ `pnpm typecheck` passes with zero TypeScript errors
- ✅ `pnpm biome check` passes on modified files (no lint issues)
- ✅ `pnpm build` succeeds (production build completes)
- ✅ Only `LABEL_MATCHER_OPERATORS` and `TEAM_ROLES` have hardcoded `as const` arrays
- ✅ All 13 Prisma enums derive from generated schemas via `.options`
- ✅ Type-level sync assertion compiles successfully

## Deviations from Plan

None - plan executed exactly as written.

## Technical Notes

**Schema derivation pattern:**
```typescript
import { AlertSeveritySchema } from "@/lib/schemas/generated/schemas/enums/AlertSeverity.schema";
export { AlertSeveritySchema };
export const ALERT_SEVERITIES = AlertSeveritySchema.options;
export type AlertSeverity = z.infer<typeof AlertSeveritySchema>;
```

**Generated schema format:**
```typescript
import * as z from 'zod';
export const AlertSeveritySchema = z.enum(['critical', 'high', 'medium', 'low', 'info'])
export type AlertSeverity = z.infer<typeof AlertSeveritySchema>;
```

**Why manual enums remain:**
- `LABEL_MATCHER_OPERATORS`: Not a Prisma enum, used only for label matcher logic
- `TEAM_ROLES`: Not a Prisma enum, represents team membership roles

**Future maintenance:**
When adding a new enum to `prisma/schema.prisma`:
1. Run `pnpm db:generate` to generate Zod schema
2. Import and re-export schema in `enums.ts`
3. If used in discriminated unions, add type-level assertion (see `targets.ts` pattern)

## Self-Check

**Files created:**
- None (refactor only)

**Files modified:**
```bash
✓ FOUND: src/lib/schemas/enums.ts
✓ FOUND: src/lib/schemas/targets.ts
```

**Commits:**
```bash
✓ FOUND: dc4cefc (Task 1 - derive enums from schemas)
✓ FOUND: a693e24 (Task 2 - add type-level sync assertion)
```

**Self-Check: PASSED**

All files exist, all commits present, TypeScript compilation passes, build succeeds.
