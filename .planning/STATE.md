# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-11)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 27 - Router Migration

## Current Position

Phase: 27 of 31 (Router Migration)
Plan: 2 of TBD in current phase
Status: In progress
Last activity: 2026-02-11 — Phase 27 Plan 02 complete

Progress: [█████████████████████████░░] 84% (26/31 phases complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 114 plans (through Phase 27 Plan 02)
- Average duration: ~6.4 minutes (Phase 27-02: 323s)
- Total execution time: 17 days (2026-01-24 to 2026-02-11)

**By Milestone:**

| Milestone | Phases | Days | Plans |
|-----------|--------|------|-------|
| v1.0 Backend | 1-5 | 6 days | 32 plans |
| v1.1 Frontend | 6-9 | 2 days | 19 plans |
| v1.2 Marketing | 10-17 | 8 days | 31 plans |
| v1.3 E2E Tests | 18-24 | 2 days | 25 plans |
| v1.4 Prisma Migration | 25-31 | 0 days | 7 plans |

**Recent Executions:**

| Phase | Plan | Duration | Tasks | Files | Date |
|-------|------|----------|-------|-------|------|
| 27-02 | Preferences & Teams Migration | 323s (5m 23s) | 2 | 2 | 2026-02-11 |
| 27-01 | Simple Router Migration | 320s (5m 20s) | 2 | 3 | 2026-02-11 |
| 26-02 | tRPC Dual-ORM Context | 518s (8m 38s) | 2 | 3 | 2026-02-11 |

**Recent Trend:**
- Phase 27 in progress: Plan 02 completed in 5m 23s (2 tasks, migrated preferences/teams with transactions and _count)
- Plan 01: Migrated delivery/target/integrations routers using $queryRaw for aggregations
- Trend: Established transaction pattern (TransactionClient type), aggregation patterns (_count, count())

*Updated after Phase 27 Plan 02 completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [27-02]: Keep createId for WhatsappVerificationCode model — VarChar(30) ID not in cuid2 extension list
- [27-02]: Use TransactionClient type for Prisma transaction helpers — Omit utility type excludes non-transactional methods from PrismaClient
- [27-02]: Keep requireOrgMember(ctx.db) in teams.addMember — org-guard.ts migrated separately in Plan 04
- [27-02]: Use Prisma _count aggregation for team member counts — Replaces Drizzle sql`count(*)` with cleaner typed API
- [27-01]: Use Prisma $queryRaw for alert count aggregation with conditional SUM — MySQL SUM returns bigint/string requiring explicit Number() conversion
- [27-01]: Add explicit createdAt: new Date() for AlertDelivery and NotificationTarget — No @default in schema unlike other timestamp fields
- [27-01]: Use Prisma create() return value for ID capture — Cleaner than manual createId(); access created.id for webhookUrl construction
- [27-01]: Convert Drizzle with/columns to Prisma include/select — include loads relation, select picks specific fields
- [26-02]: Use prisma-client-js generator for standard @prisma/client resolution — JavaScript generation to standard location fixes module resolution for third-party extensions
- [26-02]: Remove custom Prisma output path — Standard node_modules/.prisma/client ensures package stubs resolve correctly
- [26-01]: PrismaMariaDb manages its own connection pool — Driver adapter constructor accepts PoolConfig/string, not pool instance
- [26-01]: Cache prismaBase (not extended client) in globalThis — Extensions cannot be serialized; re-application on import is lightweight
- [26-01]: 19 domain models get auto-cuid2 generation — VarChar(24) models use cuid2; Better Auth models (VarChar(36)) use UUIDs
- [25-03]: Added generated Prisma Client to .gitignore — Excluded /generated/prisma from git tracking
- [25-03]: Used Prisma 7.x migrate diff syntax — Updated to --to-schema flag
- [25-02]: Applied @relation() disambiguation for multiple User relations — Prisma requires explicit relation names
- [25-01]: Consolidated notification channel enums — Merged 3 separate enums into single NotificationChannel enum
- [25-01]: PascalCase models with camelCase fields — Applied Prisma naming conventions with @map/@@map
- [v1.4]: Drizzle → Prisma ORM migration — Type-safe relations, built-in validation, eliminates Drizzle-Zod fragility
- [v1.3]: Playwright for E2E testing — Cross-browser, excellent Next.js support, best DX
- [v1.3]: Testcontainers for test infra — Self-contained, reproducible, no shared test databases

### Pending Todos

None yet.

### Blockers/Concerns

**Phase 25 (Schema Foundation):**
- ~~Enum consolidation strategy needs manual review~~ ✅ **Resolved in 25-01:** Successfully consolidated 15 enums to 13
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
Stopped at: Phase 27 Plan 02 complete — preferences and teams routers migrated with transactions
Resume file: None

**Next up:** Plan 03 (policies router) or continue router migration
