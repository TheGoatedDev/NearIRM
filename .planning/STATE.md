# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-11)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 28 - Worker Migration

## Current Position

Phase: 28 of 31 (Worker Migration)
Plan: 2 of 3 in current phase
Status: In progress
Last activity: 2026-02-12 — Completed 28-02-PLAN.md (Core Alert Pipeline Migration)

Progress: [██████████████████████████░░] 87% (27/31 phases complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 118 plans (through Phase 28 Plan 02)
- Average duration: ~5.2 minutes (Phase 28 avg: 305s)
- Total execution time: 17 days (2026-01-24 to 2026-02-12)

**By Milestone:**

| Milestone | Phases | Days | Plans |
|-----------|--------|------|-------|
| v1.0 Backend | 1-5 | 6 days | 32 plans |
| v1.1 Frontend | 6-9 | 2 days | 19 plans |
| v1.2 Marketing | 10-17 | 8 days | 31 plans |
| v1.3 E2E Tests | 18-24 | 2 days | 25 plans |
| v1.4 Prisma Migration | 25-31 | 0 days | 11 plans |

**Recent Executions:**

| Phase | Plan | Duration | Tasks | Files | Date |
|-------|------|----------|-------|-------|------|
| 28-02 | Core Alert Pipeline Migration | 326s (5m 26s) | 2 | 4 | 2026-02-12 |
| 28-01 | Worker Helpers Migration | 284s (4m 44s) | 2 | 7 | 2026-02-12 |
| 27-04 | Alert & Org Guards Migration | 308s (5m 8s) | 2 | 4 | 2026-02-11 |
| 27-03 | Schedules & Policies Migration | 252s (4m 12s) | 2 | 2 | 2026-02-11 |

**Recent Trend:**
- Phase 28 in progress: Plans 01-02 complete (Worker pipeline migration)
- 28-02: 326s (5m 26s) - 4 core pipeline files with complex transactions
- 28-01: 284s (4m 44s) - 7 leaf helper files migrated to Prisma
- Trend: Complex transaction logic takes slightly longer (326s vs 284s)
- Pattern: Prisma updateMany for idempotent patterns, typeof prisma for tx types

*Updated after Phase 28 Plan 01*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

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

**Phase 28 (Worker Migration):**
- BullMQ job retry with Prisma transactions during dual-ORM transition needs testing
- Prisma Migrate history coexistence with existing `drizzle_migrations` table needs verification

**Phase 30 (Test Migration):**
- MySQL 8 JSON filtering support in Prisma needs E2E validation (PostgreSQL has better JSON query support)

## Session Continuity

Last session: 2026-02-12
Stopped at: Completed Phase 28 Plan 02 (Core Alert Pipeline Migration)
Resume file: None

**Next up:** Continue Phase 28 with Plan 03 (worker.ts entry point migration)
