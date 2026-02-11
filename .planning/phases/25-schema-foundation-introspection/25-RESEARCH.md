# Phase 25: Schema Foundation & Introspection - Research

**Researched:** 2026-02-11
**Domain:** Prisma ORM schema introspection, MySQL enum consolidation, JSON type safety
**Confidence:** HIGH

## Summary

Phase 25 establishes the Prisma schema foundation by introspecting the existing MySQL database and performing critical manual cleanup to prepare for the Drizzle-to-Prisma migration. The core challenge is that Prisma's introspection produces a schema that mirrors the database structure 1:1, which creates several issues: (1) MySQL's column-level enums generate duplicate enum declarations, (2) table/column names use snake_case not following Prisma conventions, (3) JSON columns lack TypeScript type annotations, (4) auto-generated relation names are generic and cryptic.

The solution follows a three-step pattern: **introspect → cleanup → baseline**. First, `npx prisma db pull` generates the raw schema. Second, manual cleanup consolidates duplicate enums, renames models/fields to follow camelCase/PascalCase conventions using `@@map`/`@map`, adds JSON type annotations via `prisma-json-types-generator`, and restores semantic relation names matching Drizzle's existing patterns. Third, a baseline migration is created with `prisma migrate diff` and marked as applied with `prisma migrate resolve --applied` without executing DDL, preserving all existing data.

**Primary recommendation:** Use Prisma's official introspection workflow with manual schema cleanup, leveraging `@@map`/`@map` attributes to decouple Prisma Client API naming from database structure. Install `prisma-json-types-generator` for JSON type safety and optionally use `prisma-case-format` as a post-processing tool to automate naming convention transformations.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `prisma` | 7.x (latest) | ORM and CLI tools | Official Prisma package, includes introspection, migration, and client generation |
| `@prisma/client` | 7.x | Type-safe database client | Auto-generated from schema, provides runtime query API |
| `prisma-json-types-generator` | 3.x | JSON field type safety | Community standard for adding TypeScript types to JSON columns |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `prisma-case-format` | 2.x | Automated naming convention transformer | Optional: Post-introspection cleanup for large schemas with consistent snake_case patterns |
| `@prisma/adapter-mysql` | 7.x | MySQL driver adapter | Required for Prisma 7 with mysql2 driver and connection pooling |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Manual schema cleanup | `prisma-case-format` automation | Case-format works well for consistent naming, but doesn't handle enum consolidation or relation renaming |
| `prisma-json-types-generator` | Prisma 7 built-in JSON typing | Built-in typing requires PrismaJson namespace declarations; generator is more ergonomic and widely adopted |
| MySQL enum consolidation | Keep duplicate enums | Duplicate enums violate Prisma's schema validation and prevent successful client generation |

**Installation:**
```bash
npm install prisma @prisma/client @prisma/adapter-mysql
npm install -D prisma-json-types-generator prisma-case-format
```

## Architecture Patterns

### Recommended Prisma Schema Structure
```
prisma/
├── schema.prisma              # Main schema file with datasource, generators, models
├── migrations/
│   ├── 0_init/
│   │   └── migration.sql      # Baseline migration (DDL snapshot, marked as applied)
│   └── _prisma_migrations     # Migration metadata (auto-created by Prisma)
└── types.ts                   # TypeScript type declarations for JSON columns (PrismaJson namespace)
```

### Pattern 1: Introspection → Cleanup → Baseline Workflow
**What:** Three-step migration pattern for existing databases
**When to use:** Migrating from another ORM (Drizzle, TypeORM, Sequelize) to Prisma
**Example:**
```bash
# Source: https://www.prisma.io/docs/guides/migrate-from-drizzle
# Step 1: Introspect existing database
npx prisma db pull

# Step 2: Manual cleanup (enum consolidation, naming, relations, JSON types)
# Edit schema.prisma manually

# Step 3: Create baseline migration without executing DDL
mkdir -p prisma/migrations/0_init
npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql
npx prisma migrate resolve --applied 0_init
```

### Pattern 2: MySQL Enum Consolidation
**What:** Consolidate column-level enum duplicates into reusable enum declarations
**When to use:** After introspection, when Prisma generates duplicate enums like `alert_state` and `alert_audit_log_alert_state`
**Example:**
```prisma
// Source: Manual cleanup based on Prisma schema validation requirements
// BEFORE (introspection output):
model Alert {
  id    String @id
  state alert_state @default(firing)
}

model AlertAuditLog {
  id    String @id
  state alert_audit_log_alert_state // Duplicate enum!
}

// AFTER (consolidated):
enum AlertState {
  firing
  acknowledged
  resolved
}

model Alert {
  id    String     @id
  state AlertState @default(firing)
}

model AlertAuditLog {
  id    String     @id
  state AlertState
}
```

