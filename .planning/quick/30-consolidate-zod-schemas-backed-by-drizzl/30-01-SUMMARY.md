---
phase: quick-30
plan: 01
subsystem: validation
tags: [schemas, zod, drizzle, enums, validation]
dependency_graph:
  requires: []
  provides:
    - shared-enum-constants
    - domain-zod-schemas
    - schema-barrel-index
  affects:
    - drizzle-schema-definitions
    - validation-layer
tech_stack:
  added:
    - drizzle-zod@0.8.3
  patterns:
    - as-const-enum-tuples
    - zod-discriminated-unions
    - barrel-export-pattern
key_files:
  created:
    - src/lib/schemas/enums.ts
    - src/lib/schemas/alerts.ts
    - src/lib/schemas/policies.ts
    - src/lib/schemas/targets.ts
    - src/lib/schemas/teams.ts
    - src/lib/schemas/schedules.ts
    - src/lib/schemas/preferences.ts
    - src/lib/schemas/integrations.ts
    - src/lib/schemas/index.ts
  modified:
    - src/server/db/schema/alerts.ts
    - src/server/db/schema/policies.ts
    - src/server/db/schema/notifications.ts
    - src/server/db/schema/integrations.ts
    - src/server/db/schema/preferences.ts
    - src/server/db/schema/schedules.ts
    - package.json
    - pnpm-lock.yaml
decisions: []
metrics:
  duration_minutes: 5
  completed_date: 2026-02-11
---

# Phase quick-30 Plan 01: Schema Foundation Summary

**One-liner:** Created shared enum constants and domain Zod schemas with barrel index, establishing single source of truth for all validation across codebase.

## What Was Built

### Task 1: Install drizzle-zod and consolidate enum constants
**Commit:** `d655629`

- Installed `drizzle-zod@0.8.3` package
- Created `src/lib/schemas/enums.ts` with 15 const tuple exports:
  - Alert domain: `ALERT_SEVERITIES`, `ALERT_STATES`
  - Integration domain: `INTEGRATION_TYPES`
  - Notification target types: `NOTIFICATION_TARGET_TYPES`
  - Policy domain: `ESCALATION_TARGET_TYPES`, `NOTIFICATION_TIERS`, `ESCALATION_STATUSES`, `RE_ACK_BEHAVIORS`, `LABEL_MATCHER_OPERATORS`
  - Notification channels: `NOTIFICATION_CHANNELS`
  - Schedule domain: `ROTATION_TYPES`, `OVERRIDE_STATUSES`
  - Delivery statuses: `DELIVERY_STATUSES`, `ALERT_DELIVERY_STATUSES`
  - Team roles: `TEAM_ROLES`
- Updated 6 Drizzle schema files to use shared constants via spread pattern:
  - `alerts.ts`: `mysqlEnum("alert_severity", [...ALERT_SEVERITIES])`
  - `policies.ts`: `mysqlEnum("escalation_target_type", [...ESCALATION_TARGET_TYPES])` + 3 more
  - `notifications.ts`: `mysqlEnum("type", [...NOTIFICATION_TARGET_TYPES])` + 2 more
  - `integrations.ts`: `mysqlEnum("integration_type", [...INTEGRATION_TYPES])`
  - `preferences.ts`: All 4 channel enums updated to use `[...NOTIFICATION_CHANNELS]`
  - `schedules.ts`: `mysqlEnum("rotation_type", [...ROTATION_TYPES])` + 1 more
- Replaced all inline string arrays in `mysqlEnum` calls with spread of shared constants

### Task 2: Create domain Zod schemas and barrel index
**Commit:** `c71aa3a`

Created 8 domain-specific Zod schema files in `src/lib/schemas/`:

1. **alerts.ts**
   - `alertSeveritySchema`: `z.enum(ALERT_SEVERITIES)`
   - `alertStateSchema`: `z.enum(ALERT_STATES)`

2. **policies.ts**
   - `labelMatcherSchema`: Object with key, value, operator
   - `matchingRulesSchema`: Object with optional severity, sources, labels arrays
   - `escalationStepSchema`: Object with targetType, optional target IDs, timeout, tier
   - Exports inferred types: `LabelMatcher`, `MatchingRules`, `EscalationStep`

