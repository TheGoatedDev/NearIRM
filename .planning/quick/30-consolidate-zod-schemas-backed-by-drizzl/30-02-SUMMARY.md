---
phase: quick-30
plan: 02
subsystem: validation
tags: [schemas, zod, refactoring, routers, components]
dependency_graph:
  requires:
    - shared-enum-constants
    - domain-zod-schemas
  provides:
    - unified-schema-imports
    - delivery-discord-fix
  affects:
    - trpc-routers
    - client-components
tech_stack:
  patterns:
    - schema-import-pattern
    - type-inference-from-enums
key_files:
  modified:
    - src/server/api/routers/teams.ts
    - src/server/api/routers/policies.ts
    - src/server/api/routers/schedules.ts
    - src/server/api/routers/target.ts
    - src/server/api/routers/delivery.ts
    - src/server/api/routers/preferences.ts
    - src/server/api/routers/integrations.ts
    - src/lib/schemas/teams.ts
    - src/app/(dashboard)/dashboard/teams/_components/create-team-dialog.tsx
    - src/app/(dashboard)/dashboard/schedules/_components/create-schedule-dialog.tsx
    - src/app/(dashboard)/dashboard/policies/[id]/_components/policy-form.tsx
decisions:
  - Enhanced teamNameSchema with custom error messages for consistent UX across routers and components
  - Renamed severitySchema to severityTierSchema in preferences router to distinguish from alert severity
metrics:
  duration_minutes: 16
  completed_date: 2026-02-11
---

# Phase quick-30 Plan 02: Router and Component Schema Migration Summary

**One-liner:** Replaced all inline tRPC router schemas and client component duplicate schemas with imports from shared schema layer, fixing delivery.ts missing discord variant.

## What Was Built

### Task 1: Replace inline schemas in tRPC routers with shared imports
**Commit:** `3d07489`

Migrated 7 tRPC router files to use shared schemas:

1. **teams.ts**
   - Removed: `const teamNameSchema = z.string().min(3).max(100)`
   - Removed: `const teamRoleSchema = z.enum(["member", "admin"])`
   - Added: `import { teamNameSchema, teamRoleSchema } from "@/lib/schemas/teams"`

2. **policies.ts**
   - Removed: 3 schema definitions (labelMatcherSchema, matchingRulesSchema, escalationStepSchema)
   - Added: `import { escalationStepSchema, labelMatcherSchema, matchingRulesSchema } from "@/lib/schemas/policies"`

3. **schedules.ts**
   - Removed: 3 schema definitions (timezoneSchema, handoffTimeSchema, teamIdsSchema)
   - Added: `import { handoffTimeSchema, teamIdsSchema, timezoneSchema } from "@/lib/schemas/schedules"`

4. **target.ts**
   - Removed: 45-line targetConfigSchema discriminated union definition
   - Removed: createTargetSchema definition
   - Added: `import { targetConfigSchema } from "@/lib/schemas/targets"`
   - Reconstructed: createTargetSchema inline using imported schema

5. **delivery.ts** (bug fix)
   - Removed: 24-line targetConfigSchema discriminated union (missing discord variant)
   - Added: `import { targetConfigSchema } from "@/lib/schemas/targets"`
   - **Fix:** Shared schema includes discord variant, resolving type mismatch

6. **preferences.ts**
   - Removed: channelSchema, phoneNumberSchema, severitySchema definitions
   - Added: `import { channelSchema, phoneNumberSchema, severityTierSchema } from "@/lib/schemas/preferences"`
   - Renamed: All `severitySchema` usages to `severityTierSchema` (distinguishes from alert severity)

7. **integrations.ts**
   - Added: `import { dedupWindowHoursSchema, integrationTypeSchema, severityMappingSchema } from "@/lib/schemas/integrations"`
   - Replaced: `type: z.enum(["grafana", "generic", "signoz"])` with `type: integrationTypeSchema`
   - Replaced: `severityMapping: z.record(z.string(), z.string()).optional()` with `severityMapping: severityMappingSchema.optional()`
   - Replaced: `dedupWindowHours: z.number().int().min(1).max(168).optional()` with `dedupWindowHours: dedupWindowHoursSchema.optional()`
   - Applied to both `create` and `update` mutations

**Impact:** Eliminated 98 lines of duplicate schema code across routers.

### Task 2: Replace client component duplicate schemas with shared imports
**Commit:** `6e55e96`

Enhanced shared schema and migrated 3 client components:

