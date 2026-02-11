# Project Research Summary

**Project:** Drizzle to Prisma ORM Migration
**Domain:** Database ORM Migration (Drizzle ORM → Prisma ORM 7)
**Researched:** 2026-02-11
**Confidence:** HIGH

## Executive Summary

Migrating NEAR IRM from Drizzle ORM to Prisma 7 requires a structured, incremental approach focused on preserving type safety and avoiding production downtime. This is a database access layer swap in a production incident response system with MySQL 8, tRPC 11, BullMQ workers, and Better Auth. The recommended strategy is an Expand-and-Contract pattern: introspect the existing schema to create a Prisma baseline, run both ORMs in parallel during transition (dual-ORM context), migrate tRPC routers and workers incrementally, then remove Drizzle dependencies.

The key technical challenges center on Prisma 7's mandatory driver adapter architecture, preserving JSON column type safety through code generation, and manually reconstructing Drizzle's relation definitions that don't transfer during introspection. Critical risks include enum duplication during introspection (MySQL column-level enums become schema-level duplicates), connection pool exhaustion from multiple client instances, and cascade behavior changes if foreign key constraints aren't explicitly verified. The migration requires approximately 34-56 hours across schema translation, query refactoring in 10+ routers, worker updates, and E2E test rewrites.

Success depends on meticulous preparation: create a relation mapping document before introspection, install `prisma-json-types-generator` to preserve discriminated union types in JSON columns, implement singleton pattern for Prisma Client to prevent pool exhaustion, and establish E2E test abstraction layers before touching the ORM. The baselining strategy preserves existing data and migration history while establishing Prisma Migrate as the source of truth going forward. This is not a quick drop-in replacement—it's a foundational change requiring careful sequencing and validation at each step.

## Key Findings

### Recommended Stack

Prisma 7 introduces mandatory driver adapters for MySQL, replacing Drizzle's direct connection pooling. The migration requires four core packages (`prisma`, `@prisma/client`, `@prisma/adapter-mariadb`, `mariadb`) with strict version alignment, plus `prisma-zod-generator` (v2.0+) to replace `drizzle-zod` for runtime validation.

**Core technologies:**
- **Prisma 7.4.0** (CLI + Client): Type-safe query builder with MySQL 8 via driver adapter — mandatory adapter architecture eliminates direct connections
- **@prisma/adapter-mariadb 7.4.0**: MySQL connection adapter wrapping `mariadb` Node.js driver — required for Prisma 7's new driver adapter pattern
- **prisma-zod-generator 2.0+**: Generates Zod schemas from Prisma models — actively maintained replacement for `drizzle-zod`, solves schema drift issue
- **Better Auth Prisma adapter**: Built-in adapter (`better-auth/adapters/prisma`) — first-class integration, no version changes needed

**Critical compatibility constraints:**
- Node.js v20.19+, v22.12+, or v24.0+ (Prisma 7 requirement)
- Next.js 16 + Turbopack: Must use default Prisma Client output path (custom paths break bundling)
- Prisma 7 is ESM-only: Requires `"type": "module"` in package.json for BullMQ workers
- `prisma migrate dev` no longer auto-runs `prisma generate` (manual step required)

### Expected Features

Prisma must provide 1:1 replacements for all existing Drizzle patterns (table stakes) while unlocking new capabilities like nested writes and relation load strategy tuning.

**Must have (table stakes):**
- Nested relation queries — Replace `db.query.*.findFirst({ with })` with `prisma.*.findFirst({ include })`
- Transaction support — `db.transaction()` → `prisma.$transaction()` with near-identical API
- Type-safe query results — Prisma generated types via `Prisma.ModelGetPayload<{...}>` replace Drizzle's `$inferSelect`
- JSON column type preservation — Requires `prisma-json-types-generator` with schema AST comments to preserve `TargetConfig`, `MatchingRules` discriminated unions
- MySQL enum support — Schema-level enums replace Drizzle's column-level enums (simpler syntax, same runtime)
- Conditional idempotent updates — `updateMany` with complex `where` clauses replaces Drizzle's `and(eq(...), ne(...))`
- Organization-scoped queries — Object syntax `{ organizationId: value }` replaces function builders

