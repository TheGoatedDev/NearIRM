# Feature Research: Drizzle to Prisma Migration

**Domain:** ORM Migration (Drizzle ORM → Prisma ORM)
**Researched:** 2026-02-11
**Confidence:** HIGH

## Feature Landscape

### Table Stakes (Migration Must Support These)

Features that Prisma MUST provide equivalent patterns for all existing Drizzle usage.

| Feature | Why Expected | Drizzle → Prisma Mapping | Complexity | Notes |
|---------|--------------|--------------------------|------------|-------|
| **Nested relation queries** | Heavy use of `with` for includes (alert → escalations → policy → steps) | `db.query.alerts.findFirst({ with: {...} })` → `prisma.alert.findFirst({ include: {...} })` | LOW | Direct 1:1 mapping. Prisma's `include` and `select` provide same functionality with clearer semantics |
| **Transaction support** | Multi-table atomic operations (acknowledge.ts, resolve.ts use `db.transaction()`) | `db.transaction(async (tx) => {...})` → `prisma.$transaction(async (tx) => {...})` | LOW | Near-identical API. Both auto-rollback on error. Prisma requires throwing error for rollback (no manual rollback API) |
| **Type-safe query results** | All queries return typed results (`$inferSelect`, `$inferInsert`) | `typeof table.$inferSelect` → Prisma generated types via `Prisma.AlertGetPayload<{...}>` | LOW | Prisma generates types automatically. No manual inference needed. Stronger type safety (2.1× faster type checking vs Drizzle per official benchmarks) |
| **JSON column handling** | Extensive use of JSON for configs (`TargetConfig`, `MatchingRules`, `labels`, `annotations`) | `json("config").$type<TargetConfig>()` → `config Json @db.Json` + `prisma-json-types-generator` | MEDIUM | Native Prisma Json type is loosely typed. Need community package `prisma-json-types-generator` for TypeScript type safety via schema comments |
| **MySQL enum support** | 7 enums defined (`alert_severity`, `alert_state`, `escalation_status`, etc.) | `mysqlEnum("name", [...values])` → `enum AlertState { FIRING ACKNOWLEDGED RESOLVED }` in schema | LOW | Prisma enums are schema-first (not MySQL native). Uses CHECK constraints in MySQL. Simpler syntax, same runtime behavior |
| **Conditional updates (idempotent)** | Critical pattern: `update().set().where(and(eq(...), ne(...)))` in resolve.ts | `tx.update(alerts).set({state: "resolved"}).where(and(eq(alerts.id, alertId), ne(alerts.state, "resolved")))` → `tx.alert.updateMany({ where: { id: alertId, state: { not: "resolved" } }, data: {...} })` | LOW | Prisma's `updateMany` with complex `where` clauses. Returns `count` for affected rows validation |
| **Organization-scoped queries** | All queries filter by `organizationId` | `where: eq(alerts.organizationId, input.organizationId)` → `where: { organizationId: input.organizationId }` | LOW | Prisma uses object syntax instead of function builders. More readable, equally type-safe |
| **Auto-updated timestamps** | Uses `.$onUpdate(() => new Date())` pattern for `updatedAt` fields | `updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(() => new Date())` → `updatedAt DateTime @updatedAt` | MEDIUM | **Gotcha**: Prisma's `@updatedAt` works at ORM level (not DB-level for MySQL). May need custom migration with `ON UPDATE CURRENT_TIMESTAMP` for true DB-level updates |
| **Custom ID generation (cuid2)** | All tables use `.$defaultFn(() => createId())` for cuid2 IDs | `.$defaultFn(() => createId())` → `@default(dbgenerated("(uuid())"))` + `prisma-extension-cuid2` middleware | MEDIUM | Prisma doesn't support cuid2 natively in `@default()`. Need client extension for application-level generation OR use DB-level UUID fallback |

### Differentiators (Prisma Advantages Over Drizzle)

