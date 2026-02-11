# Stack Research: Drizzle to Prisma ORM Migration

**Domain:** ORM Migration (Drizzle → Prisma)
**Researched:** 2026-02-11
**Confidence:** MEDIUM

## Executive Summary

Migrating from Drizzle ORM to Prisma 7 in a Next.js 16 + tRPC 11 + MySQL 8 environment requires careful attention to Prisma 7's architectural changes, particularly the mandatory driver adapter requirement and Turbopack compatibility. The migration introduces four new core packages, replaces drizzle-zod with prisma-zod-generator for runtime validation, and requires specific configuration to work with Better Auth's Prisma adapter and Next.js 16's Turbopack bundler.

**Key constraint:** Prisma 7 requires driver adapters for MySQL (no longer optional), explicit connection management, and specific bundler configuration for Next.js 16 + Turbopack compatibility.

## Recommended Stack

### Core ORM Packages

| Package | Version | Purpose | Why Required |
|---------|---------|---------|--------------|
| `prisma` | `^7.4.0` | CLI for migrations, introspection, schema management | Official Prisma CLI; required for `prisma migrate`, `prisma generate`, `prisma db pull`, `prisma studio` |
| `@prisma/client` | `^7.4.0` | Query builder and type-safe database client | Core Prisma Client runtime; must match CLI version exactly |
| `@prisma/adapter-mariadb` | `^7.4.0` | MySQL/MariaDB driver adapter | **MANDATORY in Prisma 7** for MySQL connections (adapter architecture replaces direct connection) |
| `mariadb` | Latest compatible | Node.js MariaDB/MySQL driver | Required peer dependency for `@prisma/adapter-mariadb`; official MariaDB connector |

**Version constraint:** All `@prisma/*` packages MUST use identical versions to avoid runtime conflicts.

**Node.js requirement:** Node.js v20.19+, v22.12+, or v24.0+ (Prisma 7 requirement)

### Schema Validation & Code Generation

| Package | Version | Purpose | Why Recommended |
|---------|---------|---------|-----------------|
| `prisma-zod-generator` | `^2.0.0+` (Prisma 7 compatible) | Generates Zod schemas from Prisma models | **Recommended over zod-prisma-types** (limited maintenance). Supports Prisma 7, bundles Prisma 7 internals. Replaces `drizzle-zod` for input validation. |

**Critical compatibility note:** `prisma-zod-generator@^2.0+` requires Prisma 7. If using Prisma 6, pin to `prisma-zod-generator@1.32.1`. The generator now bundles Prisma 7 internals, so Prisma 6 installs will fail silently.

**Alternative (NOT recommended):** `zod-prisma-types@3.3.11` supports Prisma 4-6 only, is in limited maintenance mode, and maintainer recommends `prisma-zod-generator` for new projects.

### Better Auth Integration

| Package | Version | Purpose | Integration Notes |
|---------|---------|---------|-------------------|
| `better-auth` (existing) | `^1.4.13` | Auth library | No version change needed |
| `@polar-sh/better-auth` (existing) | `^1.8.0` | Polar subscription plugin | No version change needed |

**Prisma adapter:** Built-in to Better Auth. Import from `better-auth/adapters/prisma`.

**Schema generation:** Use `npx @better-auth/cli generate` to auto-generate User, Session, Account, Verification tables in `schema.prisma`. Organization plugin and subscription plugin tables are included automatically.

**Joins optimization:** Enable `experimental: { joins: true }` in Better Auth config for 2-3x performance improvement on `/get-session` and `/get-full-organization` endpoints (available since Better Auth 1.4.0).

**Prisma 7 requirement:** If using custom output path in `schema.prisma`, must import PrismaClient from that path instead of `@prisma/client`.

### tRPC Compatibility

