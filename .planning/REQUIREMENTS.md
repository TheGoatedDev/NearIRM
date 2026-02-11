# Requirements: NearIRM v1.4

**Defined:** 2026-02-11
**Core Value:** Alerts reach the right person, reliably, every time.
**Milestone Focus:** Replace Drizzle ORM with Prisma across the entire codebase, cleaning up schema inconsistencies and leveraging Prisma's generated client for type-safe relation queries and built-in validation.

## v1.4 Requirements

Requirements for this milestone. Each maps to roadmap phases.

### Schema Migration

- [ ] **SCHEMA-01**: Prisma schema generated from existing MySQL database via introspection
- [ ] **SCHEMA-02**: All MySQL enums consolidated into reusable Prisma enum declarations (no duplicates)
- [ ] **SCHEMA-03**: All JSON columns annotated with TypeScript types via prisma-json-types-generator
- [ ] **SCHEMA-04**: All relation names and inverse sides manually restored to match Drizzle semantics
- [ ] **SCHEMA-05**: Baseline migration created and marked as applied (preserving existing data)
- [ ] **SCHEMA-06**: Dead tables and columns identified and removed during schema cleanup
- [ ] **SCHEMA-07**: Naming conventions standardized across all models and fields

### Infrastructure

- [ ] **INFRA-01**: Prisma Client singleton instantiated with globalThis cache for dev HMR safety
- [ ] **INFRA-02**: MySQL driver adapter configured with connection pooling
- [ ] **INFRA-03**: Dual-ORM tRPC context exposes both Drizzle and Prisma during transition
- [ ] **INFRA-04**: cuid2 ID generation preserved via prisma-extension-cuid2

### Router Migration

- [ ] **ROUTER-01**: All tRPC routers migrated from Drizzle queries to Prisma client
- [ ] **ROUTER-02**: All relation queries use Prisma include/select with correct type inference
- [ ] **ROUTER-03**: All transaction patterns work identically with Prisma $transaction
- [ ] **ROUTER-04**: All conditional/idempotent updates use Prisma updateMany with complex where

### Worker Migration

- [ ] **WORKER-01**: All BullMQ workers migrated from Drizzle to Prisma queries
- [ ] **WORKER-02**: Alert processing pipeline (ingest → route → escalate → notify) works end-to-end
- [ ] **WORKER-03**: Prisma 7 ESM compatibility verified for all worker entry points

### Auth Migration

- [ ] **AUTH-01**: Better Auth configured with Prisma adapter
- [ ] **AUTH-02**: Auth schema regenerated for Prisma (all Better Auth tables in Prisma schema)
- [ ] **AUTH-03**: All auth flows verified (login, signup, magic link, password reset, org membership)

### Test Migration

- [ ] **TEST-01**: E2E test helpers and fixtures use Prisma client for database operations
- [ ] **TEST-02**: E2E cleanup utilities use FK-aware Prisma deletion patterns
- [ ] **TEST-03**: All existing E2E tests pass against Prisma-backed data layer
- [ ] **TEST-04**: CI pipeline runs prisma generate and prisma migrate deploy in build step

### Cleanup

- [ ] **CLEAN-01**: All Drizzle dependencies removed from package.json
- [ ] **CLEAN-02**: All Drizzle schema files, config, and migration directory removed
- [ ] **CLEAN-03**: Dual-ORM context code removed (only Prisma remains)
- [ ] **CLEAN-04**: CLAUDE.md and project documentation updated for Prisma

### Enhancements

- [ ] **ENHANCE-01**: Zod schemas auto-generated from Prisma models via prisma-zod-generator
- [ ] **ENHANCE-02**: Manual src/lib/schemas/ replaced with generated schemas
- [ ] **ENHANCE-03**: Alert creation refactored to use Prisma nested writes where beneficial

## Future Requirements

Deferred to post-migration. Tracked but not in current roadmap.

### Performance & Optimization

- **PERF-01**: Relation load strategy tuning (join vs query) for complex nested queries
- **PERF-02**: Prisma query logging and performance profiling in production

### Tooling

- **TOOL-01**: Prisma Accelerate for edge caching (if needed)
- **TOOL-02**: Prisma Optimize for AI query recommendations

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Database switch (MySQL → PostgreSQL) | Separate migration; this milestone is ORM swap only |
| UUID migration (replacing cuid2 IDs) | Breaking change for existing data; keeping cuid2 via extension |
| Prisma Accelerate/Optimize | Paid services; defer until performance need proven |
| Raw SQL migration (TypedSQL) | No raw SQL in codebase currently |
| Database triggers for updatedAt | ORM-level @updatedAt sufficient; revisit if issues arise |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| SCHEMA-01 | Phase 25 | Pending |
| SCHEMA-02 | Phase 25 | Pending |
| SCHEMA-03 | Phase 25 | Pending |
| SCHEMA-04 | Phase 25 | Pending |
| SCHEMA-05 | Phase 25 | Pending |
| SCHEMA-06 | Phase 25 | Pending |
| SCHEMA-07 | Phase 25 | Pending |
| INFRA-01 | Phase 26 | Pending |
| INFRA-02 | Phase 26 | Pending |
| INFRA-03 | Phase 26 | Pending |
| INFRA-04 | Phase 26 | Pending |
| ROUTER-01 | Phase 27 | Pending |
| ROUTER-02 | Phase 27 | Pending |
| ROUTER-03 | Phase 27 | Pending |
| ROUTER-04 | Phase 27 | Pending |
| WORKER-01 | Phase 28 | Pending |
| WORKER-02 | Phase 28 | Pending |
| WORKER-03 | Phase 28 | Pending |
| AUTH-01 | Phase 29 | Pending |
| AUTH-02 | Phase 29 | Pending |
| AUTH-03 | Phase 29 | Pending |
| TEST-01 | Phase 30 | Pending |
| TEST-02 | Phase 30 | Pending |
| TEST-03 | Phase 30 | Pending |
| TEST-04 | Phase 30 | Pending |
| CLEAN-01 | Phase 31 | Pending |
| CLEAN-02 | Phase 31 | Pending |
| CLEAN-03 | Phase 31 | Pending |
| CLEAN-04 | Phase 31 | Pending |
| ENHANCE-01 | Phase 31 | Pending |
| ENHANCE-02 | Phase 31 | Pending |
| ENHANCE-03 | Phase 31 | Pending |

**Coverage:**
- v1.4 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0

All requirements mapped ✓

---
*Requirements defined: 2026-02-11*
*Last updated: 2026-02-11 after roadmap creation*
