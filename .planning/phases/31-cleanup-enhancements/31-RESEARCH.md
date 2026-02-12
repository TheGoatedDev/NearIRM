# Phase 31: Cleanup & Enhancements - Research

**Researched:** 2026-02-12
**Domain:** ORM migration cleanup, schema validation code generation, database operation patterns
**Confidence:** HIGH

## Summary

Phase 31 completes the Drizzle-to-Prisma migration by removing all Drizzle artifacts and enhancing the codebase with auto-generated Zod schemas and optimized nested writes. This phase focuses on three distinct domains: dependency and file cleanup, replacing manual Zod schemas with Prisma-generated ones via prisma-zod-generator, and refactoring alert creation to leverage Prisma's nested write capabilities for cleaner transactional code.

The cleanup work is straightforward removal of dependencies, schema files, and dual-ORM context code. The Zod generation introduces a well-maintained code generator that replaces manual schema files with auto-generated validation that stays synchronized with Prisma models. The nested writes refactoring is selective—only applied where it genuinely simplifies code, particularly for alert creation where audit entries are currently created in separate statements within transactions.

**Primary recommendation:** Use prisma-zod-generator for automated schema generation, remove all Drizzle artifacts systematically, and apply nested writes conservatively where they reduce transaction complexity.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| prisma-zod-generator | ^0.8.x | Auto-generate Zod schemas from Prisma models | Actively maintained by Omar Dulaimi, 48k weekly downloads, official Prisma ecosystem tool |
| Prisma Client | 7.4.0 | Database operations with nested writes | Already project standard, native nested write support |
| Zod | 4.3.5 | Runtime validation | Already project dependency, generated schemas use existing Zod install |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| None | - | Cleanup uses existing tooling | No new dependencies required |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| prisma-zod-generator | zod-prisma-types | zod-prisma-types is in limited maintenance mode; creator recommends prisma-zod-generator for new projects (per GitHub discussion) |
| prisma-zod-generator | Manual Zod schemas | Manual schemas drift from Prisma models over time; generator ensures synchronization on every `prisma generate` |
| Nested writes | Separate sequential operations | Sequential operations more explicit but require manual transaction orchestration; nested writes atomically handle relations |

**Installation:**
```bash
pnpm add -D prisma-zod-generator
```

## Architecture Patterns

### Recommended File Cleanup Order
```
1. Remove from package.json:
   - drizzle-orm
   - drizzle-zod
   - drizzle-kit

2. Delete schema files:
   - src/server/db/schema/ (entire directory)
   - drizzle.config.ts

3. Delete migration directory:
   - drizzle/ (migrations now in prisma/migrations/)

4. Remove dual-ORM exports:
   - src/server/db/index.ts (keep prisma, remove db export and Drizzle imports)
   - src/server/api/trpc.ts (remove db from context, rename prisma to db)

5. Update documentation:
   - CLAUDE.md (database commands, schema patterns)
   - package.json scripts (db:* commands)
```

### Pattern 1: Generated Zod Schema Setup
**What:** Configure prisma-zod-generator to output schemas matching project structure
**When to use:** Initial setup after installing generator
**Example:**
```typescript
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

generator zod {
  provider = "prisma-zod-generator"
  output   = "../src/lib/schemas/generated"
  // Generate only model schemas (not full Prisma input types)
  // to keep output focused on validation use-cases
}

datasource db {
  provider = "mysql"
}
```

Generated schemas will look like:
```typescript
// src/lib/schemas/generated/index.ts (auto-generated)
import { z } from 'zod';

export const AlertSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  state: z.enum(['firing', 'acknowledged', 'resolved']),
  // ... all other fields from Prisma model
});

export const AlertSeveritySchema = z.enum(['critical', 'high', 'medium', 'low', 'info']);
```

### Pattern 2: Migrating from Manual to Generated Schemas
**What:** Replace manual Zod schema definitions with generated imports
**When to use:** After generator is configured and first schemas generated
**Example:**
```typescript
// Before (manual schema in src/lib/schemas/alerts.ts):
import { z } from "zod";
import { ALERT_SEVERITIES, ALERT_STATES } from "@/lib/schemas/enums";

export const alertSeveritySchema = z.enum(ALERT_SEVERITIES);
export const alertStateSchema = z.enum(ALERT_STATES);

// After (import from generated schemas):
import { AlertSeveritySchema, AlertStateSchema } from "@/lib/schemas/generated";

// Export with original names for backward compatibility:
export const alertSeveritySchema = AlertSeveritySchema;
export const alertStateSchema = AlertStateSchema;
```