| Aspect | Current (Drizzle) | With Prisma | Notes |
|--------|------------------|-------------|-------|
| **tRPC version** | `^11.8.1` | `^11.8.1` (no change) | Prisma works seamlessly with tRPC 11 |
| **Transformer** | `superjson` | `superjson` (no change) | Works with Prisma; handles Date, Decimal, etc. |
| **Query pattern** | `db.query.*` in procedures | `prisma.*` in procedures | Direct replacement in tRPC context |
| **Transaction support** | `db.transaction()` | `prisma.$transaction()` | Both ORMs support transactions in tRPC procedures |

**No tRPC changes required.** Prisma Client works identically to Drizzle in tRPC procedures. SuperJSON transformer handles Prisma types (Date, Decimal, BigInt) out of the box.

### BullMQ Worker Compatibility

| Concern | Solution | Notes |
|---------|----------|-------|
| **Connection pooling** | Single `PrismaClient` instance | Same pattern as Drizzle (create once, reuse). Prisma 7 driver adapters use Node.js driver pooling defaults. |
| **Worker concurrency** | Configure driver adapter connection limit | Set `connectionLimit` in `PrismaMariaDb` adapter config based on worker concurrency |
| **Shared instance** | Singleton pattern + module cache | Workers import same `db` instance from `src/server/db/index.ts` |

**No BullMQ changes required.** Prisma works identically to Drizzle in worker processors.

## Migration Tooling

### Database Schema Migration

| Tool | Command | Purpose |
|------|---------|---------|
| **Introspection** | `npx prisma db pull` | Reads existing MySQL schema, generates `schema.prisma` from current Drizzle-created tables |
| **Baseline migration** | `npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql` | Creates initial migration file representing current schema |
| **Mark as applied** | `npx prisma migrate resolve --applied 0_init` | Adds migration to `_prisma_migrations` table without executing (schema already exists) |
| **Future migrations** | `npx prisma migrate dev --name <name>` | Creates + applies new migrations as schema evolves |
| **Studio** | `npx prisma studio` | GUI for browsing/editing data (replacement for Drizzle Studio) |

**Migration strategy:** Use baselining approach to preserve existing data and avoid re-creating tables. Prisma introspection handles schema translation automatically.

**Migration history:** Drizzle migrations remain in place (historical record). Prisma takes over from baseline forward. No need to delete `drizzle/` migrations folder.

### Code Generation

| Command | When to Run | Output |
|---------|-------------|--------|
| `npx prisma generate` | After every `schema.prisma` change | Generates TypeScript types, Prisma Client, and Zod schemas (if `prisma-zod-generator` configured) |
| `npx @better-auth/cli generate` | Once during Better Auth setup, or when adding plugins | Adds Better Auth tables to `schema.prisma` |

**Critical:** In Prisma 7, `prisma migrate dev` no longer auto-runs `prisma generate`. Must run explicitly after schema changes.

## Installation

```bash
# Remove Drizzle packages (after migration complete)
pnpm remove drizzle-orm drizzle-zod drizzle-kit

# Install Prisma core
pnpm add prisma @prisma/client @prisma/adapter-mariadb mariadb

# Install schema validation generator (dev dependency)
pnpm add -D prisma-zod-generator

# Initialize Prisma (creates prisma/schema.prisma)
npx prisma init --datasource-provider mysql

# Introspect existing database
npx prisma db pull

# Generate Better Auth schema additions
npx @better-auth/cli generate

# Create baseline migration
mkdir -p prisma/migrations/0_init
npx prisma migrate diff --from-empty --to-schema prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql

# Mark baseline as applied
npx prisma migrate resolve --applied 0_init

# Generate Prisma Client + Zod schemas
npx prisma generate
```

## Required Configuration Changes

### 1. Prisma Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
  // CRITICAL: Do NOT set custom output path for Next.js 16 + Turbopack compatibility
  // Custom output paths break Turbopack bundling in Next.js 16
}

