---
phase: 26-client-infrastructure-dual-orm-context
plan: 01
subsystem: database
tags: [prisma, orm, infrastructure, mariadb, cuid2]
completed: 2026-02-11

dependency_graph:
  requires: [phase-25-schema-foundation]
  provides: [prisma-client-singleton, dual-orm-exports]
  affects: [trpc-context, router-migration]

tech_stack:
  added:
    - "@prisma/adapter-mariadb@7.4.0"
    - "mariadb@3.4.5"
    - "prisma-extension-cuid2@1.1.1"
  patterns:
    - "PrismaClient singleton with globalThis caching"
    - "Driver adapter for connection pooling"
    - "Extension-based ID generation"

key_files:
  created: []
  modified:
    - path: "src/server/db/index.ts"
      purpose: "Dual ORM export (Drizzle + Prisma)"
      exports: ["db", "prisma", "schema"]
    - path: "package.json"
      purpose: "Prisma infrastructure dependencies"

decisions:
  - summary: "PrismaMariaDb takes connection config, not pool instance"
    rationale: "Prisma 7 driver adapters manage their own connection pool internally - constructor accepts PoolConfig or connection string, not a pool instance"
    impact: "Simplified implementation - no need to manage separate mariadb pool"
  - summary: "cuid2Extension is default export, not named"
    rationale: "prisma-extension-cuid2 package uses default export pattern"
    impact: "Required import statement adjustment from named to default import"
  - summary: "Cache prismaBase (not extended client) in globalThis"
    rationale: "Extensions cannot be serialized; re-application on each import is lightweight with no network overhead"
    impact: "Prevents HMR pool exhaustion while maintaining extension functionality"
  - summary: "19 models with VarChar(24) IDs get auto-cuid2 generation"
    rationale: "Domain models use cuid2; auth models (VarChar(36)) use Better Auth UUIDs; DrizzleMigrations uses BigInt auto-increment"
    impact: "Explicit field list ensures correct ID generation strategy per model type"

metrics:
  duration: 264
  tasks_completed: 2
  files_modified: 2
  commits: 2
---

# Phase 26 Plan 01: Prisma Client Infrastructure Summary

**One-liner:** Dual ORM foundation with Prisma Client using MariaDB driver adapter and cuid2 extension for 19 domain models.

## Overview

Installed Prisma infrastructure dependencies and created a Prisma Client singleton in `src/server/db/index.ts` alongside the existing Drizzle client. The implementation uses the official MariaDB driver adapter for connection pooling and applies the cuid2 extension for automatic ID generation on domain models.

## Objective Achievement

Successfully established Prisma Client infrastructure with connection pooling and ID generation, enabling subsequent tRPC context integration and router migration. The `src/server/db/index.ts` file now exports both `db` (Drizzle) and `prisma` (Prisma) clients, supporting a gradual migration strategy.

## What Was Built

### Dependencies Installed
- **@prisma/adapter-mariadb@7.4.0** - Official Prisma 7 driver adapter for MySQL/MariaDB
- **mariadb@3.4.5** - MySQL-compatible connection pool (peer dependency)
- **prisma-extension-cuid2@1.1.1** - CUID2 ID generation extension for Prisma Client

### Database Client Infrastructure
Modified `src/server/db/index.ts` to include:
- Prisma Client instantiation with MariaDB driver adapter
- Connection pooling configuration (10 connections, matching mysql2 default)
- cuid2Extension applied to 19 domain models with VarChar(24) IDs
- globalThis caching in development to prevent HMR pool duplication
- Logging configuration (warn/error in dev, error only in production)

### ID Generation Strategy
Applied cuid2 extension to exactly 19 models:
- AcknowledgmentToken, Alert, AlertAuditLog, AlertDelivery, AlertEscalation
- Integration, NotificationDelivery, NotificationPolicy, NotificationTarget
- PolicyEscalationStep, Schedule, ScheduleLayer, ScheduleLayerTeam, ScheduleOverride
- SuppressionWindow, Team, TeamAuditLog, TeamMember, UserNotificationPreference

**Excluded models:**
- Better Auth models (VarChar(36) - use UUID generation)
- WhatsappVerificationCode (VarChar(30) - custom format)
- DrizzleMigrations (BigInt auto-increment)

## Implementation Details

### Prisma Client Configuration
```typescript
const adapter = new PrismaMariaDb({
  host: dbUrl.hostname,
  port: Number(dbUrl.port) || 3306,
  user: decodeURIComponent(dbUrl.username),
  password: decodeURIComponent(dbUrl.password),
  database: dbUrl.pathname.replace("/", ""),
  connectionLimit: 10,
});

const prismaBase = globalForDb.prismaClient ?? new PrismaClient({
  adapter,
  log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

export const prisma = prismaBase.$extends(cuid2Extension({ fields: [...] }));
```

### HMR Protection
Cached `prismaBase` (not the extended client) in globalThis during development to prevent connection pool exhaustion during hot module replacement. The cuid2 extension is re-applied on each import, which is lightweight as it contains no network calls.

