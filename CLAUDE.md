# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NEAR IRM is a multi-tenant incident response management system with real-time alerting, escalation policies, on-call scheduling, and multi-channel notification delivery. Built with the T3 stack (Next.js + tRPC + Prisma).

## Commands

```bash
pnpm dev                  # Start dev server with Turbopack
pnpm worker:dev           # Start BullMQ worker (separate terminal)
pnpm build                # Production build
pnpm typecheck            # TypeScript check (tsc --noEmit)
pnpm check                # Biome lint
pnpm check:write          # Biome lint + auto-fix
pnpm test                 # Vitest (run once)
pnpm test:watch           # Vitest (watch mode)
pnpm test:e2e             # Playwright E2E tests (builds app first)
pnpm test:e2e:ui          # Playwright interactive UI mode
pnpm db:push              # Sync Prisma schema to database (dev only)
pnpm db:generate          # Generate Prisma client and Zod schemas
pnpm db:migrate           # Run Prisma migrations
pnpm db:studio            # Open Prisma Studio GUI
pnpm auth:generate        # Regenerate Better Auth schema
```

Run a single Vitest test: `pnpm vitest run path/to/file.test.ts`
Run a single Playwright test: `pnpm playwright test path/to/file.spec.ts`

## Architecture

### Tech Stack
- **Framework**: Next.js 16 (App Router, React 19, Turbopack)
- **API**: tRPC 11 with SuperJSON transformer
- **Database**: MySQL 8 + Prisma ORM
- **Auth**: Better Auth (email/password, magic link, org plugin, Polar subscription plugin)
- **Job Queue**: BullMQ + Redis (alert processing, escalation, notifications)
- **Billing**: Polar.sh
- **Linter/Formatter**: Biome (not ESLint/Prettier)
- **Testing**: Vitest (unit), Playwright (E2E)
- **UI**: Shadcn (Radix primitives) + Tailwind CSS v4

### Path Alias
`@/*` maps to `./src/*` (configured in tsconfig.json)

Note: `src/lib/schemas/generated/` contains auto-generated Zod schemas from Prisma (regenerated on `pnpm db:generate`)

### Source Layout

```
src/
├── app/                    # Next.js App Router
│   ├── (dashboard)/        # Protected routes (org-scoped)
│   ├── (public)/           # Public pages (auth, landing, blog, pricing)
│   └── api/                # API routes (trpc, auth, alerts, health)
├── server/
│   ├── api/
│   │   ├── routers/        # tRPC routers (alert, billing, delivery, integrations,
│   │   │                   #   policies, preferences, schedules, target, teams)
│   │   ├── trpc.ts         # tRPC init, context, procedures
│   │   └── root.ts         # Router composition + AppRouter type export
│   ├── alerts/             # Alert processing (worker, acknowledge, resolve, fingerprint, normalize)
│   ├── better-auth/        # Auth config (config.ts, client.ts, server.ts)
│   ├── db/
│   │   └── index.ts        # Prisma client with extensions
│   ├── queue/              # BullMQ queues and workers (notification, escalation, resolution)
│   └── notifications/      # Channel senders (email, push, slack, webhook, whatsapp)
├── trpc/
│   ├── react.tsx           # Client-side tRPC hooks (`api` export)
│   └── server.ts           # Server-side tRPC caller for RSC (`api` export)
├── components/             # Reusable React components (ui/ for Shadcn)
├── emails/                 # React Email templates
├── env.js                  # Typed env validation (t3-oss/env-nextjs + Zod)
└── middleware.ts            # Next.js middleware (auth redirect only)
```

### Key Patterns

**tRPC Procedures** — Three authorization levels defined in `src/server/api/trpc.ts` and `src/server/api/routers/org-guard.ts`:
- `publicProcedure` — No auth required
- `protectedProcedure` — Requires valid session
- `orgGuard` — Requires org membership (input must include `organizationId`)
- `orgGuardWithSubscription` — orgGuard + active subscription check (for write operations)
- `orgOwnerGuard` — orgGuard + owner role (for billing management)

**Multi-tenancy** — All domain data is scoped by `organizationId`. The `orgGuard` middleware validates membership before any org-scoped query/mutation.

**tRPC Client Usage** — Two separate exports both named `api`:
- Client components: `import { api } from "@/trpc/react"` — React Query hooks
- Server components: `import { api } from "@/trpc/server"` — Direct caller with RSC hydration

**Alert Processing Pipeline** — Webhook ingestion → BullMQ queue → worker processes (normalize, deduplicate, match policy) → escalation queue → notification queue → multi-channel delivery with status tracking.

**Environment Validation** — All env vars validated at build time via `src/env.js` using `@t3-oss/env-nextjs` + Zod. Skip with `SKIP_ENV_VALIDATION=true` for Docker builds.

**Database Schema** — Schema defined in `prisma/schema.prisma`. Zod validation schemas auto-generated via prisma-zod-generator to `src/lib/schemas/generated/`. **Always run `pnpm db:generate` after modifying the Prisma schema** to update the Prisma client and Zod schemas. Use `pnpm db:migrate dev` to create migrations in development. Better Auth schema regenerated via `pnpm auth:generate`.

### E2E Test Infrastructure

E2E tests use Playwright with:
- Global setup (`e2e/setup/global-setup.ts`): runs `prisma migrate deploy`, cleans stale data, starts mock servers (Polar, WAHA), starts BullMQ workers
- Auth state persisted in `e2e/.auth/user.json`
- Factories in `e2e/factories/`, helpers in `e2e/utils/`, mocks in `e2e/mocks/`
- Playwright builds and starts the production app via `pnpm build && pnpm start`

### TypeScript

- Strict mode with `noUncheckedIndexedAccess`
- `e2e/` and `**/*.test.ts` are excluded from `tsconfig.json` (checked by Vitest/Playwright separately)
- Biome handles formatting and linting (not ESLint/Prettier). Use `pnpm check:write` to auto-fix.
- Biome enforces sorted imports and sorted Tailwind classes in `clsx`/`cva`/`cn` calls.
