---
phase: 31-cleanup-enhancements
plan: 02
subsystem: dependencies
tags:
  - drizzle-removal
  - prisma-zod-generator
  - code-generation
  - dependency-cleanup
dependency_graph:
  requires:
    - 31-01-SUMMARY.md
  provides:
    - clean-dependency-tree
    - zod-schema-generation
  affects:
    - package.json
    - prisma-schema
    - build-pipeline
tech_stack:
  added:
    - prisma-zod-generator@2.1.2
  removed:
    - drizzle-orm
    - drizzle-zod
    - drizzle-kit
    - mysql2
  patterns:
    - automated-schema-generation
    - generated-artifacts-ignored
key_files:
  created:
    - src/lib/schemas/generated/schemas/variants/pure/*.pure.ts (28 model schemas)
    - src/lib/schemas/generated/schemas/enums/*.schema.ts (15 enums + field enums)
    - src/lib/schemas/generated/helpers/json-helpers.ts
  modified:
    - package.json (removed Drizzle deps, updated db scripts)
    - prisma/schema.prisma (added zod generator, removed DrizzleMigrations)
    - .gitignore (added generated schemas)
    - e2e/utils/db-helpers.ts (removed mysql2 imports)
    - scripts/test-webhook.ts (migrated to Prisma)
  deleted:
    - drizzle.config.ts
    - drizzle/ (migrations + meta)
    - src/server/db/schema/ (9 Drizzle schema files)
decisions:
  - slug: zod-generator-output-location
    what: Output Zod schemas to src/lib/schemas/generated
    why: Follows convention of placing generated code under lib, separates from manual schemas
    alternatives: [src/generated/zod, src/server/db/zod]
    chosen: src/lib/schemas/generated
  - slug: generated-files-gitignored
    what: Add src/lib/schemas/generated/ to .gitignore
    why: Generated files should be regenerated on build, not committed (like @prisma/client)
    alternatives: [commit generated files]
    chosen: .gitignore generated files
  - slug: mysql2-removal
    what: Remove mysql2 dependency completely
    why: e2e/utils/db-helpers.ts executeRawQuery never used, PrismaMariaDb handles all MySQL
    alternatives: [keep for executeRawQuery]
    chosen: remove mysql2
  - slug: test-webhook-migration
    what: Migrate scripts/test-webhook.ts from Drizzle to Prisma client
    why: Blocking typecheck errors, script is developer utility for local testing
    alternatives: [delete script, leave broken]
    chosen: migrate to Prisma
metrics:
  duration: 364s (6m 4s)
  tasks_completed: 2
  files_modified: 4
  files_deleted: 26
  commits: 2
  loc_removed: ~15400 (Drizzle schemas + migrations)
  loc_added: ~220000 (generated Zod schemas, not tracked)
  completed_at: 2026-02-12T12:16:33Z
---

# Phase 31 Plan 02: Remove Drizzle Dependency Summary

**One-liner:** Complete Drizzle removal with prisma-zod-generator producing automated Zod schemas for 28 models and 15 enums.

## Overview

Physically removed all Drizzle artifacts from the project (dependencies, schema files, config, migrations) and installed prisma-zod-generator to automate Zod schema generation from the Prisma schema. This completes the ORM migration cleanup started in Plan 01.

**Result:** Zero Drizzle code or dependencies remain. Running `prisma generate` now produces Zod schemas alongside Prisma Client types.

## Tasks Completed

### Task 1: Remove Drizzle dependencies, files, and migration directory

**Changes:**
- Removed `drizzle-orm`, `drizzle-zod` from dependencies
- Removed `drizzle-kit` from devDependencies
- Removed `mysql2` from dependencies (no longer used after e2e migration to Prisma)
- Updated db scripts in package.json:
  - `db:generate`: drizzle-kit generate → prisma generate
  - `db:migrate`: drizzle-kit migrate → prisma migrate deploy
  - `db:push`: drizzle-kit push → prisma db push
  - `db:studio`: drizzle-kit studio → prisma studio
- Deleted `drizzle.config.ts`
- Deleted `drizzle/` directory (4 SQL migrations, 4 JSON snapshots, journal, relations, schema)
- Deleted `src/server/db/schema/` directory (9 Drizzle table definition files)
- Removed `DrizzleMigrations` model from `prisma/schema.prisma`
- Cleaned up `e2e/utils/db-helpers.ts`: removed mysql2 imports and unused `executeRawQuery` function
- Migrated `scripts/test-webhook.ts` from Drizzle to Prisma client (developer utility script)

**Verification:**
- `grep -r "drizzle" src/` returns zero results
- `grep "drizzle" package.json` returns zero results
- `pnpm typecheck` passes
- All Drizzle files deleted (verified via ls errors)

**Files:**
- package.json (dependencies and scripts)
- prisma/schema.prisma (removed DrizzleMigrations model)
- e2e/utils/db-helpers.ts (removed mysql2 Pool and executeRawQuery)
- scripts/test-webhook.ts (migrated db.query/db.insert to Prisma)
- drizzle.config.ts (deleted)
- drizzle/ (deleted)
- src/server/db/schema/ (deleted)

**Commit:** `02f7b15`

### Task 2: Install prisma-zod-generator and generate Zod schemas

**Changes:**
- Installed `prisma-zod-generator@2.1.2` as devDependency
- Added generator zod block to `prisma/schema.prisma`:
  ```prisma
  generator zod {
    provider = "prisma-zod-generator"
    output   = "../src/lib/schemas/generated"
  }
  ```
- Ran `pnpm db:generate` to produce Zod schemas
- Added `src/lib/schemas/generated/` to `.gitignore` (generated files should not be committed)

**Generated output:**
- Model schemas: 28 `*ModelSchema` exports in `schemas/variants/pure/*.pure.ts`
  - Examples: AlertModelSchema, IntegrationModelSchema, NotificationPolicySchema
  - Pure variant: no relations, just scalar fields
- Enum schemas: 15 domain enum schemas in `schemas/enums/*.schema.ts`
  - Examples: AlertSeveritySchema, AlertStateSchema, IntegrationTypeSchema, NotificationChannelSchema
- Helper schemas: JsonValueSchema, InputJsonValueSchema, NullableJsonValue in `helpers/json-helpers.ts`
- Input/Result variants: Alternative schema variants with optional fields for different use cases

**JSON field handling:**
- JSON fields generate as `z.unknown()` (as expected)
- Examples: Alert.labels, Alert.annotations, Alert.rawPayload
- Custom type refinements will be added in Plan 03 (manual schema layer)

**Verification:**
- `ls src/lib/schemas/generated/schemas/variants/pure/index.ts` exists
- `pnpm db:generate` runs without errors
- `pnpm typecheck` passes
- `pnpm build` succeeds
- Enum schemas match Prisma enums (AlertSeverity, AlertState, etc.)

**Files:**
- package.json (added prisma-zod-generator)
- prisma/schema.prisma (added zod generator block)
- .gitignore (added src/lib/schemas/generated/)

**Commit:** `2220b5e`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking Issue] Migrated scripts/test-webhook.ts to Prisma**
- **Found during:** Task 1 typecheck verification
- **Issue:** Test webhook script still had Drizzle imports causing TypeScript errors. Script uses `db.query.integrations.findFirst()` and `db.update(integrations)` patterns.
- **Fix:** Converted Drizzle queries to Prisma client:
  - `db.query.integrations.findFirst({ where: ... })` → `db.integration.findFirst({ where: { name: "..." } })`
  - `db.update(integrations).set(...).where(...)` → `db.integration.update({ where: { id }, data: { ... } })`
  - `db.insert(integrations).values(...)` → `db.integration.create({ data: { ... } })`
  - Removed imports: `eq` from drizzle-orm, `integrations` schema, `createId` (Prisma auto-generates IDs)
- **Files modified:** scripts/test-webhook.ts
- **Commit:** Included in 02f7b15 (Task 1 commit)

**2. [Rule 3 - Blocking Issue] Removed mysql2 dependency**
- **Found during:** Task 1 dependency analysis
- **Issue:** `mysql2` dependency no longer needed after Plan 01 e2e migration. The only usage was `executeRawQuery` in `e2e/utils/db-helpers.ts`, which was never imported or called.
- **Fix:** Removed mysql2 from package.json dependencies and cleaned up db-helpers:
  - Removed `import { createPool, type Pool } from "mysql2/promise"`
  - Removed `let pool: Pool | null = null` variable
  - Deleted `executeRawQuery` function (unused dead code)
- **Files modified:** package.json, e2e/utils/db-helpers.ts
- **Commit:** Included in 02f7b15 (Task 1 commit)

## Key Observations

### Generated Schema Quality

**Enum handling (excellent):**
```typescript
// Generated enum schema
export const AlertSeveritySchema = z.enum(['critical', 'high', 'medium', 'low', 'info'])
export type AlertSeverity = z.infer<typeof AlertSeveritySchema>;
```
- All 15 Prisma enums converted to Zod enums
- Type-safe, no manual maintenance required

**JSON fields (expected limitation):**
```typescript
// Generated model schema
export const AlertModelSchema = z.object({
  labels: z.unknown(),
  annotations: z.unknown().nullable(),
  rawPayload: z.unknown().nullable(),
  // ...
}).strict();
```
- JSON fields generate as `z.unknown()` (prisma-zod-generator limitation)
- This is why Plan 03 exists: custom schema layer with proper JSON validation
- Examples needing refinement: Alert labels/annotations, Integration severityMapping, NotificationPolicy matchingRules

**Relations (pure variant):**
- Relations in pure variant are `z.unknown()` (expected behavior)
- Input/Result variants provide more detailed relation schemas
- Manual schemas in Plan 03 will use Prisma types + custom Zod validation

### Dependency Cleanup Results

**Before (with Drizzle):**
- Dependencies: drizzle-orm, drizzle-zod, mysql2
- DevDependencies: drizzle-kit
- Schema LOC: ~15,000 lines (9 files + migrations)
- Build scripts: drizzle-kit commands

**After (Prisma only):**
- Dependencies: prisma, @prisma/client, @prisma/adapter-mariadb
- DevDependencies: prisma-json-types-generator, prisma-zod-generator
- Schema LOC: ~700 lines (single prisma/schema.prisma)
- Build scripts: prisma commands
- Generated Zod schemas: ~220,000 lines (not committed, regenerated on build)

**Impact:**
- Single source of truth: Prisma schema
- Automated schema generation: Zod + JSON types + Prisma Client
- No manual schema sync: `prisma generate` produces all derived artifacts
- Cleaner repository: 15,400 fewer committed lines

## Self-Check

### Verification Results

**Created files exist:**
```bash
[ -f "src/lib/schemas/generated/schemas/variants/pure/Alert.pure.ts" ] && echo "FOUND"
# FOUND: Alert.pure.ts

[ -f "src/lib/schemas/generated/schemas/enums/AlertSeverity.schema.ts" ] && echo "FOUND"
# FOUND: AlertSeverity.schema.ts

[ -f "src/lib/schemas/generated/helpers/json-helpers.ts" ] && echo "FOUND"
# FOUND: json-helpers.ts
```

**Commits exist:**
```bash
git log --oneline --all | grep -q "02f7b15" && echo "FOUND: 02f7b15"
# FOUND: 02f7b15

git log --oneline --all | grep -q "2220b5e" && echo "FOUND: 2220b5e"
# FOUND: 2220b5e
```

**Drizzle artifacts deleted:**
```bash
ls src/server/db/schema/ 2>&1
# ls: src/server/db/schema/: No such file or directory

ls drizzle.config.ts 2>&1
# ls: drizzle.config.ts: No such file or directory

ls drizzle/ 2>&1
# ls: drizzle/: No such file or directory
```

**No Drizzle references:**
```bash
grep -r "drizzle" src/ 2>&1 | wc -l
# 0

grep "drizzle" package.json 2>&1 | wc -l
# 0
```

**Build verification:**
```bash
pnpm typecheck
# ✓ No TypeScript errors

pnpm build
# ✓ Next.js production build succeeded
# ✓ Compiled successfully in 9.1s
# ✓ Generated static pages (52/52)
```

## Self-Check: PASSED

All created files exist. All commits recorded. All deletions verified. Typecheck and build successful.

## Impact

**For developers:**
- Run `pnpm db:generate` after schema changes to regenerate all derived artifacts
- Zod schemas available at `src/lib/schemas/generated/schemas/variants/pure/`
- Enum schemas available at `src/lib/schemas/generated/schemas/enums/`
- No more Drizzle maintenance burden
- Single schema definition language (Prisma)

**For codebase:**
- Zero Drizzle dependencies remaining
- Automated Zod schema generation reduces drift risk
- Plan 03 will layer custom validation on top of generated schemas
- E2E tests, server code, and utilities all use Prisma exclusively

**For Plan 03:**
- Generated schemas provide baseline validation
- Custom layer needed for JSON field refinement (Alert labels, Policy rules, etc.)
- Can extend generated schemas with `.extend()` or replace with manual schemas
- Enum schemas can be imported directly (no customization needed)

## Next Steps

**Phase 31 Plan 03: Enhanced Zod Schema Layer**
- Import generated enum schemas (AlertSeveritySchema, etc.)
- Define custom Zod schemas for JSON fields (AlertLabels, MatchingRules, etc.)
- Create input/output schema variants for tRPC procedures
- Migrate manual schemas in src/lib/schemas/*.ts to use generated base + refinements
- Set up schema composition patterns (extend, merge, refine)
