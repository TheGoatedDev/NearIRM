# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-11)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 29 - Auth Migration

## Current Position

Phase: 29 of 31 (Auth Migration)
Plan: 1 of 2 in current phase
Status: In progress
Last activity: 2026-02-12 — Phase 29 Plan 01 complete

Progress: [████████████████████████████░] 90% (28/31 phases complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 120 plans (through Phase 29 Plan 01)
- Average duration: ~5.0 minutes (Phase 29 Plan 01: 204s)
- Total execution time: 17 days (2026-01-24 to 2026-02-12)

**By Milestone:**

| Milestone | Phases | Days | Plans |
|-----------|--------|------|-------|
| v1.0 Backend | 1-5 | 6 days | 32 plans |
| v1.1 Frontend | 6-9 | 2 days | 19 plans |
| v1.2 Marketing | 10-17 | 8 days | 31 plans |
| v1.3 E2E Tests | 18-24 | 2 days | 25 plans |
| v1.4 Prisma Migration | 25-31 | 0 days | 13 plans |

**Recent Executions:**

| Phase | Plan | Duration | Tasks | Files | Date |
|-------|------|----------|-------|-------|------|
| 29-01 | Auth Config Migration | 204s (3m 24s) | 2 | 2 | 2026-02-12 |
| 28-03 | Worker Entry Points Migration | 304s (5m 4s) | 2 | 3 | 2026-02-12 |
| 28-02 | Core Alert Pipeline Migration | 326s (5m 26s) | 2 | 4 | 2026-02-12 |
| 28-01 | Worker Helpers Migration | 284s (4m 44s) | 2 | 7 | 2026-02-12 |

**Recent Trend:**
- Phase 29 in progress: 1 of 2 plans complete (Auth migration started)
- 29-01: 204s (3m 24s) - Better Auth migrated from Drizzle to Prisma adapter
- 28-03: 304s (5m 4s) - 3 worker entry points with transaction refactoring
- 28-02: 326s (5m 26s) - 4 core pipeline files with complex transactions
- 28-01: 284s (4m 44s) - 7 leaf helper files migrated to Prisma
- Trend: Worker migration completed in 914s total (~15 minutes for 14 files)
- Pattern: Local TransactionClient type, create() return for ID capture

*Updated after Phase 28 verification*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [29-01]: Better Auth migrated to prismaAdapter - all inline queries now use Prisma client
- [29-01]: Added explicit type annotations for map/some callbacks in auth config (strict mode requirement)
- [29-01]: Updated auth:generate script to output Prisma schema (not executed - existing schema sufficient)
- [28-03]: Used local TransactionClient type in worker.ts (not exported from db/index.ts)
- [28-03]: Changed alert creation to capture ID from create() return instead of manual createId()
- [28-03]: Maintained transaction structure for deduplication (update + audit in single tx)
- [28-02]: Used Prisma updateMany for idempotent resolution - returns cleanly typed { count: number }
- [28-02]: Fixed escalationTargetType field name - Prisma schema differs from Drizzle's targetType
- [28-02]: Maintained identical external APIs for all 4 pipeline files - no breaking changes
- [28-01]: Used typeof prisma for TransactionClient to include cuid2 extension types (not base PrismaClient)
- [28-01]: Added explicit createdAt to notificationDelivery.create - model has @default(dbgenerated) not @default(now())
- [28-01]: Used Prisma nested include for 3-level schedule resolution - cleaner than manual join queries
- [28-01]: Kept ScheduleOverride type import for find callback - TypeScript can't infer from Prisma return in callback context
- [27-04]: Used permissive any type for requireOrgMember prismaInstance parameter to support extended Prisma client
- [27-04]: Converted Drizzle 4-level nested with to Prisma include for alert.get deep relations
- [27-04]: Removed all dynamic db imports from org-guard.ts — ctx.prisma available in middleware contexts
- [27-02]: Keep createId for WhatsappVerificationCode model — VarChar(30) ID not in cuid2 extension list
- [27-02]: Use TransactionClient type for Prisma transaction helpers — Omit utility type excludes non-transactional methods
- [27-02]: Use Prisma _count aggregation for team member counts
- [27-01]: Use Prisma $queryRaw for alert count aggregation with conditional SUM
- [27-01]: Add explicit createdAt: new Date() for models without @default
- [27-01]: Use Prisma create() return value for ID capture — cleaner than manual createId()
- [27-01]: Convert Drizzle with/columns to Prisma include/select
- [26-02]: Use prisma-client-js generator for standard @prisma/client resolution
- [26-01]: PrismaMariaDb manages its own connection pool
- [26-01]: Cache prismaBase (not extended client) in globalThis
- [26-01]: 19 domain models get auto-cuid2 generation
- [25-01]: PascalCase models with camelCase fields — @map/@@map for DB names
- [v1.4]: Drizzle → Prisma ORM migration — Type-safe relations, built-in validation

### Pending Todos

None yet.

### Blockers/Concerns

**Pre-existing TypeScript errors (discovered in Phase 29-01):**
- 40+ TypeScript errors in frontend components and teams router prevent production build
- Existed before Phase 29 (verified by checking out commit 130397b)
- Root cause: Implicit any types in callbacks, missing properties in Prisma creates
- Files: on-call-widget.tsx, alerts-page-content.tsx, teams.ts, etc.
- Does not block Phase 29-02 or Phase 30 - auth migration complete and correct
- Recommend: Create separate fix task (likely quick - add type annotations, add missing fields)

**Phase 30 (Test Migration):**
- MySQL 8 JSON filtering support in Prisma needs E2E validation (PostgreSQL has better JSON query support)

## Session Continuity

Last session: 2026-02-12
Stopped at: Completed Phase 29 Plan 01 (Auth Config Migration)
Resume file: None

**Next up:** `/gsd:execute-plan 29-02` (Middleware migration)
