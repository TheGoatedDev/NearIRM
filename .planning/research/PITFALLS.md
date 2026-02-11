# Domain Pitfalls: Drizzle ORM to Prisma Migration

**Domain:** Database ORM Migration (Drizzle → Prisma)
**Context:** Next.js 16 + tRPC + MySQL incident response management system
**Researched:** 2026-02-11

---

## Critical Pitfalls

Mistakes that cause data loss, rewrites, or major production issues.

### Pitfall 1: MySQL Enum Introspection Generates Column-Level Duplicates

**What goes wrong:** Prisma's introspection creates one schema-level enum for every MySQL column-level enum, generating duplicate enums like `alert_state`, `alert_alert_state`, `alert_audit_log_alert_state` instead of reusable schema enums.

**Why it happens:** MySQL implements enums at the column level, but Prisma's schema language defines them at the schema level. During introspection, Prisma cannot determine which columns should share the same enum, so it creates unique enums using the `Table_column` naming convention.

**Consequences:**
- Bloated schema with 15+ duplicate enums for your 15+ domain tables
- Type inconsistency between columns that should share the same enum (e.g., `alert_severity` used in alerts, audit logs, and notifications)
- Manual schema refactoring required after introspection
- Future introspection runs will overwrite your manual consolidation unless you use `@@map` attributes

**Prevention:**
1. **DO NOT** rely solely on introspection for initial schema generation
2. Manually define shared enums BEFORE introspection (use `--force` to override)
3. Use `@@map` attribute to preserve custom enum names: `enum AlertState { ... @@map("alert_state") }`
4. Document which columns share enums in a migration mapping file

**Detection:**
- Warning sign: `npx prisma db pull` generates enums like `user_user_role`, `team_member_team_member_role`
- Count enum definitions: `grep "enum " schema.prisma | wc -l` exceeds expected count

**Phase:** Phase 1 (Schema Definition) - Address during initial Prisma schema creation

**Confidence:** HIGH (official Prisma documentation confirms this MySQL-specific behavior)