### Pattern 3: JSON Column Type Safety with prisma-json-types-generator
**What:** Annotate JSON columns with TypeScript types using AST comments
**When to use:** All JSON columns storing structured data (TargetConfig, MatchingRules, alert payloads)
**Example:**
```prisma
// Source: https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields
generator client {
  provider = "prisma-client-js"
}

generator json {
  provider = "prisma-json-types-generator"
}

model NotificationTarget {
  id     String @id
  type   String // "email", "slack", "webhook", etc.

  /// [TargetConfig]
  config Json
}
```

```typescript
// prisma/types.ts
declare global {
  namespace PrismaJson {
    type TargetConfig =
      | { email: string }
      | { webhookUrl: string; keys: { p256dh: string; auth: string } }
      | { webhookUrl: string }
      | { url: string };
  }
}

export {};
```

### Pattern 4: Naming Convention Mapping with @@map/@map
**What:** Decouple Prisma Client API naming from database naming
**When to use:** Database uses snake_case, want camelCase/PascalCase in TypeScript
**Example:**
```prisma
// Source: https://www.prisma.io/docs/orm/prisma-schema/data-model/database-mapping
model Alert {
  id              String    @id
  organizationId  String    @map("organization_id")
  incidentKey     String    @map("incident_key")
  acknowledgedAt  DateTime? @map("acknowledged_at")

  @@map("alert")
}
```

### Pattern 5: Semantic Relation Naming
**What:** Replace auto-generated cryptic relation names with semantic names
**When to use:** Always, after introspection produces generic names like `User_Post_authorToUser`
**Example:**
```prisma
// Source: https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/custom-model-and-field-names
// BEFORE (introspection output):
model Alert {
  id                          String   @id
  acknowledgedBy              String?
  User_Alert_acknowledgedByToUser User? @relation("Alert_acknowledgedByToUser", fields: [acknowledgedBy], references: [id])
}

model User {
  id                               String  @id
  Alert_Alert_acknowledgedByToUser Alert[] @relation("Alert_acknowledgedByToUser")
}

// AFTER (semantic naming):
model Alert {
  id                  String   @id
  acknowledgedBy      String?
  acknowledgedByUser  User?    @relation("AlertAcknowledgedBy", fields: [acknowledgedBy], references: [id])
}

model User {
  id                  String  @id
  acknowledgedAlerts  Alert[] @relation("AlertAcknowledgedBy")
}
```

### Anti-Patterns to Avoid
- **Don't modify introspected schema without @@map/@map:** Changing field names directly breaks database mapping; always use `@map` to preserve database column names
- **Don't keep duplicate enums:** Prisma schema validation requires unique enum names; consolidate immediately after introspection
- **Don't skip baseline migration:** Without marking the initial migration as applied, Prisma will try to re-create all tables on first `prisma migrate deploy`
- **Don't hand-edit migration SQL:** The baseline migration SQL should match the actual database structure; use `prisma migrate diff --from-empty` to generate it programmatically

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Enum consolidation automation | Custom AST parser to merge duplicate enums | Manual cleanup with search-and-replace | Only ~15 enums in this codebase; automation overhead exceeds manual effort |
| Naming convention transformation | Custom schema transformer | `prisma-case-format` (optional) | Handles edge cases like plural tables, composite keys, reserved words |
| JSON type safety | Runtime validation with Zod | `prisma-json-types-generator` | Compile-time type safety is faster and catches errors before runtime |
| Baseline migration SQL | Hand-written DDL | `prisma migrate diff --from-empty` | Programmatically generates exact DDL matching current database state |

**Key insight:** Prisma's introspection and migration tools are battle-tested for edge cases (composite keys, multi-schema, circular relations). Custom solutions miss these edge cases and create maintenance burden.

## Common Pitfalls

