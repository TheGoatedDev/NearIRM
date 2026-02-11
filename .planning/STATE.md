# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-11)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 27 - Router Migration

## Current Position

Phase: 27 of 31 (Router Migration)
Plan: 1 of TBD in current phase
Status: In progress
Last activity: 2026-02-11 — Phase 27 Plan 01 complete

Progress: [█████████████████████████░░] 84% (26/31 phases complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 113 plans (through Phase 27 Plan 01)
- Average duration: ~6.5 minutes (Phase 27-01: 320s)
- Total execution time: 17 days (2026-01-24 to 2026-02-11)

**By Milestone:**

| Milestone | Phases | Days | Plans |
|-----------|--------|------|-------|
| v1.0 Backend | 1-5 | 6 days | 32 plans |
| v1.1 Frontend | 6-9 | 2 days | 19 plans |
| v1.2 Marketing | 10-17 | 8 days | 31 plans |
| v1.3 E2E Tests | 18-24 | 2 days | 25 plans |
| v1.4 Prisma Migration | 25-31 | 0 days | 6 plans |

**Recent Executions:**

| Phase | Plan | Duration | Tasks | Files | Date |
|-------|------|----------|-------|-------|------|
| 27-01 | Simple Router Migration | 320s (5m 20s) | 2 | 3 | 2026-02-11 |
| 26-02 | tRPC Dual-ORM Context | 518s (8m 38s) | 2 | 3 | 2026-02-11 |
| 26-01 | Client Infrastructure | 264s (4m 24s) | 2 | 2 | 2026-02-11 |

**Recent Trend:**
- Phase 27 in progress: Plan 01 completed in 5m 20s (2 tasks, migrated delivery/target/integrations routers to Prisma)
- Phase 26 complete: Dual-ORM context + Prisma client infrastructure
- Trend: Router migration from Drizzle to Prisma using include/select and $queryRaw

*Updated after Phase 27 Plan 01 completion*
| Phase 27 P03 | 252 | 2 tasks | 2 files |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [27-01]: Use Prisma $queryRaw for alert count aggregation with conditional SUM — MySQL SUM returns bigint/string requiring explicit Number() conversion; Prisma _count cannot express conditional aggregations
- [27-01]: Add explicit createdAt: new Date() for AlertDelivery and NotificationTarget — No @default in schema unlike other timestamp fields
- [27-01]: Use Prisma create() return value for ID capture — Cleaner than manual createId(); access created.id for webhookUrl construction
- [27-01]: Convert Drizzle with/columns to Prisma include/select — include loads relation, select picks specific fields
- [26-02]: Use prisma-client-js generator for standard @prisma/client resolution — JavaScript generation to standard location fixes module resolution for third-party extensions
- [26-02]: Remove custom Prisma output path — Standard node_modules/.prisma/client ensures package stubs resolve correctly
- [26-01]: PrismaMariaDb manages its own connection pool — Driver adapter constructor accepts PoolConfig/string, not pool instance; simplifies implementation by letting adapter handle pooling internally
- [26-01]: Cache prismaBase (not extended client) in globalThis — Extensions cannot be serialized; re-application on import is lightweight with no network overhead
- [26-01]: 19 domain models get auto-cuid2 generation — VarChar(24) models use cuid2; Better Auth models (VarChar(36)) use UUIDs; explicit field list ensures correct ID strategy per model type
- [25-03]: Added generated Prisma Client to .gitignore — Excluded /generated/prisma from git tracking; generated code should not be committed
- [25-03]: Used Prisma 7.x migrate diff syntax — Updated to --to-schema flag (Prisma 7 removed --to-schema-datamodel)
- [25-02]: Applied @relation() disambiguation for multiple User relations — Used @relation('SemanticName') on both sides for all ambiguous relations; Prisma requires explicit relation names when multiple relations exist between two models
- [25-02]: Documented deprecated Stripe columns for Phase 31 cleanup — Added MIGRATION NOTES comment block documenting columns for removal after 2026-05-05; preserves migration history while signaling future cleanup
- [25-01]: Consolidated notification channel enums — Merged 3 separate enums into single NotificationChannel enum, eliminating duplication
- [25-01]: PascalCase models with camelCase fields — Applied Prisma naming conventions with @map/@@ map to preserve database names
- [v1.4]: Drizzle → Prisma ORM migration — Type-safe relations, built-in validation, eliminates Drizzle-Zod fragility
- [v1.3]: Playwright for E2E testing — Cross-browser, excellent Next.js support, best DX
- [v1.3]: Testcontainers for test infra — Self-contained, reproducible, no shared test databases
- [Phase 27-03]: Use Prisma $queryRaw for count aggregations across nested relations
- [Phase 27-03]: Map Drizzle field names to Prisma field names explicitly (overrideStatus, escalationTargetType)
- [Phase 27-03]: Use typeof ctx.prisma for transaction callback types

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 25 (Schema Foundation):**
- ~~Enum consolidation strategy needs manual review (introspection will generate 15+ duplicates from MySQL column-level enums)~~ ✅ **Resolved in 25-01:** Successfully consolidated 15 enums to 13
- JSON column type inference with complex discriminated unions (TargetConfig, MatchingRules) needs validation in actual codebase

**Phase 27 (Router Migration):**
- Prisma query performance vs. Drizzle needs profiling (potential N+1 issues with `.include()` compared to Drizzle `.with()` joins)

**Phase 28 (Worker Migration):**
- BullMQ job retry with Prisma transactions during dual-ORM transition needs testing
- Prisma Migrate history coexistence with existing `drizzle_migrations` table needs verification

**Phase 30 (Test Migration):**
- MySQL 8 JSON filtering support in Prisma needs E2E validation (PostgreSQL has better JSON query support)

## Session Continuity

Last session: 2026-02-11
Stopped at: Phase 27 Plan 01 complete — delivery, target, integrations routers migrated to Prisma
Resume file: None

**Next up:** Phase 27 Plan 02 (complex routers: alert, policies, schedules with transactions)