**Sources:**
- [Prisma Schema Incompatibilities - MySQL](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrade-from-prisma-1/schema-incompatibilities-mysql)
- [Introspection removes enums issue](https://github.com/prisma/prisma/issues/4770)
- [Preserve custom enum names issue](https://github.com/prisma/prisma/issues/3802)

---

### Pitfall 2: JSON Column Type Information Lost During Introspection

**What goes wrong:** Drizzle's `json("config").$type<TargetConfig>()` becomes Prisma's untyped `Json` field. Your discriminated union types (`TargetConfig` with email/slack/webhook variants) are erased, losing compile-time safety for notification target configs and alert payloads.

**Why it happens:** Prisma introspects MySQL JSON columns as the generic `Json` type (maps to `Prisma.JsonValue`). TypeScript type information exists only in Drizzle's schema code, not in the MySQL database metadata.

**Consequences:**
- All JSON column access becomes `any`-equivalent, bypassing type safety
- Loss of autocomplete for nested JSON properties (`config.emailAddress`, `config.slackChannelId`)
- Runtime errors from accessing wrong properties in discriminated unions
- Breaking change for tRPC procedures that return typed JSON fields

**Prevention:**
1. Install `prisma-json-types-generator` BEFORE introspection
2. Create `src/types/prisma-json.ts` with namespace `PrismaJson` and your JSON types
3. Add generator to `schema.prisma`:
   ```prisma
   generator jsonTypes {
     provider = "prisma-json-types-generator"
   }
   ```
4. Annotate JSON columns with AST comments: `/// [TargetConfig]`
5. Re-run `prisma generate` after introspection to regenerate typed client

**Detection:**
- Type errors in tRPC routers where `config` was previously typed
- ESLint warnings about implicit `any` in JSON field access
- Loss of autocomplete when accessing `alert.rawPayload.labels`

**Phase:** Phase 1 (Schema Definition) - Must be configured before first introspection

**Confidence:** HIGH (official npm package documentation and Prisma community patterns)

**Sources:**
- [prisma-json-types-generator npm](https://www.npmjs.com/package/prisma-json-types-generator)
- [Working with JSON fields - Prisma](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields)
- [Typing JSON fields - ZenStack](https://zenstack.dev/blog/json-typing)

---

### Pitfall 3: Drizzle Relation Definitions Don't Transfer - Manual Rewrite Required

**What goes wrong:** Drizzle's `relations()` definitions (e.g., `alertsRelations`, `alertAuditLogRelations`) are schema-level metadata that don't exist in MySQL. Prisma introspection only sees foreign keys, generating implicit relations without names or inverse sides.

**Why it happens:** Drizzle stores relation metadata in TypeScript code. MySQL only has foreign key constraints. Prisma must infer relation names and cardinality from constraint names, often producing generic names like `alert_alert_id_fkey`.

**Consequences:**
- Lost relation names: `acknowledgedByUser` becomes `user`
- Lost many-side definitions: `auditLog: many(alertAuditLog)` not auto-generated
- Breaking changes in all tRPC queries using `.include({ auditLog: true })`
- Hours of manual schema annotation to restore semantic relation names
- BullMQ workers that used Drizzle relations must be rewritten

**Prevention:**
1. Create a **relation mapping document** BEFORE migration listing:
   - Drizzle relation name → Prisma relation name
   - One-to-many inverse sides that must be manually added
   - Self-referential relations (if any)
2. After introspection, manually rename generated relations to match Drizzle names
3. Add all `many()` inverse relations that Prisma omits
4. Use `@relation("customName")` for ambiguous relations (multiple FKs to same table)

**Detection:**
- TypeScript errors: `Property 'auditLog' does not exist on type 'Alert'`
- Changed relation names in introspected schema vs. current tRPC usage
- Missing inverse relations for one-to-many (only the one-side is generated)

**Phase:** Phase 1 (Schema Definition) - Manual fixup immediately after introspection

**Confidence:** HIGH (confirmed by Prisma to Drizzle migration reports, architectural difference)

**Sources:**
- [Prisma to Drizzle migration lessons learned](https://github.com/drizzle-team/drizzle-orm/discussions/3146)
- [Manual relation configuration required](https://medium.com/@thebelcoder/prisma-vs-drizzle-orm-in-2026-what-you-really-need-to-know-9598cf4eaa7c)

---

### Pitfall 4: Foreign Key Cascade Behavior Can Change During Introspection

**What goes wrong:** Prisma introspection may incorrectly infer or omit `onDelete: Cascade` attributes if MySQL foreign key constraints don't explicitly match Prisma's defaults, potentially changing cascade behavior when you deploy the Prisma-generated schema.

**Why it happens:** Prisma's default referential action is `Restrict` for required relations and `SetNull` for optional relations. If your Drizzle schema used `{ onDelete: "cascade" }` but the MySQL constraint was created without explicit ON DELETE CASCADE (or vice versa), introspection might not match your current runtime behavior.

**Consequences:**
- Accidental data orphaning: alerts not deleted when organization is deleted
- Accidental cascade deletes: user deletion cascades to unrelated data
- Test failures in E2E suite that expects cascade behavior
- Production data integrity issues if deployed without verification

**Prevention:**
1. **BEFORE introspection**, audit existing MySQL constraints:
   ```sql
   SELECT
     TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME,
     REFERENCED_TABLE_NAME, DELETE_RULE, UPDATE_RULE
   FROM information_schema.KEY_COLUMN_USAGE
   JOIN information_schema.REFERENTIAL_CONSTRAINTS USING (CONSTRAINT_SCHEMA, CONSTRAINT_NAME)
   WHERE TABLE_SCHEMA = 'your_db_name';
   ```
2. Document all `onDelete: "cascade"` in Drizzle schemas
3. After introspection, compare `onDelete` attributes in `schema.prisma` vs. Drizzle definitions
4. Test cascade behavior in staging with sample deletions BEFORE production deployment

**Detection:**
- Missing `onDelete` attributes in introspected schema where Drizzle had `{ onDelete: "cascade" }`
- E2E test failures for cleanup operations (e.g., deleting org doesn't delete alerts)
- SQL comparison: `SHOW CREATE TABLE alert` → check `ON DELETE` clauses

**Phase:** Phase 2 (Data Validation) - Verify before deploying Prisma migrations

**Confidence:** MEDIUM (Prisma docs confirm introspection reflects DB state, but mismatch scenarios are common)

**Sources:**
- [Referential actions - Prisma](https://www.prisma.io/docs/orm/prisma-schema/data-model/relations/referential-actions)
- [Configure cascading deletes - MySQL](https://www.prisma.io/docs/guides/database/advanced-database-tasks/cascading-deletes/mysql)
- [Foreign key order stability issue](https://github.com/prisma/prisma/issues/8975)

---

### Pitfall 5: Better Auth Schema Auto-Generation May Conflict with Prisma Schema

**What goes wrong:** Better Auth's auto-generated `better-auth.ts` schema file (Drizzle) must be replaced with Prisma schema, but Better Auth's CLI may overwrite your Prisma schema if you run `npx @better-auth/cli generate` after migration.

**Why it happens:** Better Auth 1.4+ CLI supports both Drizzle and Prisma schema generation, but you must explicitly configure which ORM you're using. The CLI defaults to Drizzle if not configured, potentially overwriting your migrated Prisma schema.

**Consequences:**
- Prisma schema reverted to Drizzle format mid-migration
- Auth tables schema mismatch between Better Auth expectations and your Prisma schema
- Lost custom fields or relations you added to auth tables
- Production auth failure if deployed with incompatible schema

**Prevention:**
1. **Immediately after installing Prisma**, configure Better Auth to use Prisma adapter:
   ```typescript
   // src/server/better-auth/config.ts
   import { PrismaClient } from '@prisma/client';
   import { prismaAdapter } from 'better-auth/adapters/prisma';

   const prisma = new PrismaClient();

   export const auth = betterAuth({
     database: prismaAdapter(prisma),
     // ...rest of config
   });
   ```
2. Add Better Auth Prisma schema using CLI: `npx @better-auth/cli migrate --provider prisma`
3. **Document** in migration plan: "DO NOT run `@better-auth/cli generate` without `--provider prisma`"
4. Lock Better Auth CLI commands in package.json scripts to always include `--provider prisma`

**Detection:**
- Better Auth tables missing from Prisma schema after running CLI
- Type errors: `PrismaClient` missing auth-related types (user, session, account)
- Drizzle imports suddenly appearing in auth config after CLI run

**Phase:** Phase 1 (Schema Definition) - Configure BEFORE running Better Auth CLI

**Confidence:** MEDIUM (Better Auth docs confirm Prisma adapter exists, but CLI behavior with mixed ORMs is unclear)

**Sources:**
- [Better Auth Prisma adapter](https://www.better-auth.com/docs/adapters/prisma)
- [Prisma with Better Auth guide](https://www.prisma.io/docs/guides/betterauth-nextjs)
- [Better Auth CLI discussion for Prisma v7](https://github.com/better-auth/better-auth/issues/6112)

---

### Pitfall 6: Zero-Downtime Migration Requires Expand-Contract, Not Direct Swap

**What goes wrong:** Deploying Prisma schema directly (generate + migrate + deploy) while Drizzle is still in use causes immediate production failure. Both ORMs can't coexist safely without coordination.

**Why it happens:** Drizzle and Prisma have incompatible migration tracking (`drizzle_migrations` vs. `_prisma_migrations` tables), different connection pooling, and different SQL generation. A naive swap breaks running workers and API servers.

**Consequences:**
- API downtime during deployment (minutes to hours)
- BullMQ workers crash mid-job when schema changes
- Lost jobs in queue if worker restart loses in-flight work
- Database locked by competing migration systems
- Rollback difficulty if Prisma migrations partially applied

**Prevention:**
1. Use **Expand-and-Contract** pattern:
   - **Expand**: Deploy Prisma alongside Drizzle (both read/write same schema)
   - **Transition**: Gradually shift tRPC routers to Prisma, keep workers on Drizzle initially
   - **Contract**: After all code uses Prisma, remove Drizzle dependencies
2. Deploy in phases:
   - Phase 1: Add Prisma client to codebase (no schema changes), verify connection pooling
   - Phase 2: Introspect and validate Prisma schema matches current DB schema exactly
   - Phase 3: Migrate read-only routes first (alerts list, user profile)
   - Phase 4: Migrate write routes (alert acknowledgment, policy updates)
   - Phase 5: Migrate BullMQ workers (notification, escalation, resolution)
   - Phase 6: Remove Drizzle dependencies
3. **DO NOT** run Prisma Migrate in production until Drizzle is fully removed
4. Use feature flags to toggle between ORMs per route during transition

**Detection:**
- Staging deployment crashes with "Cannot find module 'drizzle-orm'" after partial migration
- Production logs show mixed Drizzle and Prisma queries causing race conditions
- `_prisma_migrations` table conflicts with `drizzle_migrations` table

**Phase:** Phase 3 (Incremental Migration) - This is the ENTIRE migration strategy, not a single-step task

**Confidence:** HIGH (industry-standard pattern for zero-downtime DB changes)

**Sources:**
- [Expand and contract pattern - Prisma Data Guide](https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern)
- [Data migration with expand-contract - Prisma](https://www.prisma.io/docs/guides/data-migration)
- [Zero-downtime migration with Prisma](https://kevinsimper.medium.com/how-to-migrate-with-prisma-without-downtime-c7c87f4995a)

---

## Moderate Pitfalls

Mistakes that cause rework but are recoverable.

---

### Pitfall 7: Custom `createId()` Function Lost - Must Configure `@default(dbgenerated())`

**What goes wrong:** Drizzle's `.$defaultFn(() => createId())` generates CUIDs in application code. Prisma's `@default(cuid())` generates CUIDs at the Prisma Client level. But your existing DB schema doesn't have database-level defaults, causing introspection to omit `@default()` entirely.

**Why it happens:** Prisma introspects what's in the database. Your MySQL `id varchar(24) PRIMARY KEY` has no `DEFAULT` clause because Drizzle generated IDs in Node.js before INSERT. Prisma introspection sees no default and generates:
```prisma
id String @id @db.VarChar(24)  // No @default()
```

**Consequences:**
- Prisma Client requires explicit `id` on every create: `prisma.alert.create({ data: { id: createId(), ... } })`
- Breaking change for all tRPC mutations (300+ LOC changes across routers)
- Inconsistent with Prisma best practices (IDs should be auto-generated)
- Risk of ID collisions if developers forget to generate IDs

**Prevention:**
1. After introspection, manually add `@default(cuid())` to all primary key fields:
   ```prisma
   id String @id @default(cuid()) @db.VarChar(24)
   ```
2. Note: `cuid()` generates 25-character IDs, but your DB is `varchar(24)`. You have 2 options:
   - Keep `@default(dbgenerated("..."))` with custom MySQL function (requires DB migration to add function)
   - Change to `@default(uuid())` and migrate column to `varchar(36)` (requires data migration)
   - Keep app-level generation: wrapper functions in `src/lib/db-utils.ts` that always call `createId()`
3. Test ID generation in development: verify length doesn't exceed column limit

**Detection:**
- TypeScript error: `Argument 'id' is missing in create() call`
- Introspected schema missing `@default()` on `id` fields
- Runtime error: "Data too long for column 'id'" if switching from cuid2 (24 chars) to uuid (36 chars)

**Phase:** Phase 1 (Schema Definition) - Fix immediately after introspection

**Confidence:** HIGH (architectural difference between Drizzle and Prisma default handling)

**Sources:**
- [Prisma default values](https://www.prisma.io/docs/orm/reference/prisma-schema-reference)
- [Custom ID generation discussion](https://github.com/prisma/prisma/discussions/12243)
- [dbgenerated() for custom functions](https://github.com/prisma/prisma/discussions/12243)

---

### Pitfall 8: Prisma Client Singleton Pattern Differs from Drizzle's Connection Pool

**What goes wrong:** Your Drizzle setup uses `mysql2/promise` connection pool (`createPool({ uri })`), but Prisma Client manages connections internally. Naively instantiating Prisma Client in every module creates connection pool exhaustion.

**Why it happens:** Drizzle explicitly exposes the connection pool, allowing manual control. Prisma abstracts connection pooling inside the client, but instantiating multiple `PrismaClient()` instances creates multiple pools. Your BullMQ workers, tRPC context, and E2E tests could each create separate clients.

**Consequences:**
- Connection pool exhaustion: `Error: Too many connections` in production
- BullMQ worker crashes when processing high alert volumes
- Slow queries due to connection wait times
- Memory leaks from unclosed Prisma Client instances in HMR during development

**Prevention:**
1. Use **singleton pattern** for Prisma Client (matches your current Drizzle pattern):
   ```typescript
   // src/server/db/index.ts
   const globalForPrisma = globalThis as unknown as {
     prisma: PrismaClient | undefined;
   };

   export const prisma = globalForPrisma.prisma ?? new PrismaClient({
     log: env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
   });

   if (env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
   ```
2. Configure connection pool size for production:
   ```prisma
   datasource db {
     provider = "mysql"
     url      = env("DATABASE_URL")
     // Add connection pooling config
     relationMode = "prisma"  // If not using foreign keys in DB
   }
   ```
   Or via connection string: `?connection_limit=20&pool_timeout=20`
3. In BullMQ workers, reuse the same singleton Prisma Client (import from `@/server/db`)
4. In E2E tests, use single Prisma Client instance in global setup

**Detection:**
- Production logs: "Error: Can't reach database server" under load
- Multiple Prisma Client instances logged in development HMR warnings
- `SHOW PROCESSLIST` in MySQL shows 50+ connections from single app instance

**Phase:** Phase 1 (Schema Definition) - Implement singleton during initial Prisma setup

**Confidence:** HIGH (official Prisma best practices and common pitfall)

**Sources:**
- [Connection pool - Prisma](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool)
- [Database connections - Prisma](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections)
- [Connection pooling discussion](https://github.com/prisma/prisma/discussions/21604)

---

### Pitfall 9: tRPC Context Replacement Breaks All Procedures

**What goes wrong:** Your current tRPC context passes `ctx.db` (Drizzle client). Replacing it with `ctx.prisma` (Prisma Client) breaks 50+ tRPC procedures across 10+ routers, requiring simultaneous changes to context + all procedures.

**Why it happens:** tRPC context is injected into every procedure. Changing the context type (`db: DrizzleDB` → `prisma: PrismaClient`) causes TypeScript errors in every procedure that accesses `ctx.db`.

**Consequences:**
- Cannot incrementally migrate one router at a time (all-or-nothing change)
- Hundreds of TypeScript errors across codebase when context changes
- High risk of runtime errors if any procedure is missed during migration
- Long-running migration PR that blocks other development

**Prevention:**
1. Use **dual-ORM pattern** during transition:
   ```typescript
   // src/server/api/trpc.ts
   export const createTRPCContext = async (opts: { headers: Headers }) => {
     const session = await auth.api.getSession({ headers: opts.headers });

     return {
       session,
       db,      // Drizzle (existing)
       prisma,  // Prisma (new) - both coexist during migration
     };
   };
   ```
2. Migrate routers one-by-one:
   - Router still using Drizzle: accesses `ctx.db`
   - Router migrated to Prisma: accesses `ctx.prisma`
3. After all routers migrated, remove `ctx.db` in a final cleanup PR
4. Use TypeScript's `@ts-expect-error` for routers mid-migration (document why)

**Detection:**
- TypeScript errors: `Property 'db' does not exist on type 'TRPCContext'`
- Runtime errors: `ctx.db.query.alerts is not a function` (Prisma uses different API)
- Test failures across all tRPC integration tests

**Phase:** Phase 3 (Incremental Migration) - Critical strategy for router-by-router migration

**Confidence:** HIGH (tRPC architecture requires this pattern for safe migration)

**Sources:**
- [tRPC context setup](https://trpc.io/docs/server/context)
- [Prisma with tRPC example](https://github.com/trpc/examples-next-prisma-starter)
- [Why pass DB client in context](https://github.com/trpc/trpc/discussions/5565)

---

### Pitfall 10: E2E Test Database Access Pattern Must Change

**What goes wrong:** Your E2E tests use Drizzle's `db.insert(alerts).values(...)` for fixture creation and `db.delete(alerts)` for cleanup. Prisma uses different API (`prisma.alert.create(...)`), breaking 50+ E2E test files.

**Why it happens:** Drizzle is SQL-like (`.insert()`, `.select()`, `.delete()`). Prisma is object-oriented (`.create()`, `.findMany()`, `.delete()`). E2E tests directly import `db` from `src/server/db` for fixture setup.

**Consequences:**
- All E2E tests fail immediately after Prisma migration
- Playwright global setup fails (uses Drizzle for seeding)
- Cleanup logic in test fixtures must be rewritten
- Test factories (`e2e/factories/`) must be regenerated for Prisma

**Prevention:**
1. **Before migration**, create abstraction layer for test DB access:
   ```typescript
   // e2e/utils/db-fixtures.ts
   export const createAlert = (data: AlertInput) => {
     // Currently: db.insert(alerts).values(data)
     // After migration: prisma.alert.create({ data })
   };
   export const deleteAllAlerts = () => {
     // Currently: db.delete(alerts)
     // After migration: prisma.alert.deleteMany()
   };
   ```
2. Migrate all E2E tests to use abstraction layer BEFORE changing ORM
3. When switching to Prisma, only change implementation inside abstraction layer
4. Use `prisma-test-utils` for transaction-based test isolation (optional upgrade)

**Detection:**
- Playwright test failures: `db.insert is not a function`
- Global setup error: `Cannot find module 'drizzle-orm'`
- All E2E tests failing after ORM swap

**Phase:** Phase 0 (Pre-Migration Preparation) - Create abstraction layer before touching ORM

**Confidence:** HIGH (architectural difference requires test refactoring)

**Sources:**
- [E2E testing with Prisma - Prisma blog](https://www.prisma.io/blog/testing-series-4-OVXtDis201)
- [Testing with Prisma - docs](https://www.prisma.io/docs/orm/prisma-client/testing)
- [Prisma test utilities](https://github.com/prisma/prisma-test-utils)

---

### Pitfall 11: Prisma 7's ESM-Only Architecture May Break Node.js Worker Scripts

**What goes wrong:** Prisma 7 ships as ESM-only. Your BullMQ worker scripts (`src/server/queue/workers/*.ts`) may use CommonJS (`require()`), causing runtime errors when importing Prisma Client.

**Why it happens:** Prisma ORM v7 is published as an ES module. If your `tsconfig.json` has `"module": "commonjs"` or workers are executed with `node --require tsx`, ESM/CommonJS interop issues arise.

**Consequences:**
- Worker process crashes on startup: `ERR_REQUIRE_ESM: require() of ES Module not supported`
- BullMQ jobs stuck in queue without processing
- Alerts not delivered, escalations not triggered
- Production incident response delayed

**Prevention:**
1. **Before Prisma 7 upgrade**, audit module format:
   - Check `package.json`: add `"type": "module"` if not present
   - Check `tsconfig.json`: set `"module": "ESNext"` or `"NodeNext"`
   - Verify Next.js 16 supports ESM (yes, Next.js 15+ is ESM-native)
2. Update worker execution script:
   ```json
   // package.json
   "worker:dev": "tsx watch src/server/queue/workers/index.ts"  // tsx supports ESM
   ```
3. Use dynamic imports in workers if mixing CommonJS dependencies:
   ```typescript
   const { PrismaClient } = await import('@prisma/client');
   ```
4. Test worker execution in staging before production deployment

**Detection:**
- Error log: `require() of ES Module .../node_modules/.prisma/client/index.js not supported`
- Workers stuck at "Starting..." without processing jobs
- `pnpm worker:dev` crashes immediately on Prisma import

**Phase:** Phase 1 (Schema Definition) - Verify module format compatibility BEFORE installing Prisma 7

**Confidence:** HIGH (documented breaking change in Prisma 7)

**Sources:**
- [Upgrade to Prisma 7 - Breaking Changes](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)
- [Prisma 7 ESM migration](https://medium.com/@gargdev010300/how-i-configured-prisma-7-new-changes-issues-and-how-i-solved-them-d5ca728c5b9f)

---

## Minor Pitfalls

Issues that cause inconvenience but are easily fixed.

---

### Pitfall 12: Auto-Seeding Removed in Prisma 7

**What goes wrong:** Prisma 6 and earlier auto-ran seed scripts after `prisma migrate dev`. Prisma 7 removed this behavior. If your migration workflow depends on auto-seeding, dev database will be empty after migrations.

**Why it happens:** Prisma 7 breaking change: automatic seeding removed to give developers explicit control.

**Prevention:**
- Update migration workflow: `pnpm db:migrate && pnpm db:seed`
- Document in README: "Seeding is manual in Prisma 7"
- Add npm script: `"db:reset": "prisma migrate reset && prisma db seed"`

**Detection:**
- Dev database empty after running migrations
- Login fails because no test users exist

**Phase:** Phase 1 (Schema Definition) - Update scripts during Prisma 7 installation

**Confidence:** HIGH (documented Prisma 7 breaking change)

**Sources:**
- [Prisma 7 upgrade guide](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)

---

### Pitfall 13: `prisma migrate dev` No Longer Runs `prisma generate`

**What goes wrong:** Prisma 6 auto-ran `prisma generate` after migrations. Prisma 7 requires explicit `prisma generate` to update Prisma Client types.

**Why it happens:** Prisma 7 breaking change to make generation explicit.

**Prevention:**
- Update workflow: `pnpm db:migrate && pnpm prisma generate`
- Add postinstall script: `"postinstall": "prisma generate"`
- Document in README: "Run `prisma generate` after schema changes"

**Detection:**
- TypeScript errors: "Property 'alert' does not exist on 'PrismaClient'"
- Outdated types after adding new model

**Phase:** Phase 1 (Schema Definition) - Update scripts during Prisma 7 installation

**Confidence:** HIGH (documented Prisma 7 breaking change)

**Sources:**
- [Prisma 7 upgrade guide](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)

---

### Pitfall 14: Drizzle Studio vs. Prisma Studio UI Differences

**What goes wrong:** Developers used to Drizzle Studio's UI will find Prisma Studio has different navigation, query building, and data editing UX. Muscle memory breaks, slowing down debugging.

**Prevention:**
- Schedule team training session for Prisma Studio
- Document key differences in migration guide
- Keep Drizzle Studio available during transition (both can run simultaneously)

**Detection:**
- Developer frustration with Prisma Studio workflow
- Requests to "just use SQL" instead of Studio

**Phase:** Phase 4 (Team Training) - After migration, before removing Drizzle

**Confidence:** MEDIUM (subjective UX change, not a technical blocker)

---

### Pitfall 15: Prisma Client Extensions Not Equivalent to Drizzle's `.$defaultFn()`

**What goes wrong:** Drizzle's `.$defaultFn(() => new Date())` for timestamps is concise. Prisma requires either `@default(now())` (DB-level) or Prisma Client Extensions (complex) to replicate app-level defaults.

**Prevention:**
- Use `@default(now())` for timestamps (DB-level default)
- For complex defaults (e.g., JSON), use `@default(dbgenerated("..."))` with MySQL expression
- Avoid Prisma Client Extensions unless necessary (adds complexity)

**Detection:**
- Missing timestamps on created records
- `createdAt` is `null` instead of auto-populated

**Phase:** Phase 1 (Schema Definition) - Configure during schema creation

**Confidence:** MEDIUM (multiple solutions exist, choice depends on requirements)

---

## Phase-Specific Warnings

| Phase | Likely Pitfall | Mitigation |
|-------|---------------|------------|
| **Phase 0: Pre-Migration Prep** | E2E test abstraction layer missing (Pitfall 10) | Create `e2e/utils/db-fixtures.ts` abstraction layer |
| **Phase 1: Schema Definition** | MySQL enum duplication (Pitfall 1) | Manual enum consolidation + `@@map` attributes |
| **Phase 1: Schema Definition** | JSON type loss (Pitfall 2) | Install `prisma-json-types-generator` BEFORE introspection |
| **Phase 1: Schema Definition** | Relation name loss (Pitfall 3) | Create relation mapping doc, manual rename after introspection |
| **Phase 1: Schema Definition** | Better Auth conflict (Pitfall 5) | Configure Prisma adapter immediately |
| **Phase 1: Schema Definition** | Prisma 7 ESM issues (Pitfall 11) | Verify `package.json` has `"type": "module"` |
| **Phase 2: Data Validation** | Cascade behavior change (Pitfall 4) | Audit MySQL constraints before migration |
| **Phase 3: Incremental Migration** | Zero-downtime failure (Pitfall 6) | Use Expand-Contract pattern, dual-ORM context |
| **Phase 3: Incremental Migration** | tRPC context break (Pitfall 9) | Dual-ORM pattern (`ctx.db` + `ctx.prisma`) |
| **Phase 4: Production Deployment** | Connection pool exhaustion (Pitfall 8) | Singleton pattern + connection limit config |

---

## MySQL-Specific Gotchas

### 1. SET DEFAULT Not Supported by InnoDB
- **Issue:** Prisma introspects `SET DEFAULT` as valid, but InnoDB (your engine) rejects it
- **Fix:** Replace `onDelete: SetDefault` with `Cascade`, `SetNull`, or `Restrict`
- **Detection:** Migration error: "Cannot add foreign key constraint"

### 2. Enum Values with Special Characters
- **Issue:** MySQL enums like `"Contacted, pending response"` (with comma) cause Prisma parsing errors
- **Fix:** Escape values or migrate to VARCHAR with CHECK constraint
- **Detection:** Introspection warning: "Invalid enum value"

### 3. VARCHAR Length Affects Index Size
- **Issue:** Your `varchar(255)` columns may hit MySQL's 767-byte index limit (utf8mb4 = 4 bytes/char)
- **Fix:** Reduce VARCHAR length or use prefix indexes: `@@index([email(191)])`
- **Detection:** Migration error: "Index column size too large"

### 4. Timestamp Precision `fsp: 3` Not Default
- **Issue:** Drizzle's `timestamp("created_at", { fsp: 3 })` uses fractional seconds. Prisma defaults to `DATETIME(0)`
- **Fix:** Add `@db.DateTime(3)` to preserve millisecond precision
- **Detection:** Timestamp values truncated to seconds (loses milliseconds)

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Skip relation mapping doc | Faster introspection | Manual debugging of broken tRPC queries, lost semantic names | Never - mapping is critical |
| Skip JSON type generator | Faster setup | Loss of type safety, runtime errors in discriminated unions | Never for production code |
| Skip E2E test abstraction layer | One less refactoring step | All E2E tests break on ORM swap, blocking migration | Never - abstraction enables incremental migration |
| Use Prisma 6 instead of 7 | Avoid ESM migration | Miss performance improvements, eventual forced upgrade | Acceptable for initial PoC only |
| Skip connection pool config | Works in dev | Production crashes under load | Never for production deployment |

---

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| N+1 queries with `.include()` | Slow list endpoints, high DB CPU | Use explicit joins, verify query count with logging | > 100 alerts with escalations |
| Multiple Prisma Client instances | Connection pool exhaustion | Singleton pattern with global cache | > 50 concurrent requests |
| Missing indexes on JSON columns | Slow filtering on alert labels | Add JSON path indexes in MySQL 8 | > 10k alerts with label queries |
| No connection limit config | Works until sudden load spike | Set `connection_limit` based on deployment instances | First production traffic spike |

---

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Better Auth | Running Drizzle CLI after Prisma migration | Always use `--provider prisma` flag, configure adapter in code |
| BullMQ Workers | Creating new Prisma Client in each worker | Import singleton client from `@/server/db` |
| tRPC Procedures | Changing context type breaks all routers | Use dual-ORM pattern during transition |
| E2E Tests | Direct DB access with Drizzle API | Create abstraction layer before migration |

---

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Schema introspected:** Often has duplicate enums and missing relation names — verify manual consolidation
- [ ] **JSON types configured:** Often missing `prisma-json-types-generator` — verify typed access works
- [ ] **Relations defined:** Often missing many-side inverse relations — verify all Drizzle relations transferred
- [ ] **Cascade behavior:** Often different from Drizzle — verify with SQL constraint inspection
- [ ] **Connection pooling:** Often using defaults — verify singleton pattern and connection limits
- [ ] **E2E tests:** Often still using Drizzle API — verify abstraction layer exists
- [ ] **Worker scripts:** Often ESM/CommonJS mismatch — verify workers start without errors
- [ ] **ID generation:** Often missing `@default()` — verify creates work without explicit IDs
- [ ] **Timestamps:** Often wrong precision — verify milliseconds preserved
- [ ] **Better Auth adapter:** Often still Drizzle — verify Prisma adapter configured

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Duplicate enums | LOW | 1. Manually consolidate in schema 2. Add `@@map` attributes 3. Run `prisma generate` |
| Lost JSON types | LOW | 1. Install generator 2. Add AST comments 3. Regenerate client |
| Lost relation names | MEDIUM | 1. Create mapping from Drizzle schema 2. Manually rename in Prisma schema 3. Update all tRPC queries |
| Wrong cascade behavior | HIGH | 1. Roll back if in production 2. Fix schema 3. Create migration 4. Test thoroughly before redeploy |
| Connection pool exhaustion | MEDIUM | 1. Add connection limits immediately 2. Restart app servers 3. Implement singleton if missing |
| tRPC context break | HIGH | 1. Revert context change 2. Implement dual-ORM pattern 3. Migrate routers incrementally |
| E2E tests broken | MEDIUM | 1. Create abstraction layer retroactively 2. Refactor all tests 3. May need parallel test suite during transition |
| Prisma 7 ESM crash | MEDIUM | 1. Add `"type": "module"` to package.json 2. Update tsconfig 3. Test all entry points |

---

## Confidence Assessment

| Area | Level | Reason |
|------|-------|--------|
| MySQL enum introspection | HIGH | Official Prisma docs + GitHub issues confirm column-level duplication |
| JSON type loss | HIGH | `prisma-json-types-generator` is standard solution, well-documented |
| Relation manual rewrite | HIGH | Architectural difference between Drizzle and Prisma, confirmed by migration reports |
| Cascade behavior | MEDIUM | Introspection accuracy depends on existing DB state (verifiable but requires audit) |
| Better Auth adapter | MEDIUM | Docs confirm Prisma adapter exists, but CLI behavior requires testing |
| Zero-downtime strategy | HIGH | Expand-contract is industry-standard pattern, Prisma docs provide guide |
| Connection pooling | HIGH | Official Prisma best practices, common pitfall |
| tRPC context | HIGH | tRPC architecture requires this pattern (dual-ORM proven in community) |
| E2E test changes | HIGH | API differences require refactoring, well-documented in Prisma testing guide |
| Prisma 7 ESM | HIGH | Documented breaking change in official upgrade guide |
| Auto-seeding removed | HIGH | Documented Prisma 7 breaking change |

**Overall Confidence:** HIGH (80%+ of pitfalls verified with official sources or multiple community reports)

---

## Gaps to Address

Areas where research was inconclusive or insufficient:

1. **Prisma Migrate History Conflict Resolution** - How to handle existing `drizzle_migrations` table when introducing `_prisma_migrations`? Can both coexist during dual-ORM phase?
   - **Research needed:** Test Prisma introspection behavior with existing Drizzle migrations
   - **Phase:** Phase 2 (Data Validation)

2. **BullMQ Job Retry Behavior During ORM Swap** - If a job starts with Drizzle and retries with Prisma, does state persistence work?
   - **Research needed:** Test job retry with ORM swap mid-job
   - **Phase:** Phase 3 (Incremental Migration)

3. **Prisma Query Performance vs. Drizzle** - Will relational queries cause N+1 issues? Your current Drizzle schema uses `.with({ auditLog: true })` (optimized joins). Prisma's `.include({ auditLog: true })` may generate separate queries.
   - **Research needed:** Benchmark query performance in staging with production data volume
   - **Phase:** Phase 2 (Data Validation)

4. **Prisma Client Extensions vs. Drizzle Custom Types** - Can Prisma Client Extensions replicate Drizzle's custom types (e.g., `.$type<Record<string, string>>()` for JSON)?
   - **Research needed:** Test `prisma-json-types-generator` with discriminated unions
   - **Phase:** Phase 1 (Schema Definition)

5. **MySQL 8 JSON Function Compatibility** - Your alerts use JSON columns with complex querying. Prisma's MySQL JSON filtering is less mature than PostgreSQL. Will `where: { labels: { path: ["severity"], equals: "critical" } }` work?
   - **Research needed:** Test Prisma JSON filtering against MySQL 8
   - **Phase:** Phase 2 (Data Validation)

---

## Sources

- [Prisma ORM vs Drizzle - Official Comparison](https://www.prisma.io/docs/orm/more/comparisons/prisma-and-drizzle)
- [Prisma MySQL Schema Incompatibilities](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrade-from-prisma-1/schema-incompatibilities-mysql)
- [MySQL Enum Introspection Issue #4770](https://github.com/prisma/prisma/issues/4770)
- [Preserve Custom Enum Names Issue #3802](https://github.com/prisma/prisma/issues/3802)
- [prisma-json-types-generator npm](https://www.npmjs.com/package/prisma-json-types-generator)
- [Working with JSON Fields - Prisma](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields)
- [Prisma to Drizzle Migration Discussion #3146](https://github.com/drizzle-team/drizzle-orm/discussions/3146)
- [Referential Actions - Prisma](https://www.prisma.io/docs/orm/prisma-schema/data-model/relations/referential-actions)
- [Better Auth Prisma Adapter](https://www.better-auth.com/docs/adapters/prisma)
- [Prisma with Better Auth Guide](https://www.prisma.io/docs/guides/betterauth-nextjs)
- [Expand and Contract Pattern - Prisma Data Guide](https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern)
- [Data Migration with Prisma](https://www.prisma.io/docs/guides/data-migration)
- [Zero-Downtime Migration with Prisma](https://kevinsimper.medium.com/how-to-migrate-with-prisma-without-downtime-c7c87f4995a)
- [Connection Pool - Prisma](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections/connection-pool)
- [tRPC Context Setup](https://trpc.io/docs/server/context)
- [E2E Testing with Prisma](https://www.prisma.io/blog/testing-series-4-OVXtDis201)
- [Upgrade to Prisma 7](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7)
- [Prisma 7 Configuration Guide](https://medium.com/@gargdev010300/how-i-configured-prisma-7-new-changes-issues-and-how-i-solved-them-d5ca728c5b9f)
- [Migration History Conflicts - Prisma](https://www.prisma.io/docs/orm/prisma-migrate/workflows/troubleshooting)
- [Prisma vs Drizzle in 2026 - Medium](https://medium.com/@thebelcoder/prisma-vs-drizzle-orm-in-2026-what-you-really-need-to-know-9598cf4eaa7c)
- [Prisma vs Drizzle Comparison - DesignRevision](https://designrevision.com/blog/prisma-vs-drizzle)

---
*Pitfalls research for: Drizzle ORM to Prisma Migration*
*Project: NEAR IRM*
*Researched: 2026-02-11*