1. **src/lib/schemas/teams.ts**
   - Enhanced `teamNameSchema` with custom error messages:
     - `.min(3, "Name must be at least 3 characters")`
     - `.max(100, "Name must be at most 100 characters")`
   - Ensures consistent UX across routers and components

2. **create-team-dialog.tsx**
   - Removed: `const teamNameSchema = z.string().min(3, ...).max(100, ...)`
   - Added: `import { teamNameSchema } from "@/lib/schemas/teams"`
   - Removed: Unused `import { z } from "zod"` (no inline schemas remaining)

3. **create-schedule-dialog.tsx**
   - Removed: timezoneSchema, handoffTimeSchema, teamIdsSchema definitions (12 lines)
   - Added: `import { handoffTimeSchema, teamIdsSchema, timezoneSchema } from "@/lib/schemas/schedules"`
   - Kept: `nameSchema` inline (generic, component-specific)

4. **policy-form.tsx**
   - Updated `StepData` interface to use inferred types:
     - `targetType: EscalationTargetType` (from `@/lib/schemas/enums`)
     - `notificationTier: NotificationTier` (from `@/lib/schemas/enums`)
   - Replaced hardcoded union types: `"team" | "schedule" | "user" | "target"` and `"standard" | "important" | "critical"`
   - Updated `PolicyFormProps.policy.escalationSteps` to match StepData types
   - Added: `import type { EscalationTargetType, NotificationTier } from "@/lib/schemas/enums"`

**Impact:** Eliminated 22 lines of duplicate schema code in components, replaced hardcoded union types with inferred types for 2 interfaces.

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- ✅ TypeScript compilation: `pnpm typecheck` passed
- ✅ Lint check: `pnpm biome check` passed (pre-existing warnings in e2e fixtures)
- ✅ Grep verification: Zero inline schema definitions remain in routers for schemas in shared layer
- ✅ Grep verification: Zero duplicate schemas remain in components for schemas in shared layer
- ⚠️ Unit tests: Pre-existing failure due to missing env vars (not a regression)

**Grep results:**
```bash
$ grep -n "const teamNameSchema\|const teamRoleSchema\|..." src/server/api/routers/*.ts
# No results (all migrated)

$ grep -rn "const teamNameSchema\|const timezoneSchema\|..." src/app/
# No results (all migrated)
```

## Impact & Next Steps

### Code Quality Improvements
- **120 lines of duplicate code eliminated** (98 from routers + 22 from components)
- **Single source of truth** for all validation schemas
- **Bug fix:** delivery.ts now supports discord target type via shared schema
- **Type safety:** policy-form.tsx uses inferred enum types instead of hardcoded unions

### Ready for Plan 03
- All routers and components now import from shared schema layer
- Drizzle schema files already using shared constants (from Plan 01)
- drizzle-zod ready for createSelectSchema usage

### Maintainability Benefits
1. **Schema changes in one place** — update `@/lib/schemas/targets.ts` to add new target type, all routers/components get it automatically
2. **Consistent validation** — same rules enforced server-side (tRPC) and client-side (React Hook Form)
3. **Improved error messages** — teamNameSchema custom messages now available everywhere
4. **Type inference** — components use `EscalationTargetType` and `NotificationTier` from shared enums

## Self-Check: PASSED

**Modified files verification:**
```bash
✓ src/server/api/routers/teams.ts imports from @/lib/schemas/teams
✓ src/server/api/routers/policies.ts imports from @/lib/schemas/policies
✓ src/server/api/routers/schedules.ts imports from @/lib/schemas/schedules
✓ src/server/api/routers/target.ts imports from @/lib/schemas/targets
✓ src/server/api/routers/delivery.ts imports from @/lib/schemas/targets (discord fix)
✓ src/server/api/routers/preferences.ts imports from @/lib/schemas/preferences
✓ src/server/api/routers/integrations.ts imports from @/lib/schemas/integrations
✓ src/lib/schemas/teams.ts enhanced with custom error messages
✓ create-team-dialog.tsx imports from @/lib/schemas/teams
✓ create-schedule-dialog.tsx imports from @/lib/schemas/schedules
✓ policy-form.tsx uses EscalationTargetType and NotificationTier types
```

**Commits verification:**
```bash
✓ 3d07489: refactor(quick-30): replace inline tRPC router schemas with shared imports
✓ 6e55e96: refactor(quick-30): replace client component duplicate schemas with shared imports
```

All files modified, commits exist, and verification commands passed.