### Pattern 3: Prisma Nested Write for Related Records
**What:** Create parent and child records atomically in a single Prisma operation
**When to use:** When creating a record that ALWAYS needs related records (e.g., alert + audit entry)
**Example:**
```typescript
// Current pattern (separate operations in transaction):
const alert = await tx.alert.create({
  data: {
    organizationId: data.organizationId,
    integrationId: data.integrationId,
    // ... other fields
  },
});

await createAlertAuditEntry(tx, alert.id, "alert_created", {
  source: data.source,
  // ... metadata
});

// Refactored with nested write:
const alert = await tx.alert.create({
  data: {
    organizationId: data.organizationId,
    integrationId: data.integrationId,
    // ... other fields
    auditLog: {
      create: {
        action: "alert_created",
        metadata: JSON.stringify({
          source: data.source,
          // ... metadata
        }),
      },
    },
  },
});
```
Source: [Prisma Relation Queries Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/relation-queries)

### Pattern 4: Context Rename for Consistency
**What:** Rename `ctx.prisma` to `ctx.db` now that only Prisma remains
**When to use:** After removing Drizzle client from context
**Example:**
```typescript
// src/server/api/trpc.ts
// Before (dual-ORM context):
export const createTRPCContext = async (opts: { headers: Headers }) => {
  return {
    db,      // Drizzle client
    prisma,  // Prisma client
    session,
    ...opts,
  };
};

// After (single ORM):
export const createTRPCContext = async (opts: { headers: Headers }) => {
  return {
    db: prisma,  // Renamed for consistency
    session,
    ...opts,
  };
};

// Update all router usages:
// ctx.prisma.alert.findFirst(...) → ctx.db.alert.findFirst(...)
```

### Anti-Patterns to Avoid
- **Don't use nested writes for conditional relations:** If related records are optional or conditional, use separate operations. Nested writes are for "always create together" scenarios.
- **Don't blindly convert all manual schemas:** Check if generated schema meets validation requirements. Some custom validation logic may need to be preserved or extended.
- **Don't delete Drizzle migrations before verifying Prisma migrations:** Ensure all schema changes are captured in Prisma migrations before removing Drizzle migration directory.
- **Don't overuse nested writes:** Prisma nested writes are not always more performant than separate operations. Use them for clarity and transactional atomicity, not as a performance optimization.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Zod schemas from Prisma models | Manual Zod definitions that mirror Prisma schema | prisma-zod-generator | Eliminates drift between database schema and validation; auto-updates on schema changes; handles complex types (JSON, enums, relations) correctly |
| Schema synchronization | Custom scripts to keep Zod and Prisma in sync | Generator in prisma generate workflow | Runs automatically with every schema change; zero maintenance overhead |
| Enum definitions | Duplicating enums in TypeScript and Zod | Generated enums from Prisma schema | Single source of truth; Prisma schema enums become TypeScript types AND Zod validators |
| Nested transaction orchestration for related records | Manual foreign key management in sequential creates | Prisma nested writes | Handles transaction rollback automatically; guarantees referential integrity; cleaner code |

**Key insight:** Prisma's type generation and nested write features eliminate entire classes of manual synchronization work. The generator ecosystem (prisma-zod-generator) extends this to runtime validation, creating a single source of truth from schema.prisma to database to TypeScript to Zod.

## Common Pitfalls

### Pitfall 1: Breaking Imports During Schema Migration
**What goes wrong:** Replacing manual Zod schemas with generated ones breaks existing imports across the codebase
**Why it happens:** Generated schemas may have different export names or file structure than manual schemas
**How to avoid:**
1. Generate schemas to a new directory first (e.g., `src/lib/schemas/generated`)
2. Keep manual schema files temporarily as re-export wrappers
3. Update imports incrementally
4. Remove manual files only after all imports verified
**Warning signs:** TypeScript errors about missing exports after running `prisma generate`

### Pitfall 2: Forgetting to Update Database Commands in Documentation
**What goes wrong:** CLAUDE.md and README still reference `pnpm db:push` (Drizzle) instead of Prisma equivalents
**Why it happens:** Documentation scattered across multiple files; easy to miss all references
**How to avoid:**
1. Search codebase for "drizzle" and "db:" before closing phase
2. Update all command references systematically
3. Test each documented command to ensure it works
**Warning signs:** Contributors following outdated documentation get command-not-found errors

### Pitfall 3: Losing Custom Validation Rules from Manual Schemas
**What goes wrong:** Generated Zod schemas lack custom refinements/transforms that were in manual schemas
**Why it happens:** Generator produces base schemas from Prisma types; custom validation was added manually
**How to avoid:**
1. Audit manual schemas for `.refine()`, `.transform()`, `.superRefine()` calls before replacing
2. Preserve custom validation by extending generated schemas
3. Document which schemas need post-generation customization
**Warning signs:** Validation that previously caught invalid data now allows it through