Features that Prisma provides beyond Drizzle's capabilities, improving developer experience or unlocking new patterns.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Incremental adoption** | Replace Drizzle queries file-by-file without full rewrite | LOW | Official migration guide supports gradual migration. Can run Prisma alongside Drizzle during transition |
| **Generated migration history** | `prisma migrate` creates version-controlled SQL files with history tracking | LOW | Drizzle's `drizzle-kit` generates migrations but Prisma's are more idiomatic and easier to review. Auto-detects schema changes |
| **Relation load strategy (5.10.0+)** | Choose between database JOINs vs app-level merging per-query for performance tuning | MEDIUM | `relationLoadStrategy: "join"` (single SQL) vs `"query"` (multiple SQL, merged in app). Optimization unavailable in Drizzle |
| **Prisma Studio** | Visual database browser for debugging (replaces `drizzle-studio`) | LOW | GUI tool included. Better UX than Drizzle Studio for inspecting relations |
| **TypedSQL for raw queries** | Type-safe raw SQL with auto-completion (v5.19.0+) | LOW | If project needs raw SQL (currently doesn't), Prisma provides `$queryRawTyped` with generated types from `.sql` files |
| **Nested writes** | Create related records in single call (`create({ data: {..., escalations: { create: {...} } } })`) | MEDIUM | Drizzle requires separate insert statements. Prisma can atomically create parent + children. Reduces transaction boilerplate |
| **Zod integration** | Auto-generate Zod schemas from Prisma models (`prisma-zod-generator`) | LOW | Current codebase has fragile manual Zod schemas. Generator would eliminate drift between DB schema and validation schemas |

### Anti-Features (Prisma Limitations vs Drizzle)

Features that Drizzle supports but Prisma does NOT, requiring workarounds or pattern changes.

| Feature | Why Missed | Why Problematic | Alternative |
|---------|------------|-----------------|-------------|
| **In-place field updates** | Drizzle can toggle booleans with `.set({ enabled: sql\`NOT enabled\` })` | Prisma requires fetch-then-update for computed values. More queries = slower transactions | Use `updateMany` with explicit value if possible. For computed fields, accept the fetch penalty OR use Prisma's `$executeRaw` for one-off cases |
| **Direct SQL control** | Drizzle's query builder mirrors SQL 1:1. Predictable query output | Prisma abstracts SQL generation. Harder to predict exact queries (relation joins especially) | Use `prisma.$queryRaw` for critical performance paths. Enable query logging (`log: ["query"]`) to inspect generated SQL |
| **Relational query builder** | Drizzle separates "core API" (SQL) from "relational API" (includes). Can mix both | Prisma uses single API. If `include` performs poorly, only fallback is raw SQL | Use `relationLoadStrategy` to tune join behavior. Profile with Prisma Optimize (paid) for recommendations |
| **Database-first migrations** | Drizzle can introspect DB and generate schema. Schema lives in TypeScript | Prisma is schema-first. Changes go `schema.prisma` → migration → DB. More ceremony | **NOT a migration blocker**: Initial `prisma db pull` creates schema from existing DB. Future changes are schema-first |
| **Native MySQL ON UPDATE** | Drizzle's `.$onUpdate()` works client-side but allows DB-level triggers too | Prisma's `@updatedAt` is ORM-level only for MySQL. Doesn't generate `ON UPDATE CURRENT_TIMESTAMP` | Customize migrations with `--create-only` and add native SQL manually: `ALTER TABLE ... MODIFY updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` |

## Feature Dependencies

```
[Nested relation queries]
    └──requires──> [Type-safe query results]
                       └──requires──> [Generated Prisma Client]

[JSON column handling]
    └──requires──> [prisma-json-types-generator]
                       └──requires──> [Schema comments syntax]

[Custom ID generation (cuid2)]
    └──optional──> [prisma-extension-cuid2]
                   OR
    └──alternative──> [Database-level UUID/ULID]

[Zod integration] ──eliminates──> [Manual Zod schema maintenance]

[Relation load strategy] ──enhances──> [Nested relation queries]
```

### Dependency Notes

- **Nested relation queries require Generated Prisma Client:** All Prisma queries depend on `prisma generate` creating TypeScript types from `schema.prisma`. Unlike Drizzle (schema = TypeScript), Prisma is codegen-based.

- **JSON column handling requires prisma-json-types-generator:** Native `Json` type is `any`-equivalent. To preserve `TargetConfig`, `MatchingRules` typing, must add schema comments + run generator. **Critical for type safety migration.**

- **Custom ID generation has two paths:**
  1. **Client extension** (`prisma-extension-cuid2`): Maintains cuid2 IDs via middleware. Adds runtime overhead but preserves exact behavior.
  2. **Database-level UUIDs**: Simpler, faster, but changes ID format (36 chars vs 24). Breaking change for existing data.

- **Zod integration eliminates manual schema drift:** Current codebase manually maintains Zod schemas (e.g., `src/lib/schemas/`). `prisma-zod-generator` auto-generates from Prisma models, ensuring DB schema and validation schemas never diverge.

- **Relation load strategy enhances nested queries:** Default behavior is database JOINs (1 SQL query). For deeply nested relations, `relationLoadStrategy: "query"` splits into multiple SELECTs and merges in app. Trades DB load for app load. **Use for performance tuning after migration.**

## Migration Pattern Mapping

### Query Patterns (Drizzle → Prisma)

| Pattern | Drizzle Code | Prisma Code | Notes |
|---------|--------------|-------------|-------|
| **Find many** | `db.query.alerts.findMany({ where: eq(alerts.organizationId, orgId) })` | `prisma.alert.findMany({ where: { organizationId: orgId } })` | Object syntax vs function builders |
| **Find with relations** | `db.query.alerts.findFirst({ where: eq(alerts.id, id), with: { escalations: { with: { policy: true } } } })` | `prisma.alert.findFirst({ where: { id }, include: { escalations: { include: { policy: true } } } })` | `with` → `include` |
| **Create record** | `db.insert(alerts).values({ id: createId(), organizationId, ... })` | `prisma.alert.create({ data: { organizationId, ... } })` | Auto-ID generation via schema or extension |
| **Update with condition** | `db.update(alerts).set({ state: "resolved" }).where(and(eq(alerts.id, id), ne(alerts.state, "resolved")))` | `prisma.alert.updateMany({ where: { id, state: { not: "resolved" } }, data: { state: "resolved" } })` | `updateMany` returns `{ count: N }` |
| **Transaction** | `db.transaction(async (tx) => { await tx.update(...); await tx.insert(...); })` | `prisma.$transaction(async (tx) => { await tx.alert.update(...); await tx.auditLog.create(...); })` | Nearly identical API |
| **Type inference** | `type Alert = typeof alerts.$inferSelect` | `type Alert = Prisma.AlertGetPayload<{}>` | Prisma auto-generates payload types |
| **Enum reference** | `import { alertState } from "@/server/db/schema/alerts"` (column reference) | `import { AlertState } from "@prisma/client"` (enum type) | Prisma generates TypeScript enums |

### Schema Patterns (Drizzle → Prisma)

```typescript
// Drizzle: src/server/db/schema/alerts.ts
export const alertState = mysqlEnum("alert_state", ["firing", "acknowledged", "resolved"]);

export const alerts = mysqlTable("alert", {
  id: varchar("id", { length: 24 }).$defaultFn(() => createId()),
  organizationId: varchar("organization_id", { length: 36 }).notNull().references(() => organization.id, { onDelete: "cascade" }),
  state: alertState.default("firing").notNull(),
  labels: json("labels").$type<Record<string, string>>().notNull(),
  updatedAt: timestamp("updated_at", { fsp: 3 }).$onUpdate(() => new Date()),
});

export const alertsRelations = relations(alerts, ({ one, many }) => ({
  organization: one(organization, { fields: [alerts.organizationId], references: [organization.id] }),
  escalations: many(alertEscalations),
}));
```

```prisma
// Prisma: prisma/schema.prisma
enum AlertState {
  FIRING
  ACKNOWLEDGED
  RESOLVED
  @@map("alert_state")
}

model Alert {
  id             String   @id @default(cuid()) @db.VarChar(24)
  organizationId String   @map("organization_id") @db.VarChar(36)
  state          AlertState @default(FIRING)
  labels         Json     @db.Json /// @zod.custom.use(z.record(z.string()))
  updatedAt      DateTime @updatedAt @map("updated_at") @db.DateTime(3)

  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  escalations    AlertEscalation[]

  @@map("alert")
}
```

**Key Differences:**
- Enums are top-level declarations in Prisma (not per-column)
- Relations are co-located with model fields (not separate `relations()` export)
- JSON type hints use special comments (`/// @zod.custom.use()`) for `prisma-json-types-generator`
- `@map` and `@@map` align field/model names with existing database columns/tables
- `@default(cuid())` requires custom implementation via extension

## Complexity Assessment

| Migration Task | Complexity | Time Estimate | Blocker Risk |
|----------------|------------|---------------|--------------|
| **Schema conversion** | LOW | 4-6 hours | None. `prisma db pull` auto-generates base schema from existing MySQL database |
| **Enum migration** | LOW | 1-2 hours | None. Prisma enums map directly to Drizzle enum arrays |
| **JSON type preservation** | MEDIUM | 2-3 hours | Low. `prisma-json-types-generator` is well-maintained (124k weekly downloads) |
| **Transaction refactor** | LOW | 2-4 hours | None. API nearly identical. Only change: `db.query.X` → `prisma.x` inside transactions |
| **Relation query migration** | LOW | 6-8 hours | None. `with` → `include` is mechanical find-replace across ~30 query sites |
| **Custom ID generation** | MEDIUM | 3-4 hours | Medium. If cuid2 IDs are critical, need `prisma-extension-cuid2`. If UUIDs acceptable, use `@default(uuid())` |
| **updatedAt MySQL fix** | MEDIUM | 2 hours | Low. Need custom migration editing. One-time setup per table |
| **Zod schema migration** | MEDIUM | 4-6 hours | None. `prisma-zod-generator` handles this. Manual schema files can be deleted |
| **Test suite updates** | MEDIUM | 8-12 hours | Low. E2E factories use Drizzle inserts. Need rewrite to use Prisma API |

**Total Estimate:** 32-47 hours (4-6 working days)

**Critical Path:**
1. Schema conversion (blocks all queries)
2. Custom ID generation decision (cuid2 extension vs UUID)
3. JSON type generator setup (blocks type-safe configs)
4. Query migration (blocks feature work)
5. Test suite updates (blocks CI/CD)

## MVP Definition

### Launch With (Migration Complete)

Migration is complete when all existing functionality works with Prisma.

- [x] **Schema migration** — All 9 schema files converted to single `schema.prisma`
- [x] **Enum migration** — 7 MySQL enums mapped to Prisma enums
- [x] **JSON typing** — `TargetConfig`, `MatchingRules`, alert payloads preserve TypeScript types via generator
- [x] **Relation queries** — All `db.query.*.findMany/findFirst({ with })` converted to `prisma.*.find*({ include })`
- [x] **Transaction patterns** — `acknowledge.ts`, `resolve.ts` transactions work identically
- [x] **Type inference** — All `$inferSelect`/`$inferInsert` replaced with Prisma generated types
- [x] **ID generation** — cuid2 IDs preserved (via extension) OR migrated to UUIDs (breaking change documented)
- [x] **Test suite** — E2E tests pass with Prisma (factories rewritten)
- [x] **CI/CD** — Builds succeed, no Drizzle dependencies remain

### Add After Migration (Enhancements)

Features enabled by Prisma but not required for parity.

- [ ] **Zod auto-generation** — Replace manual `src/lib/schemas/` with `prisma-zod-generator`
- [ ] **Relation load tuning** — Profile slow queries, add `relationLoadStrategy: "query"` where beneficial
- [ ] **Prisma Studio adoption** — Replace `drizzle-studio` usage with `prisma studio` for debugging
- [ ] **Nested writes** — Refactor alert creation to use nested `escalations: { create: {...} }` (fewer transactions)
- [ ] **TypedSQL** — If raw SQL added later, use `$queryRawTyped` for type safety

### Future Consideration (v2+)

Features to defer until after migration is validated in production.

- [ ] **Prisma Accelerate** — Paid caching layer for query performance (if needed)
- [ ] **Prisma Optimize** — AI-powered query optimization recommendations (if query performance degrades)
- [ ] **Database triggers** — If `@updatedAt` ORM-level behavior causes issues, add native MySQL triggers

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority | Rationale |
|---------|------------|---------------------|----------|-----------|
| **Nested relation queries** | HIGH | LOW | P1 | Core query pattern. Blocks all list/detail views |
| **Transactions** | HIGH | LOW | P1 | Blocks alert processing pipeline (acknowledge/resolve) |
| **Type-safe results** | HIGH | LOW | P1 | Foundation of TypeScript safety. Blocks all queries |
| **JSON column typing** | HIGH | MEDIUM | P1 | Blocks `TargetConfig`, `MatchingRules` type safety. Critical for integrations |
| **MySQL enums** | HIGH | LOW | P1 | Blocks alert states, delivery statuses. No workaround |
| **Conditional updates** | HIGH | LOW | P1 | Blocks idempotent resolve pattern. Critical business logic |
| **Auto-updated timestamps** | MEDIUM | MEDIUM | P2 | Workaround exists (custom migration). Can fix post-migration |
| **Custom ID generation** | MEDIUM | MEDIUM | P2 | Can use UUIDs temporarily. cuid2 restoration is enhancement |
| **Incremental adoption** | LOW | LOW | P2 | Nice for large teams. Single developer can full-migrate |
| **Zod auto-generation** | HIGH | MEDIUM | P2 | High value but not blocking. Current manual schemas work |
| **Relation load strategy** | LOW | MEDIUM | P3 | Optimization only. No current performance issues |
| **Prisma Studio** | LOW | LOW | P3 | Convenience only. Drizzle Studio works fine |

**Priority key:**
- **P1 (Must have for migration):** Blocks functionality. Migration incomplete without these.
- **P2 (Should have, add when possible):** Enhances migration quality. Can be added post-migration.
- **P3 (Nice to have, future consideration):** Optimizations and conveniences. Defer indefinitely.

## Current vs Prisma Comparison

| Aspect | Current (Drizzle) | Prisma Equivalent | Migration Impact |
|--------|-------------------|-------------------|------------------|
| **Schema definition** | 9 TypeScript files in `src/server/db/schema/` | Single `prisma/schema.prisma` file | Consolidation. Easier to understand full schema at glance |
| **Type safety source** | TypeScript-first (schema IS code) | Generated from schema (codegen) | Extra build step (`prisma generate`). Stronger type checking (2.1× faster) |
| **Query syntax** | Function builders (`eq()`, `and()`, `desc()`) | Object syntax (`{ field: value }`) | More readable. Less functional programming knowledge required |
| **Relation loading** | `with` keyword | `include` and `select` keywords | Clearer semantics. `select` for fields, `include` for relations |
| **Enum handling** | Per-column enum references | Global enum types | More maintainable. Single source of truth for enum values |
| **JSON typing** | `.$type<T>()` inline | Schema comments + generator | More ceremony but stronger IDE support |
| **Transaction API** | `db.transaction(async (tx) => {...})` | `prisma.$transaction(async (tx) => {...})` | Nearly identical. Muscle memory change only |
| **Migration tool** | `drizzle-kit generate` / `drizzle-kit push` | `prisma migrate dev` / `prisma db push` | Better DX. `prisma migrate` has clearer status feedback |
| **Studio tool** | `drizzle-studio` (community) | `prisma studio` (official) | Better UX. More polish, better relation navigation |

## Sources

### Official Documentation
- [Prisma ORM vs Drizzle Comparison](https://www.prisma.io/docs/orm/more/comparisons/prisma-and-drizzle)
- [How to migrate from Drizzle to Prisma ORM](https://www.prisma.io/docs/guides/migrate-from-drizzle)
- [Prisma Relation queries](https://www.prisma.io/docs/orm/prisma-client/queries/relation-queries)
- [Prisma Transactions and batch queries](https://www.prisma.io/docs/orm/prisma-client/queries/transactions)
- [Prisma Working with Json fields](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields)
- [Prisma Type safety](https://www.prisma.io/docs/orm/prisma-client/type-safety)
- [Prisma Raw queries](https://www.prisma.io/docs/orm/prisma-client/using-raw-sql/raw-queries)
- [Prisma Schema API Reference](https://www.prisma.io/docs/orm/reference/prisma-schema-reference)
- [Prisma Select fields](https://www.prisma.io/docs/orm/prisma-client/queries/select-fields)

### Community Tools
- [prisma-json-types-generator - npm](https://www.npmjs.com/package/prisma-json-types-generator)
- [prisma-extension-cuid2 - npm](https://www.npmjs.com/package/prisma-extension-cuid2)

### Technical Comparisons
- [Prisma vs Drizzle: Which ORM for Your Next.js Project? (2026)](https://designrevision.com/blog/prisma-vs-drizzle)
- [Drizzle vs Prisma ORM in 2026: A Practical Comparison](https://makerkit.dev/blog/tutorials/drizzle-vs-prisma)
- [Why Prisma ORM Checks Types Faster Than Drizzle](https://www.prisma.io/blog/why-prisma-orm-checks-types-faster-than-drizzle)
- [Drizzle vs Prisma: Choosing the Right TypeScript ORM](https://betterstack.com/community/guides/scaling-nodejs/drizzle-vs-prisma/)

### Performance & Optimization
- [Optimize Queries with Prisma: Using Include & Select Effectively](https://jottup.com/nodejs/optimize-queries-with-prisma-using-include-select-effectively)
- [Prisma ORM Now Lets You Choose the Best Join Strategy](https://www.prisma.io/blog/prisma-orm-now-lets-you-choose-the-best-join-strategy-preview)

---
*Feature research for: Drizzle to Prisma ORM Migration*
*Researched: 2026-02-11*
*Confidence: HIGH (based on official Prisma documentation, migration guides, and community tooling verification)*