**Should have (competitive advantages):**
- Incremental migration support — Official Prisma guide allows gradual Drizzle→Prisma transition via dual-ORM pattern
- Better migration DX — `prisma migrate dev` provides clearer feedback than `drizzle-kit`, creates version-controlled SQL
- Relation load strategy (5.10+) — Choose `"join"` (single SQL) vs `"query"` (app-level merge) per query for performance tuning
- Nested writes — `create({ data: { escalations: { create: {...} } } })` atomically creates parent+children, reducing transaction boilerplate
- Zod auto-generation — Eliminates manual schema maintenance (current pain point: manual Zod schemas drift from DB)

**Defer (v2+):**
- Prisma Accelerate — Paid caching layer; defer until proven performance need
- Prisma Optimize — AI query optimization; defer until post-migration profiling
- TypedSQL for raw queries — Not currently needed (no raw SQL in codebase)

### Architecture Approach

The migration follows an Expand-and-Contract pattern with 9 sequential phases: introspect existing schema to create baseline, instantiate Prisma Client singleton, add dual-ORM support to tRPC context (both `ctx.db` and `ctx.prisma`), migrate routers incrementally (simplest → most complex), migrate BullMQ workers, swap Better Auth adapter, update E2E test infrastructure, remove Drizzle dependencies, and document changes.

**Major components:**
1. **Prisma Client Singleton** (`src/server/db.ts`) — Replaces Drizzle's connection pool with globalThis-cached PrismaClient instance to prevent pool exhaustion in Next.js HMR and BullMQ workers
2. **tRPC Context (Dual-ORM)** — Temporarily expose both `ctx.db` (Drizzle) and `ctx.prisma` during transition, allowing router-by-router migration without breaking unchanged routers
3. **Schema Introspection + Baselining** — Use `prisma db pull` to generate schema from existing MySQL tables, create baseline migration with `prisma migrate diff --from-empty`, mark as applied without executing (data already exists)
4. **JSON Type Generator Setup** — Install `prisma-json-types-generator` BEFORE introspection, annotate JSON columns with AST comments (`/// [TargetConfig]`) to preserve TypeScript discriminated unions
5. **Better Auth Adapter Swap** — Replace `drizzleAdapter(db, { schema })` with `prismaAdapter(prisma)` after schema migration, run `@better-auth/cli generate --provider prisma` to add auth tables
6. **E2E Test Abstraction Layer** — Create `e2e/utils/db-fixtures.ts` with wrapper functions (`createAlert()`, `deleteAllAlerts()`) BEFORE migration, allowing ORM swap without rewriting 50+ test files

### Critical Pitfalls

1. **MySQL Enum Introspection Duplication** — Prisma introspects column-level MySQL enums as separate schema enums (`alert_state`, `alert_audit_log_alert_state`), generating 15+ duplicate enums instead of reusable types. Prevention: Manually consolidate enums after introspection, use `@@map("alert_state")` to preserve MySQL names. Detected by excessive `enum` definitions in schema.

2. **JSON Column Type Loss** — Drizzle's `json("config").$type<TargetConfig>()` becomes untyped `Json` in Prisma, erasing discriminated union safety for notification configs and alert payloads. Prevention: Install `prisma-json-types-generator` BEFORE introspection, create `src/types/prisma-json.ts` with namespace, annotate columns with AST comments. Critical for compile-time safety.

3. **Relation Name Loss** — Drizzle's `relations()` metadata doesn't transfer; Prisma generates generic names (`user` instead of `acknowledgedByUser`). Prevention: Create relation mapping document listing Drizzle→Prisma names before migration, manually rename and add missing many-side relations after introspection.

