# Phase 29: Auth Migration - Research

**Researched:** 2026-02-12
**Domain:** Better Auth Prisma adapter configuration, auth schema generation, authentication flow verification
**Confidence:** HIGH

## Summary

Phase 29 migrates Better Auth from the Drizzle adapter to the Prisma adapter, regenerates the auth schema for Prisma, and verifies all authentication flows work correctly. Better Auth 1.4+ supports both Drizzle and Prisma adapters with identical functionality. The migration requires three key changes: (1) swap `drizzleAdapter(db, { schema })` for `prismaAdapter(prisma, { provider: "mysql" })` in `src/server/better-auth/config.ts`, (2) regenerate the auth schema using Better Auth's CLI to create Prisma models instead of Drizzle tables, and (3) verify all existing E2E auth tests pass without modification (Better Auth's API surface is adapter-agnostic).

The Drizzle adapter uses the exported `schema` object (all tables combined) and calls Drizzle query methods. The Prisma adapter receives a PrismaClient instance and provider string ("mysql"), then uses Prisma's generated client methods. Better Auth's CLI detects which ORM is in use by reading the config file imports. Running `pnpm auth:generate` after swapping to `prismaAdapter` will generate Prisma models (User, Session, Account, Verification, Organization, Member, Invitation, Subscription) in `prisma/schema.prisma` instead of Drizzle tables in `src/server/db/schema/better-auth.ts`.

