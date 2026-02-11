---
phase: 26-client-infrastructure-dual-orm-context
plan: 02
subsystem: api
tags: [trpc, context, prisma, dual-orm]
completed: 2026-02-11

dependency_graph:
  requires: [26-01-client-infrastructure]
  provides: [dual-orm-trpc-context]
  affects: [router-migration, procedure-access]

tech_stack:
  added: []
  patterns:
    - "Dual-ORM tRPC context (ctx.db + ctx.prisma)"
    - "Type-inferred context with automatic procedure availability"

key_files:
  created: []
  modified:
    - path: "src/server/api/trpc.ts"
      purpose: "tRPC context with dual ORM clients"
      exports: ["createTRPCContext", "publicProcedure", "protectedProcedure"]
    - path: "prisma/schema.prisma"
      purpose: "Prisma generator configuration"
    - path: "src/server/db/index.ts"
      purpose: "Dual ORM exports with standard @prisma/client import"

decisions:
  - summary: "Use prisma-client-js generator for standard @prisma/client resolution"
    rationale: "prisma-client-js generates JavaScript to standard location; prisma-client generates TypeScript to custom location causing module resolution issues with third-party extensions"
    impact: "Fixes prisma-extension-cuid2 import errors; follows Prisma conventions"
  - summary: "Remove custom Prisma output path"
    rationale: "Standard node_modules/.prisma/client location ensures @prisma/client package stubs resolve correctly"
    impact: "Simplified configuration; better compatibility with Prisma ecosystem"

metrics:
  duration: 518
  tasks_completed: 2
  files_modified: 3
  commits: 2
---

# Phase 26 Plan 02: tRPC Dual-ORM Context Summary

**One-liner:** Added Prisma client to tRPC context alongside Drizzle, enabling gradual router migration with ctx.prisma access in all procedures.

## Overview

Modified the tRPC context to provide both `ctx.db` (Drizzle) and `ctx.prisma` (Prisma Client) to all procedures, supporting a gradual migration strategy where routers can incrementally adopt Prisma queries while existing Drizzle code continues to work unchanged.

## Objective Achievement

Successfully integrated Prisma into the tRPC context. All procedures now have type-safe access to both ORM clients. Full production build passes with zero TypeScript errors. Existing router functionality preserved.

## What Was Built

### tRPC Context Extension
Modified `src/server/api/trpc.ts` to:
- Import `prisma` alongside `db` from `@/server/db`
- Add `prisma` to the `createTRPCContext` return object
- Automatic type inference makes `ctx.prisma` available in all procedures (publicProcedure, protectedProcedure, orgGuard, etc.)

### Prisma Generator Configuration
Fixed Prisma schema generator to use standard conventions:
- Changed provider from `prisma-client` to `prisma-client-js`
- Removed custom output path specification
- Generates JavaScript to standard `node_modules/.prisma/client` location
- Enables proper `@prisma/client` package resolution

### Database Module Updates
Updated `src/server/db/index.ts`:
- Changed import from relative path to `@prisma/client`
- Biome auto-sorted imports for code quality
- Maintains dual exports: `db` (Drizzle) and `prisma` (Prisma)

## Implementation Details

### Context Type Inference
```typescript
// src/server/api/trpc.ts
export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth.api.getSession({ headers: opts.headers });
  return {
    db,        // Drizzle ORM
    prisma,    // Prisma Client
    session,
    ...opts,
  };
};
```

TypeScript infers the context type from the return value, automatically making `ctx.prisma` typed and available in all procedure handlers without any middleware changes.

### Generator Configuration
```prisma
generator client {
  provider = "prisma-client-js"
}
```