4. **Foreign Key Cascade Mismatch** — Prisma introspection may incorrectly infer `onDelete` behavior if MySQL constraints don't match Drizzle definitions, risking accidental orphaning or cascade deletes. Prevention: Audit existing constraints with SQL before introspection, compare with Drizzle `{ onDelete: "cascade" }` definitions, test cascade behavior in staging.

5. **Zero-Downtime Requires Expand-Contract** — Direct ORM swap during deployment causes immediate failure (competing migration systems, different APIs). Prevention: Use dual-ORM pattern with both clients in tRPC context, migrate routes incrementally, remove Drizzle only after all code uses Prisma. This is not a single-step migration.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Schema Foundation & Introspection
**Rationale:** Must establish Prisma schema before any code changes; introspection automates 90% of schema translation but requires manual cleanup
**Delivers:** Prisma schema matching existing database, baseline migration, generated Prisma Client types
**Addresses:** Schema conversion (FEATURES: type-safe queries), enum consolidation (PITFALLS: MySQL enum duplication)
**Avoids:** Manual schema rewrite (hours saved), custom ID generation conflicts (validate early)
**Research flag:** LOW — Standard Prisma introspection workflow; follow official baselining guide

### Phase 2: Client Infrastructure & Singleton Setup
**Rationale:** Prisma Client instantiation pattern must be correct before first query to prevent connection pool exhaustion
**Delivers:** Singleton Prisma Client in `src/server/db.ts`, connection pooling configuration, dev mode HMR safety
**Addresses:** Connection management (STACK: driver adapter setup), pool exhaustion prevention (PITFALLS: singleton pattern)
**Avoids:** Multiple client instances (PITFALLS: connection pool exhaustion under load)
**Research flag:** LOW — Official Prisma Next.js best practices, T3 stack patterns

### Phase 3: tRPC Context (Dual-ORM Bridge)
**Rationale:** Enables incremental router migration by exposing both ORMs simultaneously; prerequisite for Phase 4
**Delivers:** tRPC context with `ctx.db` (Drizzle) and `ctx.prisma` (Prisma) coexisting
**Addresses:** Incremental adoption (FEATURES: gradual migration), router independence
**Avoids:** All-or-nothing context change (PITFALLS: breaking all procedures at once)
**Research flag:** LOW — Standard tRPC pattern, well-documented in examples-next-prisma-starter

### Phase 4: Incremental Router Migration (10 Routers)
**Rationale:** Migrate simplest routers first (preferences, integrations) to validate pattern before complex routers (alerts, policies)
**Delivers:** All tRPC routers using Prisma Client, verified query patterns, relation loading tested
**Addresses:** Query syntax migration (FEATURES: nested relations, transactions), type safety preservation
**Avoids:** Relation name loss (PITFALLS: manual mapping from Phase 1), cascade behavior issues (tested per router)
**Research flag:** MEDIUM — Query patterns are 1:1 documented, but JSON column typing needs validation per router (especially alert router with discriminated unions)

### Phase 5: BullMQ Worker Migration (5 Workers)
**Rationale:** Workers are isolated from routers, can be migrated independently; critical path for alert processing pipeline
**Delivers:** Alert ingestion, notification delivery, escalation, resolution workers using Prisma
**Addresses:** Worker query migration (FEATURES: transactions in acknowledge/resolve), ESM compatibility (STACK: Prisma 7 ESM-only)
**Avoids:** Connection pool sharing issues (reuse singleton), Prisma 7 ESM crashes (PITFALLS: module format validation)
**Research flag:** MEDIUM — BullMQ + Prisma 7 ESM compatibility needs testing (limited community reports for this specific combo)

### Phase 6: Better Auth Adapter Swap
**Rationale:** Auth is critical path; migrate after routers proven stable to avoid cascading failures
**Delivers:** Better Auth using Prisma adapter, auth tables in Prisma schema, all auth flows tested
**Addresses:** Auth integration (STACK: Better Auth Prisma adapter), schema generation
**Avoids:** Schema conflict (PITFALLS: CLI overwrite with wrong provider), production auth failure
**Research flag:** LOW — Official Better Auth Prisma adapter guide covers this; experimental joins optimization is optional