### Pitfall 4: Overusing Nested Writes
**What goes wrong:** Code becomes harder to read because nested writes hide what's being created
**Why it happens:** Nested writes seem "cleaner" so developers use them everywhere
**How to avoid:**
1. Use nested writes ONLY when parent and child are always created together
2. Avoid deep nesting (2+ levels) - sequential operations are clearer
3. Prefer nested writes for audit entries, NOT for business logic relations
**Warning signs:** Nested write failures are hard to debug because error messages don't clearly indicate which nested operation failed

### Pitfall 5: Removing Drizzle Too Early in E2E Tests
**What goes wrong:** E2E test factories break because they import Drizzle schema types
**Why it happens:** E2E tests may use Drizzle for data seeding even though app uses Prisma
**How to avoid:**
1. Search `e2e/` directory for Drizzle imports before removing dependencies
2. Migrate test factories to Prisma before removing Drizzle
3. Run E2E test suite before final Drizzle removal
**Warning signs:** Build succeeds but E2E tests fail with import errors

## Code Examples

Verified patterns from official sources and current codebase:

### Basic Nested Write (Alert + Audit Entry)
```typescript
// Source: /Users/thomasburridge/Projects/Personal/near-irm/src/server/alerts/worker.ts (current)
// Current implementation: separate operations in transaction
const alert = await tx.alert.create({
  data: {
    organizationId: data.organizationId,
    integrationId: data.integrationId,
    incidentKey: data.incidentKey,
    alertname: data.alertname,
    severity: data.severity,
    state: data.state,
    labels: data.labels,
    annotations: data.annotations,
    source: data.source,
    rawPayload: data.rawPayload as Record<string, unknown>,
    occurrenceCount: 1,
    firstSeenAt: new Date(),
    lastSeenAt: new Date(),
  },
});

await createAlertAuditEntry(tx, alert.id, "alert_created", {
  source: data.source,
  severity: data.severity,
  state: data.state,
  incidentKey: data.incidentKey,
});

// Refactored with nested write:
const alert = await tx.alert.create({
  data: {
    organizationId: data.organizationId,
    integrationId: data.integrationId,
    incidentKey: data.incidentKey,
    alertname: data.alertname,
    severity: data.severity,
    state: data.state,
    labels: data.labels,
    annotations: data.annotations,
    source: data.source,
    rawPayload: data.rawPayload as Record<string, unknown>,
    occurrenceCount: 1,
    firstSeenAt: new Date(),
    lastSeenAt: new Date(),
    auditLog: {
      create: {
        action: "alert_created",
        metadata: JSON.stringify({
          source: data.source,
          severity: data.severity,
          state: data.state,
          incidentKey: data.incidentKey,
        }),
      },
    },
  },
});
```