**Primary recommendation:** Replace Drizzle adapter config with Prisma adapter config, run `pnpm auth:generate` to regenerate auth schema as Prisma models, add generated models to `prisma/schema.prisma` (Better Auth CLI doesn't auto-append), verify all 9 existing auth E2E test files pass, delete obsolete `src/server/db/schema/better-auth.ts`.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `better-auth` | 1.4.13 (installed) | Authentication framework | Already in use; adapter-agnostic API means migration is config-only |
| `better-auth/adapters/prisma` | (built-in) | Prisma database adapter for Better Auth | Official adapter from Better Auth package |
| `@better-auth/cli` | latest | Schema generation CLI | Official tooling; generates Prisma models automatically |
| `@polar-sh/better-auth` | 1.8.0 (installed) | Polar.sh subscription plugin for Better Auth | Already installed; works with both adapters |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None required | N/A | Migration uses existing Prisma setup from Phase 26 | All infrastructure already in place |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Better Auth Prisma adapter | Write custom auth system | Better Auth handles OAuth, magic links, organizations, and subscriptions out-of-box; custom solution adds months of work |
| CLI schema generation | Manual Prisma model creation | CLI ensures compatibility with Better Auth's internal queries; manual models risk mismatches |
| Gradual migration | Big-bang adapter swap | Better Auth's adapter interface is clean boundary; no partial migration possible |

**Installation:**
No new packages required. `better-auth` and `@prisma/client` already installed.

## Architecture Patterns

### Recommended Auth Configuration Structure
```
src/server/
├── better-auth/
│   ├── config.ts                # Better Auth configuration with Prisma adapter (MODIFY)
│   ├── server.ts                # Server-side auth utilities (UNCHANGED)
│   └── client.ts                # Client-side auth utilities (UNCHANGED)
prisma/
├── schema.prisma                # Prisma schema with auth models (ADD models via CLI)
└── migrations/                  # Drizzle migrations unchanged (Phase 31 cleanup)
```

### Pattern 1: Prisma Adapter Configuration
**What:** Replace Drizzle adapter with Prisma adapter in Better Auth config
**When to use:** Always when migrating Better Auth from Drizzle to Prisma
**Example:**
```typescript
// Source: https://www.better-auth.com/docs/adapters/prisma
// src/server/better-auth/config.ts (BEFORE - Drizzle)
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/server/db";
import { schema } from "../db";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "mysql",
    schema: schema,
  }),
  // ... plugins and other config
});

// src/server/better-auth/config.ts (AFTER - Prisma)
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/server/db";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "mysql",
  }),
  // ... plugins and other config (UNCHANGED)
});
```

**Key differences:**
- Import: `drizzleAdapter` → `prismaAdapter`
- Database client: `db` (Drizzle) → `prisma` (PrismaClient)
- Config: Remove `schema` parameter (Prisma uses generated client, not schema export)
- Provider: `"mysql"` for both adapters (same database)

### Pattern 2: Auth Schema Generation with Better Auth CLI
**What:** Use Better Auth CLI to generate Prisma models for auth tables
**When to use:** After changing adapter to Prisma in config
**Example:**
```bash
# Source: https://www.better-auth.com/docs/concepts/cli
# Run from project root
pnpm auth:generate

# This runs: pnpm dlx @better-auth/cli generate --config src/server/better-auth/config.ts --output prisma/schema-auth.prisma
```

**What gets generated:**
Better Auth CLI detects `prismaAdapter` in config and generates Prisma models:
- `User` (id, name, email, emailVerified, image, createdAt, updatedAt)
- `Session` (id, userId, expiresAt, token, ipAddress, userAgent, activeOrganizationId)
- `Account` (id, userId, providerId, accountId, accessToken, refreshToken, password, etc.)
- `Verification` (id, identifier, value, expiresAt)
- `Organization` (id, name, slug, logo, metadata, createdAt)
- `Member` (id, organizationId, userId, role, createdAt)
- `Invitation` (id, organizationId, email, role, status, expiresAt, inviterId)
- `Subscription` (id, plan, referenceId, status, periodStart, periodEnd, etc.)

**Output location:** CLI outputs to file specified in `package.json` script (`--output prisma/schema-auth.prisma` in current setup)

**Manual step required:** CLI generates standalone file; must manually merge models into `prisma/schema.prisma` (or change output path to append directly)

### Pattern 3: Schema Integration into Existing Prisma Schema
**What:** Merge Better Auth generated models into existing `prisma/schema.prisma`
**When to use:** After running `pnpm auth:generate`
**Example:**
```prisma
// Source: Current project schema.prisma structure
// prisma/schema.prisma (EXISTING)
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
}

// Existing models: Alert, Team, Schedule, etc.
model Alert { ... }
model Team { ... }

// ADD: Better Auth models (generated by CLI)
// Copy from prisma/schema-auth.prisma → prisma/schema.prisma
model User {
  id            String   @id @db.VarChar(36)
  name          String   @db.VarChar(255)
  email         String   @unique @db.VarChar(255)
  emailVerified Boolean  @default(false) @map("email_verified")
  // ... rest of fields
  @@map("user")
}

model Session { ... }
model Account { ... }
// ... rest of auth models
```

**Critical:** Better Auth CLI generates models but doesn't automatically merge into existing schema. Must manually copy models or adjust CLI output path.

### Pattern 4: E2E Test Verification (No Changes Expected)
**What:** Run existing auth E2E tests without modification to verify adapter swap
**When to use:** After schema migration and prisma generate
**Example:**
```bash
# Source: Project e2e/tests/auth/ directory
# Existing auth tests (9 spec files, created pre-Phase 29):
pnpm test:e2e e2e/tests/auth/signup.spec.ts              # AUTH-01 (signup flow)
pnpm test:e2e e2e/tests/auth/signin.spec.ts              # AUTH-02 (signin flow)
pnpm test:e2e e2e/tests/auth/magic-link.spec.ts          # AUTH-03 (magic link)
pnpm test:e2e e2e/tests/auth/forgot-password.spec.ts     # AUTH-04 (password reset pt 1)
pnpm test:e2e e2e/tests/auth/reset-password.spec.ts      # AUTH-04 (password reset pt 2)
pnpm test:e2e e2e/tests/auth/email-verification.spec.ts  # AUTH-05 (email verification)
pnpm test:e2e e2e/tests/auth/protected-routes.spec.ts    # AUTH-06 (auth redirect)
pnpm test:e2e e2e/tests/auth/session-persistence.spec.ts # AUTH-07 (session persistence)

# Run all auth tests
pnpm test:e2e e2e/tests/auth/
```

**Expected outcome:** All tests pass without modification. Better Auth's API surface (`auth.api.*`, `authClient.*`) is adapter-agnostic. Tests interact with auth via API routes (`/api/auth/*`), not database directly.

**Known dependency:** E2E auth helpers (`e2e/utils/auth-helpers.ts`) use Drizzle queries to read verification tokens. Must migrate to Prisma in Phase 30 (Test Migration), but auth flows themselves work in Phase 29.

### Pattern 5: Existing E2E Test Helper Migration (Required for Phase 29)
**What:** Migrate `e2e/utils/auth-helpers.ts` from Drizzle to Prisma to support auth E2E tests
**When to use:** Before running auth E2E tests in Phase 29
**Example:**
```typescript
// e2e/utils/auth-helpers.ts (BEFORE - Drizzle)
import { eq, and, gt } from "drizzle-orm";
import { verification, user, account } from "../../src/server/db/schema/better-auth";
import { getTestDb } from "./db-helpers";

export async function getVerificationToken(email: string): Promise<string | null> {
  const db = await getTestDb();
  const records = await db
    .select({ identifier: verification.identifier })
    .from(verification)
    .where(and(eq(verification.value, email), gt(verification.expiresAt, new Date())))
    .limit(1);
  return records[0]?.identifier ?? null;
}

// e2e/utils/auth-helpers.ts (AFTER - Prisma)
import { getTestPrisma } from "./db-helpers";

export async function getVerificationToken(email: string): Promise<string | null> {
  const prisma = await getTestPrisma();
  const record = await prisma.verification.findFirst({
    where: {
      value: email,
      expiresAt: { gt: new Date() }
    },
    select: { identifier: true }
  });
  return record?.identifier ?? null;
}
```

**Migration scope:** 7 functions in `auth-helpers.ts` use Drizzle queries (getVerificationToken, createTestUser, verifyUserEmail, cleanupTestUser, isUserVerified, createVerificationToken, and helper queries within these functions).

### Anti-Patterns to Avoid
- **Don't mix adapters:** Using `drizzleAdapter` with `prisma` client (or vice versa) causes runtime errors. Adapter and client must match.
- **Don't manually write auth models:** Better Auth CLI generates exact schema required by internal queries. Manual models risk field/type mismatches.
- **Don't skip E2E test verification:** Adapter swap is low-risk but critical; auth failures break entire app. Verify all flows.
- **Don't delete Drizzle before cleanup phase:** Phase 31 handles Drizzle removal. Deleting in Phase 29 breaks non-migrated E2E helpers.
- **Don't assume test helpers auto-migrate:** E2E test helpers query database directly using Drizzle; must migrate to Prisma for tests to run.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Auth schema generation | Manually write Prisma models for User, Session, etc. | Better Auth CLI `generate` command | CLI ensures schema matches Better Auth's internal queries; manual models risk runtime errors |
| Database adapter abstraction | Custom wrapper for Drizzle/Prisma switching | Better Auth's built-in adapters | Adapters are officially maintained and tested; custom wrapper adds maintenance burden |
| E2E test data setup | Mock auth responses in tests | Direct database operations via Prisma | Tests verify full auth flow including database writes; mocks hide adapter issues |
| Auth flow verification | Manual testing of each flow | Existing E2E test suite (9 spec files) | Automated tests catch regressions; manual testing is error-prone and slow |

**Key insight:** Better Auth's adapter interface is a clean abstraction. The CLI, adapters, and test infrastructure already exist. Migration is configuration change + schema regeneration, not code rewrite.

## Common Pitfalls

### Pitfall 1: CLI Overwrites Existing Prisma Schema
**What goes wrong:** Running `pnpm auth:generate` with default output path overwrites `prisma/schema.prisma`, losing existing models (Alert, Team, Schedule, etc.)
**Why it happens:** Better Auth CLI doesn't merge schemas; it generates standalone file at specified output path
**How to avoid:** Configure `--output` to separate file (`prisma/schema-auth.prisma`), then manually merge into `prisma/schema.prisma`
**Warning signs:** After CLI run, `prisma/schema.prisma` only contains auth models; domain models (Alert, Team) missing
**Source:** [Better Auth CLI Documentation](https://www.better-auth.com/docs/concepts/cli)

### Pitfall 2: Forgetting to Run prisma generate After Schema Changes
**What goes wrong:** TypeScript errors: "Property 'user' does not exist on type 'PrismaClient'"; runtime errors: "PrismaClient does not know about model User"
**Why it happens:** Adding models to `prisma/schema.prisma` doesn't auto-regenerate PrismaClient; must run `pnpm prisma generate`
**How to avoid:** Always run `pnpm prisma generate` after modifying schema (adds models to generated client)
**Warning signs:** TypeScript errors on `prisma.user.*`, `prisma.session.*`, etc.; IntelliSense doesn't show new models
**Source:** [Prisma Client Generation](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/generating-prisma-client)

### Pitfall 3: E2E Tests Fail Because Helpers Still Use Drizzle
**What goes wrong:** Auth E2E tests fail with "Cannot find module 'drizzle-orm'" or "db.query.verification is not a function"
**Why it happens:** `e2e/utils/auth-helpers.ts` imports Drizzle schema and uses Drizzle query methods; Prisma adapter doesn't expose these
**How to avoid:** Migrate `auth-helpers.ts` to use Prisma queries before running E2E tests
**Warning signs:** Test failures in signup, signin, magic-link flows; error messages reference Drizzle imports
**Source:** Current codebase `e2e/utils/auth-helpers.ts` (lines 9-22 import Drizzle schema)

### Pitfall 4: Missing Database URL in Prisma Adapter Config
**What goes wrong:** Better Auth throws "Unable to connect to database" at runtime; Prisma adapter can't initialize
**Why it happens:** `prismaAdapter(prisma, { provider })` requires initialized PrismaClient; if `prisma` instance not connected, adapter fails
**How to avoid:** Import `prisma` from `@/server/db` (existing singleton with connection pool), not a new PrismaClient instance
**Warning signs:** Runtime error on first auth operation (signup, signin); Prisma connection timeout errors
**Source:** Phase 26 research (Prisma singleton pattern with connection pooling)

### Pitfall 5: Organization Plugin Tables Missing from Generated Schema
**What goes wrong:** Organization-related auth features fail; signup with org creation throws "Table 'organization' doesn't exist"
**Why it happens:** Better Auth CLI detects plugins from config but may not generate all models if config parsing fails
**How to avoid:** Verify `organization()` plugin in config before CLI run; check generated schema includes Organization, Member, Invitation models
**Warning signs:** Generated schema has User/Session/Account but missing Organization, Member, Invitation
**Source:** [Better Auth Organization Plugin](https://www.better-auth.com/docs/plugins/organization)

## Code Examples

Verified patterns from official sources and current codebase:

### Complete Adapter Migration
```typescript
// Source: src/server/better-auth/config.ts
// BEFORE (Drizzle adapter)
import { createId } from "@paralleldrive/cuid2";
import { checkout, polar, portal, webhooks } from "@polar-sh/better-auth";
import { Polar } from "@polar-sh/sdk";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink, organization } from "better-auth/plugins";
import { db } from "@/server/db";
import { schema } from "../db";
import { member, subscription } from "../db/schema/better-auth";

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "mysql",
    schema: schema,
  }),
  // ... rest unchanged
});

// AFTER (Prisma adapter)
import { createId } from "@paralleldrive/cuid2";
import { checkout, polar, portal, webhooks } from "@polar-sh/better-auth";
import { Polar } from "@polar-sh/sdk";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { magicLink, organization } from "better-auth/plugins";
import { prisma } from "@/server/db";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "mysql",
  }),
  // ... rest unchanged
});
```

**Changes:**
1. Import: `drizzleAdapter` → `prismaAdapter`
2. Import: `db` → `prisma` (from `@/server/db`)
3. Remove: `schema` import and parameter
4. Remove: `member`, `subscription` imports (Prisma adapter doesn't need schema exports)
5. Unchanged: All plugins, email senders, hooks, and configuration

### Schema Generation Workflow
```bash
# Source: package.json auth:generate script + Better Auth CLI docs
# Step 1: Update adapter in config (see above)

# Step 2: Generate auth schema
pnpm auth:generate
# Outputs to: prisma/schema-auth.prisma (per package.json script)

# Step 3: Manually merge into main schema
# Open prisma/schema-auth.prisma
# Copy models: User, Session, Account, Verification, Organization, Member, Invitation, Subscription
# Paste into prisma/schema.prisma (below existing models)

# Step 4: Regenerate Prisma Client
pnpm prisma generate

# Step 5: Verify types
# TypeScript should recognize prisma.user, prisma.session, etc.
```

### E2E Test Helper Migration (Partial Example)
```typescript
// Source: e2e/utils/auth-helpers.ts (migration example)
// BEFORE (Drizzle)
import { and, desc, eq, gt } from "drizzle-orm";
import { verification } from "../../src/server/db/schema/better-auth";
import { getTestDb } from "./db-helpers";

export async function getVerificationToken(
  email: string,
  type: "email-verification"
): Promise<string | null> {
  const db = await getTestDb();
  const records = await db
    .select({ identifier: verification.identifier, value: verification.value })
    .from(verification)
    .where(and(eq(verification.value, email), gt(verification.expiresAt, new Date())))
    .orderBy(desc(verification.createdAt))
    .limit(1);

  if (records.length === 0) return null;
  return records[0].identifier.replace("email-verification:", "");
}

// AFTER (Prisma)
import { getTestPrisma } from "./db-helpers";

export async function getVerificationToken(
  email: string,
  type: "email-verification"
): Promise<string | null> {
  const prisma = await getTestPrisma();
  const record = await prisma.verification.findFirst({
    where: {
      value: email,
      expiresAt: { gt: new Date() }
    },
    select: { identifier: true },
    orderBy: { createdAt: 'desc' }
  });

  if (!record) return null;
  return record.identifier.replace("email-verification:", "");
}
```

**Migration notes:**
- Replace `db.select().from().where()` with `prisma.model.findFirst({ where })`
- Replace `and(eq(...), gt(...))` with object syntax `{ field: value, otherField: { gt: value } }`
- Replace `orderBy(desc(field))` with `orderBy: { field: 'desc' }`
- Replace `limit(1)` with `findFirst` (implicit limit 1)
- Replace `getTestDb()` with `getTestPrisma()` (new helper function in `db-helpers.ts`)

### E2E Test Database Helper Addition
```typescript
// Source: e2e/utils/db-helpers.ts (NEW - add alongside existing getTestDb)
import { PrismaClient } from "@prisma/client";
import { env } from "../../src/env";

let testPrisma: PrismaClient | null = null;

export async function getTestPrisma(): Promise<PrismaClient> {
  if (!testPrisma) {
    testPrisma = new PrismaClient({
      datasources: {
        db: { url: env.DATABASE_URL }
      },
      log: process.env.DEBUG ? ['query', 'error', 'warn'] : ['error']
    });
  }
  return testPrisma;
}

export async function disconnectTestPrisma(): Promise<void> {
  if (testPrisma) {
    await testPrisma.$disconnect();
    testPrisma = null;
  }
}
```

**Usage:** E2E tests call `getTestPrisma()` instead of `getTestDb()` after migration. Keeps existing Drizzle helper for non-auth tests (migrate in Phase 30).

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Better Auth Drizzle adapter | Better Auth Prisma adapter | Phase 29 (2026-02-12) | No API changes; adapter swap is transparent to application code |
| Drizzle schema exports for Better Auth | Prisma generated client for Better Auth | Better Auth 1.4+ (2024) | CLI generates Prisma models; no manual schema object required |
| Manual auth schema creation | CLI-generated auth schema | Better Auth CLI (2024) | Schema guaranteed compatible with Better Auth internals |
| Mixed ORM test helpers | Prisma-only test helpers | Phase 29 (E2E auth), Phase 30 (full migration) | Gradual migration; auth helpers first, rest in Phase 30 |

**Deprecated/outdated:**
- **Drizzle adapter for Better Auth:** Still supported but project is migrating to Prisma. Adapter will be removed in Phase 31 cleanup.
- **src/server/db/schema/better-auth.ts:** Drizzle schema file auto-generated by CLI. Will be deleted after Prisma schema in place.
- **E2E test Drizzle queries:** `e2e/utils/auth-helpers.ts` currently uses Drizzle; must migrate to Prisma for Phase 29 tests to pass.

## Open Questions

1. **Better Auth CLI Output Path Strategy**
   - What we know: CLI can output to any path via `--output` flag; current setup uses `prisma/schema-auth.prisma`
   - What's unclear: Should CLI output directly to `prisma/schema.prisma` (requires careful merging) or separate file (requires manual copy)?
   - Recommendation: Keep separate file output; safer to review generated models before merging into main schema

2. **E2E Test Helper Migration Scope**
   - What we know: `auth-helpers.ts` uses 7 Drizzle-based functions; must migrate for auth tests to run
   - What's unclear: Should we migrate all E2E helpers (including `db-helpers.ts`, `cleanup.ts`) in Phase 29, or just auth helpers?
   - Recommendation: Migrate only `auth-helpers.ts` in Phase 29; migrate remaining helpers in Phase 30 (Test Migration) to minimize scope

3. **Subscription Model Compatibility**
   - What we know: Current subscription model has deprecated Stripe fields; Better Auth Polar plugin expects specific fields
   - What's unclear: Will CLI-generated Subscription model match existing schema, or require manual field additions?
   - Recommendation: Compare generated model with current `prisma/schema.prisma` Subscription model; merge any custom fields (deprecation comments, etc.)

4. **Migration Rollback Strategy**
   - What we know: Adapter swap is code-only change (no database migration); can revert by switching back to Drizzle adapter
   - What's unclear: If auth tests fail after migration, what's the rollback procedure?
   - Recommendation: Git commit before adapter swap; if issues arise, revert commit and investigate in branch. No database rollback needed.

## Sources

### Primary (HIGH confidence)
- [Better Auth Prisma Adapter Documentation](https://www.better-auth.com/docs/adapters/prisma) - Official adapter configuration
- [Better Auth CLI Documentation](https://www.better-auth.com/docs/concepts/cli) - Schema generation commands
- [Prisma Official Better Auth Guide](https://www.prisma.io/docs/guides/betterauth-nextjs) - Integration walkthrough
- [Better Auth Database Concepts](https://www.better-auth.com/docs/concepts/database) - Adapter architecture overview
- [Better Auth Drizzle Adapter Documentation](https://www.better-auth.com/docs/adapters/drizzle) - Current adapter reference

### Secondary (MEDIUM confidence)
- Current codebase `src/server/better-auth/config.ts` - Existing Drizzle adapter setup
- Current codebase `e2e/utils/auth-helpers.ts` - E2E test helper patterns requiring migration
- Current codebase `e2e/tests/auth/*.spec.ts` - 9 existing auth test files verifying flows
- Current codebase `package.json` - `auth:generate` script configuration
- Phase 26 research (`26-RESEARCH.md`) - Prisma singleton pattern and connection pooling

### Tertiary (LOW confidence)
- None - all findings verified against official Better Auth and Prisma documentation

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Better Auth official adapters, Prisma already integrated in Phase 26
- Architecture: HIGH - Adapter swap is documented pattern, CLI usage is official workflow
- Pitfalls: HIGH - Schema overwrite, missing generate, Drizzle helper dependencies documented in official guides
- Code examples: HIGH - Patterns verified against current codebase and official docs

**Research date:** 2026-02-12
**Valid until:** 90 days (Better Auth 1.4+ stable, Prisma adapter interface unlikely to change)

**Project-specific context:**
- Current auth: Better Auth 1.4.13 with Drizzle adapter, organization plugin, Polar subscription plugin
- Current ORM: Prisma 7.4.0 (installed Phase 26), Drizzle ORM (to be removed Phase 31)
- Auth config: `src/server/better-auth/config.ts` uses `drizzleAdapter(db, { schema })`
- Auth schema: `src/server/db/schema/better-auth.ts` (Drizzle tables, auto-generated)
- E2E auth tests: 9 spec files (signup, signin, magic-link, password-reset, email-verification, protected-routes, session-persistence)
- E2E helpers: `e2e/utils/auth-helpers.ts` uses Drizzle queries (must migrate)
- Database: MySQL 8 via PrismaMariaDb adapter (Phase 26 setup)