### Phase 7: E2E Test Infrastructure
**Rationale:** Tests block CI/CD; migrate after application code proven to unblock deployment
**Delivers:** E2E factories using Prisma API, db-helpers rewritten, global setup using `prisma migrate deploy`
**Addresses:** Test refactoring (FEATURES: API syntax change), fixture creation patterns
**Avoids:** Test abstraction layer retroactive creation (PITFALLS: should exist from Phase 0, but can add if missed)
**Research flag:** LOW — Prisma testing docs cover factory patterns; straightforward API translation

### Phase 8: Drizzle Removal & Cleanup
**Rationale:** Only safe after all code paths verified with Prisma; removes migration complexity
**Delivers:** Drizzle dependencies removed, package scripts updated, schema files deleted, dual-ORM code removed
**Addresses:** Final migration completion (no Drizzle imports remain)
**Avoids:** Premature removal (ensure no missed worker scripts or background jobs)
**Research flag:** NONE — Mechanical cleanup phase

### Phase 9: Documentation & Team Onboarding
**Rationale:** Update CLAUDE.md and migration guide after migration validated in production
**Delivers:** Updated project documentation, Prisma command reference, migration retrospective
**Addresses:** Knowledge transfer, future developer onboarding
**Avoids:** Outdated documentation causing confusion
**Research flag:** NONE — Documentation phase

### Phase Ordering Rationale

- **Schema introspection first** because Prisma Client generation depends on schema; no code changes possible until types exist
- **Client singleton before context** because context instantiation assumes client exists with correct pooling configuration
- **Dual-ORM context enables incremental router migration** instead of risky all-or-nothing swap; proven pattern for zero-downtime migrations
- **Routers before workers** because routers are higher risk (user-facing, synchronous), workers can be migrated independently
- **Better Auth after routers** because auth is critical path; wait until Prisma query patterns validated in production-like load
- **E2E tests last among code changes** because tests validate application behavior; migrate after application proven correct
- **Cleanup only after full validation** to preserve rollback option; premature Drizzle removal blocks emergency rollbacks

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 4 (Router Migration):** JSON column type safety validation — `prisma-json-types-generator` integration with discriminated unions needs testing against actual `TargetConfig` types
- **Phase 5 (Worker Migration):** BullMQ + Prisma 7 ESM compatibility — Limited community examples for this specific stack; needs staging validation for worker startup and job retry behavior

Phases with standard patterns (skip research-phase):
- **Phase 1:** Prisma introspection is well-documented with official baselining guide
- **Phase 2:** Singleton pattern is official Prisma + Next.js best practice
- **Phase 3:** Dual-ORM context is standard tRPC pattern (examples-next-prisma-starter)
- **Phase 6:** Better Auth Prisma adapter has official guide with code examples
- **Phase 7:** Prisma testing docs cover E2E factory patterns comprehensively
- **Phases 8-9:** Mechanical cleanup and documentation (no unknowns)

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Official Prisma 7 + Better Auth docs verified; Turbopack compatibility relies on community blog posts (not official docs) |
| Features | HIGH | Official Prisma migration guide documents all Drizzle→Prisma query pattern mappings; feature parity confirmed |
| Architecture | HIGH | Official baselining workflow, tRPC examples repo, Next.js integration guide all confirmed; multi-file schema (Prisma 6.7+) GA since June 2025 |
| Pitfalls | HIGH | 80%+ verified with official sources or multiple community reports; MySQL enum duplication, JSON type loss, relation mapping all confirmed |

**Overall confidence:** HIGH

### Gaps to Address

**During Phase 1 (Schema):**
- **JSON column type inference accuracy:** `prisma-json-types-generator` compatibility with complex discriminated unions (TargetConfig with email/slack/webhook variants) needs validation in actual codebase — test with real tRPC router that uses discriminated union
- **Enum consolidation strategy:** Exact mapping of 7 MySQL enums to Prisma schema enums needs manual review (introspection will generate 15+ duplicates) — create enum mapping spreadsheet before introspection