### Generator Configuration
```typescript
// prisma/schema.prisma
generator zod {
  provider = "prisma-zod-generator"
  output   = "../src/lib/schemas/generated"

  // Optional: configure DateTime handling
  // dateTimeStrategy = "isoString" // or "date" or "coerce"

  // Optional: only generate for specific models
  // modelFilter = "Alert,Integration,NotificationPolicy"
}
```
Source: [Prisma Zod Generator Documentation](https://omar-dulaimi.github.io/prisma-zod-generator/)

### Using Generated Schemas in tRPC Procedures
```typescript
// src/server/api/routers/alert.ts
// Before:
import { alertSeveritySchema, alertStateSchema } from "@/lib/schemas/alerts";

export const alertRouter = createTRPCRouter({
  list: orgGuard
    .input(
      z.object({
        organizationId: z.string(),
        severity: alertSeveritySchema.optional(),
        state: alertStateSchema.optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      // ...
    }),
});

// After (with generated schemas):
import { AlertSeveritySchema, AlertStateSchema } from "@/lib/schemas/generated";

export const alertRouter = createTRPCRouter({
  list: orgGuard
    .input(
      z.object({
        organizationId: z.string(),
        severity: AlertSeveritySchema.optional(),
        state: AlertStateSchema.optional(),
      })
    )
    .query(async ({ input, ctx }) => {
      // ...
    }),
});
```

### Extending Generated Schemas with Custom Validation
```typescript
// src/lib/schemas/custom-validations.ts
import { AlertSchema } from "@/lib/schemas/generated";
import { z } from "zod";

// Extend generated schema with custom validation
export const AlertCreateInputSchema = AlertSchema
  .omit({ id: true, createdAt: true, updatedAt: true })
  .extend({
    severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  })
  .refine(
    (data) => {
      // Custom validation: if severity is critical, alertname must be set
      if (data.severity === 'critical' && !data.alertname) {
        return false;
      }
      return true;
    },
    {
      message: "Critical alerts must have an alertname",
      path: ["alertname"],
    }
  );
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Manual Zod schemas alongside Prisma schema | Auto-generated Zod from Prisma via prisma-zod-generator | 2023+ (generator active since Prisma 2+) | Eliminates schema drift, reduces maintenance burden |
| Drizzle ORM for type-safe SQL | Prisma ORM with driver adapters | Prisma 7.0 (2024) | Better relation APIs, built-in validation, larger ecosystem |
| Separate create operations in transactions | Nested writes for related records | Always available in Prisma, adoption varies | Cleaner code, atomic guarantees for relations |
| drizzle-zod for Drizzle schema validation | prisma-zod-generator for Prisma schema validation | Project-specific migration (Phase 31) | Unified validation with single ORM |

**Deprecated/outdated:**
- `drizzle-orm`, `drizzle-zod`, `drizzle-kit`: Replaced by Prisma in this project (Phase 30 migration)
- Manual Zod enum definitions from constants: Replaced by generated enums from Prisma schema
- `ctx.db` (Drizzle) and `ctx.prisma` dual exports: Consolidate to single `ctx.db` (Prisma) after cleanup
- `pnpm db:push`, `pnpm db:generate` (Drizzle): Use `prisma db push`, `prisma generate` (via wrappers or direct calls)

## Open Questions

1. **Should generated schemas include Prisma input types?**
   - What we know: prisma-zod-generator can generate full Prisma input types (CreateInput, UpdateInput, etc.) in addition to model schemas
   - What's unclear: Whether project needs these or just model schemas for validation
   - Recommendation: Start with model schemas only (simpler output); add input types if tRPC procedures need them for complex mutations

2. **How to handle JSON field validation in generated schemas?**
   - What we know: Prisma schema has JSON fields with `/// [TypeName]` comments for prisma-json-types-generator
   - What's unclear: Whether prisma-zod-generator respects these type hints or generates generic `z.any()` for JSON
   - Recommendation: Test generator output for `labels`, `annotations`, `rawPayload` fields; extend schemas manually if needed

3. **Should we preserve createAlertAuditEntry helper or always use nested writes?**
   - What we know: Current helper function centralizes audit entry creation logic
   - What's unclear: Whether nested writes should replace helper entirely or coexist
   - Recommendation: Keep helper for standalone audit entries; use nested writes only for alert creation; provides flexibility for both patterns

4. **What's the performance impact of nested writes vs separate operations?**
   - What we know: Nested writes are atomic but not necessarily faster; Prisma docs don't provide benchmarks
   - What's unclear: Real-world performance difference for alert creation (1 parent + 1 child record)
   - Recommendation: Treat nested writes as a code clarity improvement, not performance optimization; measure if concerns arise

## Sources

### Primary (HIGH confidence)
- [Prisma Relation Queries Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/relation-queries) - Nested write patterns
- [Prisma Transactions Documentation](https://www.prisma.io/docs/orm/prisma-client/queries/transactions) - Transaction guarantees and isolation
- [Prisma Zod Generator Official Docs](https://omar-dulaimi.github.io/prisma-zod-generator/) - Generator configuration and features
- [Prisma Zod Generator npm](https://www.npmjs.com/package/prisma-zod-generator) - Installation and version info
- [Prisma Migration from Drizzle Guide](https://www.prisma.io/docs/guides/migrate-from-drizzle) - Cleanup process

### Secondary (MEDIUM confidence)
- [zod-prisma-types GitHub Discussion #81](https://github.com/chrishoermann/zod-prisma-types/discussions/81) - Comparison of generators; creator recommends prisma-zod-generator
- [GitHub omar-dulaimi/prisma-zod-generator](https://github.com/omar-dulaimi/prisma-zod-generator) - Source code and examples

### Tertiary (LOW confidence)
- WebSearch results for best practices - Verified against official docs

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - prisma-zod-generator is actively maintained, official ecosystem tool, 48k weekly downloads
- Architecture: HIGH - Patterns verified in current codebase and official Prisma docs
- Pitfalls: HIGH - Based on common migration issues documented in Prisma/Drizzle discussions and project context

**Research date:** 2026-02-12
**Valid until:** 2026-03-12 (30 days for stable ecosystem; Prisma and generators have mature APIs)