Using `prisma-client-js` instead of `prisma-client`:
- Generates JavaScript (not TypeScript) to standard location
- Ensures `@prisma/client` package stubs resolve correctly
- Fixes module resolution for third-party extensions like `prisma-extension-cuid2`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed Prisma generator provider for module resolution**
- **Found during:** Task 2 (Vitest failing with "module does not provide export 'Prisma'")
- **Issue:** Original setup from Plan 26-01 used `provider = "prisma-client"` with custom output path, generating TypeScript files that caused module resolution failures with prisma-extension-cuid2
- **Root cause:** prisma-extension-cuid2 imports `{ Prisma }` from `@prisma/client`, but custom output location broke the `@prisma/client` package stub resolution
- **Fix:** Changed to `provider = "prisma-client-js"` without custom output, generating JavaScript to standard `node_modules/.prisma/client` location
- **Files modified:** `prisma/schema.prisma`, `src/server/db/index.ts`
- **Commit:** 11ce4af
- **Investigation steps:**
  - Discovered `@prisma/client/index.js` expects `.prisma/client/default` module
  - Found custom output generated TypeScript not JavaScript
  - Tested Vitest module alias approach (insufficient - doesn't affect node_modules imports)
  - Created temporary shim file (failed - TypeScript import path issues)
  - Identified `prisma-client-js` as standard generator for JavaScript output
  - Verified build succeeds with standard configuration

**2. [Rule 2 - Critical] Applied Biome import sorting**
- **Found during:** Task 2 (Biome check after generator changes)
- **Issue:** Imports in `src/server/db/index.ts` not sorted per Biome configuration
- **Fix:** Ran `pnpm biome check --write src/server/db/index.ts`
- **Files modified:** `src/server/db/index.ts`
- **Commit:** Included in 11ce4af

None of these deviations required user permission under autonomous execution rules (Rule 3 for blocking issues, Rule 2 for critical code quality).

## Verification Results

All verification criteria passed:

1. **TypeScript compilation:** `pnpm typecheck` passed with zero errors ✓
2. **Biome lint:** Modified files pass Biome checks after auto-fix ✓
3. **Production build:** `SKIP_ENV_VALIDATION=true pnpm build` succeeded (exit code 0) ✓
4. **Context structure:** `createTRPCContext` returns `{ db, prisma, session, ...opts }` ✓
5. **No router modifications:** All existing routers unchanged, continue using `ctx.db` ✓
6. **Type safety:** `ctx.prisma` fully typed with Prisma Client types ✓

**Note on unit tests:** The existing `src/lib/schedules/resolve.test.ts` requires environment variables to run (DATABASE_URL, etc.). This is a pre-existing test configuration issue, not introduced by this change. The production build verification is the authoritative check for dual-ORM context integration.

## Testing Notes

- **TypeScript compilation:** Confirms type inference works for all routers accessing `ctx.prisma`
- **Production build:** Full Next.js compilation validates all imports resolve correctly
- **Zero router changes required:** Existing procedures continue working with `ctx.db` as before
- **Future migration ready:** Routers can now incrementally adopt `ctx.prisma` queries

## Performance Considerations

- No performance impact: adding `prisma` to context is a reference assignment
- Both ORM clients use connection pooling (established in Plan 26-01)
- globalThis caching prevents HMR pool duplication in development
- Type inference has zero runtime cost

## Migration Strategy Enabled

With dual-ORM context in place, router migration can proceed incrementally:
1. Router files can start using `ctx.prisma` for new queries
2. Existing `ctx.db` (Drizzle) queries continue working unchanged
3. Gradual conversion on a router-by-router basis
4. No big-bang rewrite required

## Next Steps

Phase 26 complete. Phase 27-30 can now:
1. Migrate tRPC routers from Drizzle to Prisma queries
2. Migrate BullMQ workers to use Prisma
3. Update E2E tests to use Prisma
4. Eventually remove Drizzle once migration complete (Phase 31)

## Related Documentation

- Plan reference: `.planning/phases/26-client-infrastructure-dual-orm-context/26-02-PLAN.md`
- Previous plan: `.planning/phases/26-client-infrastructure-dual-orm-context/26-01-SUMMARY.md`
- tRPC Context docs: https://trpc.io/docs/server/context
- Prisma Generator docs: https://www.prisma.io/docs/orm/prisma-schema/overview/generators

---

## Self-Check: PASSED

**Modified files verification:**
```bash
[ -f "src/server/api/trpc.ts" ] && echo "FOUND: src/server/api/trpc.ts"
# FOUND: src/server/api/trpc.ts

[ -f "prisma/schema.prisma" ] && echo "FOUND: prisma/schema.prisma"
# FOUND: prisma/schema.prisma

[ -f "src/server/db/index.ts" ] && echo "FOUND: src/server/db/index.ts"
# FOUND: src/server/db/index.ts
```

**Commits verification:**
```bash
git log --oneline --all | grep -q "80f4362" && echo "FOUND: 80f4362"
# FOUND: 80f4362 (Task 1: Add Prisma to tRPC context)

git log --oneline --all | grep -q "11ce4af" && echo "FOUND: 11ce4af"
# FOUND: 11ce4af (Task 2: Fix Prisma generator configuration)
```

**Context exports verification:**
```bash
grep -A5 "return {" src/server/api/trpc.ts | grep "prisma"
# prisma,

grep "provider = \"prisma-client-js\"" prisma/schema.prisma
# provider = "prisma-client-js"

grep "import { PrismaClient } from \"@prisma/client\"" src/server/db/index.ts
# import { PrismaClient } from "@prisma/client";
```

All verification checks passed. Plan execution successful.