**During Phase 4 (Routers):**
- **Prisma query performance vs. Drizzle:** Relation queries may cause N+1 issues; current Drizzle `.with({ auditLog: true })` uses optimized joins, Prisma's `.include()` behavior needs profiling — add query logging, benchmark with production data volume in staging

**During Phase 5 (Workers):**
- **BullMQ job retry with Prisma transactions:** If job starts processing with Drizzle and retries after ORM swap, does state persistence work? Needs testing — validate job retry behavior in staging during dual-ORM transition
- **Prisma Migrate history conflict:** How to handle existing `drizzle_migrations` table when introducing `_prisma_migrations`? Can both coexist during dual-ORM phase? Test introspection behavior with existing migrations

**During Phase 7 (E2E):**
- **MySQL 8 JSON filtering:** Prisma's JSON querying (e.g., `where: { labels: { path: ["severity"], equals: "critical" } }`) is less mature for MySQL than PostgreSQL — test JSON filtering patterns against MySQL 8 in E2E suite

**Mitigation strategy:** Each gap has a validation task embedded in corresponding phase; none are blockers (workarounds exist), but testing in staging before production is critical.

## Sources

### Primary (HIGH confidence)
- [Prisma MySQL Quickstart](https://www.prisma.io/docs/getting-started/prisma-orm/quickstart/mysql) — Driver adapter requirements, MySQL setup
- [Better Auth Prisma Adapter](https://www.better-auth.com/docs/adapters/prisma) — Adapter configuration, schema generation
- [Migrate from Drizzle to Prisma](https://www.prisma.io/docs/guides/migrate-from-drizzle) — Official migration strategy, query pattern mapping
- [Prisma Baselining](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining) — Baseline migration process for existing databases
- [Prisma Client Instantiation](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/instantiate-prisma-client) — Singleton pattern for Next.js
- [Prisma Upgrade to v7](https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7) — Breaking changes (ESM-only, auto-seeding removed)
- [tRPC Examples Next Prisma Starter](https://github.com/trpc/examples-next-prisma-starter) — tRPC + Prisma integration patterns

### Secondary (MEDIUM confidence)
- [prisma-zod-generator npm](https://www.npmjs.com/package/prisma-zod-generator) — Zod schema generation (124k weekly downloads, actively maintained)
- [prisma-json-types-generator npm](https://www.npmjs.com/package/prisma-json-types-generator) — JSON type safety via AST comments
- [Prisma Multi-File Schema](https://www.prisma.io/blog/organize-your-prisma-schema-with-multi-file-support) — Domain-based schema organization (Prisma 6.7+ GA)
- [Prisma ORM vs Drizzle Comparison](https://www.prisma.io/docs/orm/more/comparisons/prisma-and-drizzle) — Feature comparison, type checking performance
- [Expand and Contract Pattern](https://www.prisma.io/dataguide/types/relational/expand-and-contract-pattern) — Zero-downtime migration strategy

### Tertiary (LOW confidence, needs validation)
- [Prisma v7 + Next.js 16 Turbopack Fix](https://www.buildwithmatija.com/blog/migrate-prisma-v7-nextjs-16-turbopack-fix) — Custom output path breaks Turbopack (community blog, not official docs)
- [Prisma 7 + Next.js 16 Compatibility](https://medium.com/@chakhit.kanchana/fixes-the-issue-where-prisma-7-is-not-compatible-with-nextjs-16-564dc6979636) — `connection()` workaround for static rendering
- [Zero-Downtime Migration with Prisma](https://kevinsimper.medium.com/how-to-migrate-with-prisma-without-downtime-c7c87f4995a) — Expand-contract implementation (community post)

---
*Research completed: 2026-02-11*
*Ready for roadmap: yes*