### Pitfall 1: MySQL Column-Level Enum Duplication
**What goes wrong:** Introspection generates separate enum declarations for each column using the same enum values (e.g., `alert_state`, `alert_audit_log_alert_state`, `notification_delivery_alert_state`)
**Why it happens:** MySQL enums are defined per-column, not as reusable types; Prisma must infer which columns share the same enum
**How to avoid:** After introspection, search schema for duplicate enum definitions and consolidate into single declarations
**Warning signs:** `prisma generate` fails with "Value 'X' is already defined on enum" or "enum 'Y' is not unique"
**Source:** [Prisma GitHub Issue #3281](https://github.com/prisma/prisma/issues/3281), [Prisma GitHub Discussion #2732](https://github.com/prisma/prisma/discussions/2732)

### Pitfall 2: Baseline Migration Executing DDL
**What goes wrong:** Running `prisma migrate deploy` after introspection tries to create all tables, causing "table already exists" errors
**Why it happens:** Prisma's migration system assumes every migration in `prisma/migrations/` should be executed unless marked as applied
**How to avoid:** Always run `prisma migrate resolve --applied 0_init` immediately after creating baseline migration
**Warning signs:** Migration fails with duplicate table/column errors, or worse, truncates existing data
**Source:** [Prisma Migration Guide](https://www.prisma.io/docs/guides/migrate-from-drizzle)

### Pitfall 3: JSON Column Type Annotations Not Applied
**What goes wrong:** JSON fields remain typed as `Prisma.JsonValue` instead of custom types
**Why it happens:** Forgot to run `prisma generate` after adding `prisma-json-types-generator`, or AST comment syntax is incorrect
**How to avoid:** Add generator to schema, use triple-slash comment `/// [TypeName]` syntax (not `//`), run `prisma generate` to rebuild client
**Warning signs:** TypeScript errors when accessing JSON field properties, no autocomplete for JSON structure
**Source:** [Prisma JSON Fields Documentation](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields)

### Pitfall 4: Relation Names Not Matching Drizzle Semantics
**What goes wrong:** Introspection generates generic relation names like `Post_Post_authorToUser` instead of semantic names like `writtenPosts`
**Why it happens:** Prisma has no context about domain semantics; it generates deterministic but non-semantic names
**How to avoid:** Manually rename relation fields on both sides of each relation to match Drizzle's existing naming (e.g., `acknowledgedByUser`, `acknowledgedAlerts`)
**Warning signs:** TypeScript errors after migrating router code, or confusing API like `user.Alert_Alert_acknowledgedByToUser` instead of `user.acknowledgedAlerts`
**Source:** [Prisma Relation Naming Documentation](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/custom-model-and-field-names)

### Pitfall 5: Snake_case Database Columns Breaking TypeScript Conventions
**What goes wrong:** Introspected schema has fields like `created_at`, `organization_id` instead of `createdAt`, `organizationId`
**Why it happens:** Prisma 2.19+ introspects 1:1 with database naming conventions; earlier versions auto-converted to camelCase
**How to avoid:** Use `@map` attributes to map camelCase schema fields to snake_case database columns, or use `prisma-case-format` for batch transformation
**Warning signs:** TypeScript code uses snake_case field names, violating project conventions
**Source:** [Prisma Database Mapping Documentation](https://www.prisma.io/docs/orm/prisma-schema/data-model/database-mapping), [prisma-case-format npm package](https://www.npmjs.com/package/prisma-case-format)

## Code Examples

Verified patterns from official sources:

### Introspection from MySQL Database
```bash
# Source: https://www.prisma.io/docs/getting-started/prisma-orm/add-to-existing-project/mysql
# Configure DATABASE_URL in .env
DATABASE_URL="mysql://user:password@localhost:3306/near_irm"

# Initialize Prisma schema
npx prisma init --datasource-provider mysql

# Introspect existing database
npx prisma db pull
```

### Creating Baseline Migration Without Executing DDL
```bash
# Source: https://www.prisma.io/docs/guides/migrate-from-drizzle
# Create migration directory
mkdir -p prisma/migrations/0_init

# Generate migration SQL from schema (without executing)
npx prisma migrate diff \
  --from-empty \
  --to-schema prisma/schema.prisma \
  --script > prisma/migrations/0_init/migration.sql

# Mark migration as already applied (preserves existing data)
npx prisma migrate resolve --applied 0_init
```

### Configuring JSON Type Generator
```prisma
// Source: https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields
generator client {
  provider = "prisma-client-js"
}

generator json {
  provider = "prisma-json-types-generator"
}

model NotificationPolicy {
  id            String @id

  /// [MatchingRules]
  matchingRules Json
}
```

### Discriminated Union Type Declaration for JSON Column
```typescript
// Source: prisma/types.ts (project-specific, following PrismaJson namespace pattern)
declare global {
  namespace PrismaJson {
    // Discriminated union for TargetConfig
    type TargetConfig =
      | { type: 'email'; config: { email: string } }
      | { type: 'webpush'; config: { endpoint: string; keys: { p256dh: string; auth: string } } }
      | { type: 'slack'; config: { webhookUrl: string } }
      | { type: 'webhook'; config: { url: string } }
      | { type: 'discord'; config: { webhookUrl: string } };

    // Nested object for MatchingRules
    type MatchingRules = {
      severity?: ('critical' | 'high' | 'medium' | 'low' | 'info')[];
      sources?: string[];
      labels?: Array<{
        key: string;
        value: string;
        operator: 'equals' | 'exists';
      }>;
    };
  }
}

export {};
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Auto-camelCase introspection | 1:1 database naming introspection | Prisma 2.19.0 (2021) | More accurate introspection, but requires manual cleanup via `@map` or `prisma-case-format` |
| Manual JSON type declarations | `prisma-json-types-generator` | Community package ~2022 | Eliminates boilerplate, uses AST transformation for type safety |
| `@map` on enum values (Prisma 6) | `@map` changes generated TypeScript enum (Prisma 7) | Prisma 7.0.0 (2024) | Breaking change: generated enums use mapped values, requires workarounds for queries |
| Drizzle as standard in T3 stack | Prisma gaining adoption again | 2024-2026 | Prisma 7 ESM support, performance improvements, and better DX closing gap with Drizzle |

**Deprecated/outdated:**
- **Prisma 1.x introspection:** Completely different tool (`prisma introspect` vs `prisma db pull`); Prisma 2+ is the current standard
- **Manual enum consolidation scripts:** Not needed if you follow consolidation pattern during cleanup phase
- **Native TypeScript enums for Prisma enums:** Prisma generates const objects by default (safer, tree-shakeable)

## Open Questions

1. **Dead Table/Column Detection Strategy**
   - What we know: Drizzle schema has `stripeCustomerId_deprecated` and `stripeSubscriptionId_deprecated` fields marked for removal after 2026-05-05
   - What's unclear: Are there other dead tables (junction tables, audit logs) that should be identified during introspection?
   - Recommendation: During introspection cleanup, compare Drizzle schema exports with MySQL information_schema to identify tables/columns not referenced in Drizzle schema; document in migration notes but defer deletion to Phase 31

2. **Enum Naming Convention Conflicts**
   - What we know: Drizzle uses `alertState` (camelCase) for enum names; Prisma convention is `AlertState` (PascalCase)
   - What's unclear: Should we keep Drizzle naming for consistency during transition, or adopt Prisma conventions immediately?
   - Recommendation: Use PascalCase for all enums (Prisma convention) to avoid friction with generated client; existing imports in router code will need updates regardless

3. **Better Auth Schema Regeneration Timing**
   - What we know: `better-auth.ts` is auto-generated by `pnpm auth:generate`; file header says "GENERATED by @better-auth/cli"
   - What's unclear: Should introspection include Better Auth tables, or should we exclude them and regenerate separately in Phase 29?
   - Recommendation: Include Better Auth tables in introspection (they're in MySQL), then overwrite in Phase 29 with Prisma-compatible generation; this ensures baseline migration captures full database state

## Sources

### Primary (HIGH confidence)
- [Prisma Official Documentation - Introspection](https://www.prisma.io/docs/getting-started/prisma-orm/add-to-existing-project/mysql) - MySQL introspection workflow
- [Prisma Official Documentation - Migrate from Drizzle](https://www.prisma.io/docs/guides/migrate-from-drizzle) - Baseline migration pattern
- [Prisma Official Documentation - JSON Fields](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types/working-with-json-fields) - JSON type safety with prisma-json-types-generator
- [Prisma Official Documentation - Database Mapping](https://www.prisma.io/docs/orm/prisma-schema/data-model/database-mapping) - @@map and @map attributes
- [Prisma Official Documentation - Custom Names](https://www.prisma.io/docs/orm/prisma-client/setup-and-configuration/custom-model-and-field-names) - Relation field renaming

### Secondary (MEDIUM confidence)
- [Prisma GitHub Issue #3281](https://github.com/prisma/prisma/issues/3281) - MySQL enum validation and consolidation requirements
- [Prisma GitHub Discussion #2732](https://github.com/prisma/prisma/discussions/2732) - Enum duplication bugs
- [Prisma GitHub Issue #1934](https://github.com/prisma/prisma/issues/1934) - Auto-PascalCase model names during introspection
- [prisma-json-types-generator GitHub](https://github.com/arthurfiorette/prisma-json-types-generator) - Official generator repository
- [Drizzle vs Prisma ORM in 2026](https://makerkit.dev/blog/tutorials/drizzle-vs-prisma) - Current state comparison

### Tertiary (LOW confidence)
- [prisma-case-format npm package](https://www.npmjs.com/package/prisma-case-format) - Community tool for naming convention transformation (version 2.2.1, last updated 2023)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All tools from official Prisma documentation and widely-adopted community packages
- Architecture: HIGH - Baseline migration pattern is official Prisma recommendation for existing databases
- Pitfalls: HIGH - Enum consolidation, baseline migration, and JSON typing issues verified in official docs and GitHub issues
- Code examples: HIGH - All examples from Prisma official documentation or verified project patterns

**Research date:** 2026-02-11
**Valid until:** 60 days (Prisma has stable 7.x release, minimal breaking changes expected)

**Project-specific context:**
- Current database: MySQL 8 with 749 lines of Drizzle-generated schema
- Enum count: ~15 MySQL enums (will generate ~40+ duplicate declarations after introspection)
- JSON columns: 4 critical columns (TargetConfig, MatchingRules, alert labels/annotations, integration severityMapping)
- Tables: 20+ tables across 9 domain schema files
- Relations: ~50+ foreign key relationships (all will need semantic renaming)