### Import Path Resolution
Used relative import `../../../generated/prisma/client.js` for PrismaClient because the standard `@prisma/client` package expects `.prisma/client` but the schema generates to a custom `generated/prisma` location.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed incorrect import names from package inspection**
- **Found during:** Task 2 (typecheck failure)
- **Issue:** TypeScript errors for `PrismaMariaDB` (should be `PrismaMariaDb`) and `{ cuid2Extension }` (should be default import)
- **Fix:** Inspected actual package exports to find correct names: `PrismaMariaDb` class and default `cuid2Extension` export
- **Files modified:** `src/server/db/index.ts`
- **Commit:** Included in 7397fb9

**2. [Rule 3 - Blocking] Removed unnecessary mariadb pool management**
- **Found during:** Task 2 (typecheck failure on adapter instantiation)
- **Issue:** Plan suggested creating a separate mariadb pool and passing it to adapter, but PrismaMariaDb constructor expects PoolConfig/string, not a pool instance
- **Fix:** Passed connection config directly to PrismaMariaDb constructor, which manages its own internal pool
- **Impact:** Simplified implementation - removed `createPool` import, mariaPool variable, and related globalThis caching
- **Files modified:** `src/server/db/index.ts`
- **Commit:** Included in 7397fb9

**3. [Rule 2 - Critical] Applied Biome import sorting**
- **Found during:** Task 2 (biome check)
- **Issue:** Imports not sorted according to Biome configuration
- **Fix:** Ran `pnpm biome check --write src/server/db/index.ts` to auto-fix
- **Files modified:** `src/server/db/index.ts`
- **Commit:** Included in 7397fb9

None of these deviations required user permission under the autonomous execution rules (Rules 1-3 auto-fix bugs, blocking issues, and code quality).

## Verification Results

All verification criteria passed:

1. **TypeScript compilation:** `pnpm typecheck` passed with zero errors
2. **Biome lint (modified file):** `pnpm biome check src/server/db/index.ts` passed (auto-fixed import ordering)
3. **Dual exports verified:** File exports both `export const db` (Drizzle) and `export const prisma` (Prisma)
4. **Dependency installation:** All three packages present in `package.json` dependencies
5. **cuid2 field count:** Exactly 19 models specified in extension configuration
6. **No Drizzle modifications:** Git diff shows only additions, no removals or changes to existing Drizzle code

## Testing Notes

- TypeScript compilation confirms type safety of adapter and extension integration
- globalThis caching pattern matches existing Drizzle approach
- Connection pooling configuration mirrors mysql2 default (10 connections)
- Log levels appropriate for dev (warn/error) and production (error only)

## Performance Considerations

- Driver adapter provides native connection pooling (10 connections by default)
- globalThis caching prevents pool duplication during HMR in development
- cuid2Extension is applied at import time with no runtime database overhead
- Extension re-application on HMR is lightweight (no network calls)

## Next Steps

With Prisma Client infrastructure in place, the next plans in Phase 26 can:
1. Integrate `prisma` into tRPC context alongside existing `db`
2. Begin migrating tRPC routers from Drizzle to Prisma queries
3. Leverage Prisma's type-safe relations and built-in validation

## Related Documentation

- Prisma 7 Driver Adapters: https://www.prisma.io/docs/orm/overview/databases/database-drivers
- prisma-extension-cuid2: https://github.com/mxsdev/prisma-extension-cuid2
- Plan reference: `.planning/phases/26-client-infrastructure-dual-orm-context/26-01-PLAN.md`
- Schema foundation: `.planning/phases/25-schema-foundation-introspection/25-03-SUMMARY.md`

---

## Self-Check: PASSED

**Created files verification:**
- No new files created (only modifications)

**Modified files verification:**
```bash
[ -f "package.json" ] && echo "FOUND: package.json" || echo "MISSING: package.json"
# FOUND: package.json

[ -f "pnpm-lock.yaml" ] && echo "FOUND: pnpm-lock.yaml" || echo "MISSING: pnpm-lock.yaml"
# FOUND: pnpm-lock.yaml

[ -f "src/server/db/index.ts" ] && echo "FOUND: src/server/db/index.ts" || echo "MISSING: src/server/db/index.ts"
# FOUND: src/server/db/index.ts
```

**Commits verification:**
```bash
git log --oneline --all | grep -q "0de6445" && echo "FOUND: 0de6445" || echo "MISSING: 0de6445"
# FOUND: 0de6445

git log --oneline --all | grep -q "7397fb9" && echo "FOUND: 7397fb9" || echo "MISSING: 7397fb9"
# FOUND: 7397fb9
```

**Exports verification:**
```bash
grep -c "export const db" src/server/db/index.ts
# 1

grep -c "export const prisma" src/server/db/index.ts
# 1

grep -c ':id"' src/server/db/index.ts
# 19 (cuid2 extension fields)
```

All verification checks passed. Plan execution successful.
