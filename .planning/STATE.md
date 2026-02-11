# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-11)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** Phase 28 - Worker Migration

## Current Position

Phase: 28 of 31 (Worker Migration)
Plan: 0 of TBD in current phase
Status: Ready to plan
Last activity: 2026-02-11 — Phase 27 verified and complete

Progress: [██████████████████████████░░] 87% (27/31 phases complete)

## Performance Metrics

**Velocity:**
- Total plans completed: 116 plans (through Phase 27 Plan 04)
- Average duration: ~5.1 minutes (Phase 27 avg: 308s)
- Total execution time: 17 days (2026-01-24 to 2026-02-11)

**By Milestone:**

| Milestone | Phases | Days | Plans |
|-----------|--------|------|-------|
| v1.0 Backend | 1-5 | 6 days | 32 plans |
| v1.1 Frontend | 6-9 | 2 days | 19 plans |
| v1.2 Marketing | 10-17 | 8 days | 31 plans |
| v1.3 E2E Tests | 18-24 | 2 days | 25 plans |
| v1.4 Prisma Migration | 25-31 | 0 days | 9 plans |

**Recent Executions:**

| Phase | Plan | Duration | Tasks | Files | Date |
|-------|------|----------|-------|-------|------|
| 27-04 | Alert & Org Guards Migration | 308s (5m 8s) | 2 | 4 | 2026-02-11 |
| 27-03 | Schedules & Policies Migration | 252s (4m 12s) | 2 | 2 | 2026-02-11 |
| 27-02 | Preferences & Teams Migration | 323s (5m 23s) | 2 | 2 | 2026-02-11 |
| 27-01 | Simple Router Migration | 320s (5m 20s) | 2 | 3 | 2026-02-11 |

**Recent Trend:**
- Phase 27 complete: All 4 plans executed across 2 waves, 10 routers migrated to Prisma
- Wave 1 (parallel): 27-01, 27-02, 27-03 in ~5m each
- Wave 2 (sequential): 27-04 in 5m 8s (depended on Wave 1)
- Trend: Consistent ~5min per plan, parallel execution maximizing throughput

*Updated after Phase 27 verification*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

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

Last session: 2026-02-11
Stopped at: Phase 27 verified and complete, ready for Phase 28 planning
Resume file: None

**Next up:** `/gsd:plan-phase 28`