3. **targets.ts**
   - Individual config schemas: `emailConfigSchema`, `webpushConfigSchema`, `slackConfigSchema`, `webhookConfigSchema`, `discordConfigSchema`
   - `targetConfigSchema`: Discriminated union covering all 5 target types (email, webpush, slack, webhook, discord)
   - Exports `TargetConfigValue` type
   - **Fixes bug:** delivery.ts was missing discord in its type definition

4. **teams.ts**
   - `teamNameSchema`: `z.string().min(3).max(100)`
   - `teamRoleSchema`: `z.enum(TEAM_ROLES)`

5. **schedules.ts**
   - `timezoneSchema`: Validates IANA timezone using `Intl.supportedValuesOf("timeZone")`
   - `handoffTimeSchema`: Validates HH:MM:SS format with regex
   - `teamIdsSchema`: Array of strings, min 1, max 10

6. **preferences.ts**
   - `channelSchema`: `z.enum(NOTIFICATION_CHANNELS)`
   - `severityTierSchema`: `z.enum(NOTIFICATION_TIERS)`
   - `phoneNumberSchema`: Validates E.164 format with regex, optional

7. **integrations.ts**
   - `integrationTypeSchema`: `z.enum(INTEGRATION_TYPES)`
   - `severityMappingSchema`: `z.record(z.string(), z.string())`
   - `dedupWindowHoursSchema`: `z.number().int().min(1).max(168)`

8. **index.ts** (barrel export)
   - Re-exports all schemas and types from all 8 files
   - Enables `import { ... } from "@/lib/schemas"`

## Deviations from Plan

None - plan executed exactly as written.

## Verification Results

- ✅ TypeScript compilation: `pnpm typecheck` passed
- ✅ Lint check: `pnpm biome check src/lib/schemas/` passed (after auto-fix of import ordering)
- ✅ Next.js build: Successful production build
- ✅ All 9 schema files importable via `@/lib/schemas` barrel
- ✅ No Drizzle migrations generated (enum values unchanged)
- ⚠️ Unit tests: Pre-existing failure due to missing env vars (not a regression)

## Impact & Next Steps

### Established Foundation
- **15 enum constants** with inferred TypeScript types
- **8 domain Zod schema files** covering all validation needs
- **Single source of truth** for enum values (shared between Drizzle and Zod)
- **Barrel index** enables clean imports throughout codebase

### Ready for Plan 02
- All shared constants available for tRPC router migration
- All Zod schemas ready to replace inline validations
- targetConfigSchema discriminated union ready to replace unsafe casts

### Ready for Plan 03
- Drizzle schema files already using shared constants
- drizzle-zod installed and ready for createSelectSchema usage
- No schema changes needed (enum values identical)

## Self-Check: PASSED

**Created files verification:**
```bash
✓ src/lib/schemas/enums.ts exists
✓ src/lib/schemas/alerts.ts exists
✓ src/lib/schemas/policies.ts exists
✓ src/lib/schemas/targets.ts exists
✓ src/lib/schemas/teams.ts exists
✓ src/lib/schemas/schedules.ts exists
✓ src/lib/schemas/preferences.ts exists
✓ src/lib/schemas/integrations.ts exists
✓ src/lib/schemas/index.ts exists
```

**Commits verification:**
```bash
✓ d655629: chore(quick-30): install drizzle-zod and consolidate enum constants
✓ c71aa3a: feat(quick-30): create domain Zod schemas with barrel index
```

**Modified files verification:**
```bash
✓ src/server/db/schema/alerts.ts imports from @/lib/schemas/enums
✓ src/server/db/schema/policies.ts imports from @/lib/schemas/enums
✓ src/server/db/schema/notifications.ts imports from @/lib/schemas/enums
✓ src/server/db/schema/integrations.ts imports from @/lib/schemas/enums
✓ src/server/db/schema/preferences.ts imports from @/lib/schemas/enums
✓ src/server/db/schema/schedules.ts imports from @/lib/schemas/enums
```

All files created, commits exist, and modified files verified.