generator zod {
  provider = "prisma-zod-generator"
  // Output location for generated Zod schemas
  output = "../src/server/db/zod"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

// Models introspected from existing database
// Better Auth tables added via CLI
```

**Turbopack compatibility:** Use default `prisma-client-js` provider WITHOUT custom `output` path. Custom paths cause "Cannot find module" errors with Next.js 16's Turbopack bundler.

### 2. Database Client (`src/server/db/index.ts`)

**Replace:**
```typescript
import { drizzle } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";

const conn = globalForDb.conn ?? createPool({ uri: env.DATABASE_URL });
export const db = drizzle(conn, { schema, mode: "default" });
```

**With:**
```typescript
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { createPool, type Pool } from "mariadb";

const globalForDb = globalThis as unknown as {
  pool: Pool | undefined;
  prisma: PrismaClient | undefined;
};

const pool = globalForDb.pool ?? createPool({
  connectionString: env.DATABASE_URL,
  connectionLimit: 10, // Adjust based on app + worker concurrency
});

const adapter = new PrismaMariaDb(pool);

export const db = globalForDb.prisma ?? new PrismaClient({ adapter });

if (env.NODE_ENV !== "production") {
  globalForDb.pool = pool;
  globalForDb.prisma = db;
}
```

**Critical differences:**
- `mariadb` driver instead of `mysql2/promise`
- Adapter wraps connection pool
- Singleton pattern for both pool and PrismaClient

### 3. Package Scripts (`package.json`)

**Replace:**
```json
{
  "db:push": "drizzle-kit push",
  "db:generate": "drizzle-kit generate",
  "db:migrate": "drizzle-kit migrate",
  "db:studio": "drizzle-kit studio",
  "auth:generate": "better-auth generate"
}
```

**With:**
```json
{
  "db:push": "prisma db push",
  "db:generate": "prisma generate",
  "db:migrate": "prisma migrate deploy",
  "db:migrate:dev": "prisma migrate dev",
  "db:studio": "prisma studio",
  "auth:generate": "@better-auth/cli generate"
}
```

**Key changes:**
- `db:migrate` for production (apply only)
- `db:migrate:dev` for development (create + apply)
- `prisma generate` no longer auto-runs in Prisma 7

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| **Prisma Accelerate** | Adds cost, complexity for self-hosted MySQL | Driver adapter with connection pooling (built-in) |
| **Prisma Data Proxy** | Deprecated in favor of Accelerate | Driver adapter pattern |
| **Custom output path in generator** | Breaks Turbopack bundling in Next.js 16 | Default `prisma-client-js` without output field |
| **zod-prisma-types** | Limited maintenance, Prisma 4-6 only | `prisma-zod-generator` (actively maintained, Prisma 7 support) |
| **prisma-trpc-generator** | Auto-generates routers (too magical, reduces control) | Manual tRPC routers with Prisma Client (existing pattern) |
| **`url = env("DATABASE_URL")` in datasource** | Prisma 7 deprecates inline connection strings | Keep for now (removal planned for future Prisma version) |
| **`prisma migrate dev` in production** | Creates new migrations, runs generators | `prisma migrate deploy` (apply only, no generation) |

## Version Compatibility Matrix

| Package | Version | Compatible With |
|---------|---------|-----------------|
| Prisma CLI | 7.4.0 | Node.js 20.19+, 22.12+, 24.0+ |
| @prisma/client | 7.4.0 | Next.js 16, React 19, TypeScript 5.4+ |
| @prisma/adapter-mariadb | 7.4.0 | MySQL 8.0+, MariaDB 10.5+ |
| prisma-zod-generator | 2.0.0+ | Prisma 7.x, Zod 3.x-4.x |
| better-auth | 1.4.13+ | Prisma adapter built-in (no separate package) |
| tRPC | 11.8.1 | Prisma Client (no changes needed) |
| BullMQ | 5.67.0+ | Prisma Client (shared singleton pattern) |

## Known Issues & Workarounds

### Issue 1: Turbopack "Cannot find module" Error

**Symptom:** `Error: Cannot find module '@prisma/client'` in Next.js 16 dev mode

**Root cause:** Custom output path in generator breaks Turbopack module resolution

**Solution:**
```prisma
generator client {
  provider = "prisma-client-js"
  // Remove or comment out: output = "./generated/client"
}
```

**Source:** [Prisma v7 Migration on Next.js 16 — Turbopack Fix Guide](https://www.buildwithmatija.com/blog/migrate-prisma-v7-nextjs-16-turbopack-fix)

### Issue 2: "used `new Date()` before accessing uncached data" in Next.js 16

**Symptom:** Error on pages using Prisma after deploying to Vercel/production

**Root cause:** Next.js 16 static rendering + Prisma queries in RSC without `connection()`

**Solution:**
```typescript
import { connection } from 'next/server';

export default async function Page() {
  await connection(); // Add this before Prisma queries
  const data = await prisma.model.findMany();
  // ...
}
```

**Source:** [Prisma 7 + Nextjs + CacheComponents Issue #28588](https://github.com/prisma/prisma/issues/28588)

### Issue 3: Prisma 7 Requires Adapter (Breaking Change)

**Symptom:** `Using engine type "client" requires either "adapter" or "accelerateUrl" to be provided to PrismaClient constructor`

**Root cause:** Prisma 7 mandatory adapter architecture for MySQL

**Solution:** Always instantiate PrismaClient with adapter (see Configuration Changes section)

**Source:** [Breaking changes with mysql adapter for prisma 7 - Issue #28665](https://github.com/prisma/prisma/issues/28665)

### Issue 4: Better Auth Schema with Custom Output Path

**Symptom:** Better Auth can't find PrismaClient when using custom output path

**Root cause:** Better Auth Prisma adapter expects `@prisma/client` import

**Solution:** If custom output required, import from custom path in Better Auth config:
```typescript
import { PrismaClient } from "../generated/client"; // Custom path
import { prismaAdapter } from "better-auth/adapters/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "mysql" }),
});
```

**Better solution:** Avoid custom output path entirely (see Issue 1)

## Migration Complexity Assessment

| Area | Complexity | Estimated Effort | Notes |
|------|------------|------------------|-------|
| **Schema migration** | Low | 1-2 hours | `prisma db pull` auto-generates schema from existing DB |
| **Database client replacement** | Low | 2-4 hours | Update `src/server/db/index.ts`, test connection |
| **tRPC router queries** | Medium | 8-16 hours | Replace Drizzle queries with Prisma queries in ~10 routers |
| **BullMQ worker queries** | Low | 2-4 hours | Replace Drizzle queries in worker processors |
| **Better Auth integration** | Low | 1-2 hours | Use built-in Prisma adapter, regenerate schema |
| **Zod validation migration** | Medium | 4-8 hours | Replace `drizzle-zod` imports with `prisma-zod-generator` schemas |
| **Testing** | High | 16+ hours | Update unit tests, E2E tests, verify all query paths |

**Total estimated effort:** 34-56 hours for full migration + testing

**Recommended approach:** Incremental migration (Prisma extension for hybrid usage NOT applicable to Drizzle → Prisma migration; only works Prisma → Drizzle direction).

## Alternatives Considered

| Alternative | Why NOT Chosen |
|-------------|----------------|
| **Stay with Drizzle** | Drizzle-Zod fragile integration is migration driver. Prisma's Better Auth adapter is first-class, Zod generation is more mature. |
| **Hybrid Drizzle + Prisma** | Drizzle Prisma extension only works for Prisma → Drizzle migration (adds Drizzle API to Prisma client). Reverse not supported. |
| **TypeORM** | Decorator-based, less type-safe than Prisma. Not as well-integrated with Better Auth. |
| **Kysely** | SQL query builder (like Drizzle philosophy) but doesn't solve drizzle-zod fragility issue. Migration effort similar to Prisma but less ecosystem support. |
| **Raw SQL + Zod** | Maximum control but loses type safety, auto-completion, migration tooling. Not suitable for 15+ table schema. |

## Stack Patterns by Scenario

### If Using Prisma Accelerate (Global Connection Pooling)

**When to use:** Multi-region deployment, edge runtime (Vercel Edge, Cloudflare Workers)

**Changes required:**
- Replace driver adapter with `accelerateUrl` in PrismaClient constructor
- Add `@prisma/extension-accelerate` package
- Configure Accelerate connection string in env
- Remove `@prisma/adapter-mariadb` and `mariadb` packages

**Not needed for:** Self-hosted single-region MySQL (current architecture)

### If Using Custom Prisma Output Path (NOT RECOMMENDED)

**When necessary:** Monorepo with shared Prisma Client across packages

**Additional config:**
```prisma
generator client {
  provider = "prisma-client-js"
  output   = "../generated/prisma-client"
}
```

**Import changes:**
```typescript
import { PrismaClient } from "@/generated/prisma-client";
```

**Trade-offs:** Breaks Turbopack, requires Better Auth adapter import path changes, adds complexity

**Recommendation:** Use default output unless monorepo architecture requires otherwise

### If Using Prisma in Edge Runtime

**When:** Deploying API routes to Vercel Edge Functions or Cloudflare Workers

**Constraint:** Driver adapters (including `@prisma/adapter-mariadb`) don't work in edge runtime (Node.js APIs unavailable)

**Required changes:**
- Use Prisma Accelerate (connection pooling service)
- Replace adapter config with Accelerate URL
- Add `@prisma/extension-accelerate`

**Not applicable to:** Current architecture (Node.js runtime for tRPC + BullMQ workers)

## Sources

### High Confidence (Official Documentation)

- [Prisma MySQL Quickstart Guide](https://www.prisma.io/docs/getting-started/prisma-orm/quickstart/mysql) — MySQL driver adapter requirements
- [Better Auth Prisma Adapter](https://www.better-auth.com/docs/adapters/prisma) — Prisma adapter configuration
- [How to migrate from Drizzle to Prisma ORM](https://www.prisma.io/docs/guides/migrate-from-drizzle) — Official migration strategy
- [Baselining a database](https://www.prisma.io/docs/orm/prisma-migrate/workflows/baselining) — Migration baseline process
- [Prisma CLI reference](https://www.prisma.io/docs/orm/reference/prisma-cli-reference) — CLI commands

### Medium Confidence (Official Releases + Community)

- [Prisma Releases](https://github.com/prisma/prisma/releases) — Prisma 7.4.0 version confirmation
- [prisma-zod-generator npm](https://www.npmjs.com/package/prisma-zod-generator) — Zod generator package info
- [prisma-zod-generator Releases](https://github.com/omar-dulaimi/prisma-zod-generator/releases) — Prisma 7 compatibility confirmation
- [zod-prisma-types Releases](https://github.com/chrishoermann/zod-prisma-types/releases) — Maintenance status

### Low Confidence (Community Solutions, Not Verified with Official Docs)

- [Prisma v7 Migration on Next.js 16 — Turbopack Fix Guide](https://www.buildwithmatija.com/blog/migrate-prisma-v7-nextjs-16-turbopack-fix) — Turbopack compatibility workaround
- [Fixes the issue where Prisma 7 is not compatible with NextJS 16](https://medium.com/@chakhit.kanchana/fixes-the-issue-where-prisma-7-is-not-compatible-with-nextjs-16-564dc6979636) — Next.js 16 compatibility
- [Guide to Prisma 7 with Next.js 16](https://medium.com/@gauravkmaurya09/guide-to-prisma-7-with-next-js-16-javascript-edition-99c8c4ca10be) — Next.js 16 integration patterns

---

**Research completed:** 2026-02-11
**Stack confidence:** MEDIUM (official docs verified for Prisma + Better Auth; community sources for Next.js 16 Turbopack issues)
**Recommended action:** Proceed with migration using baselining strategy; prioritize Turbopack compatibility configuration
