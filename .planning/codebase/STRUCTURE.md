# Codebase Structure

**Analysis Date:** 2026-02-24

## Directory Layout

```
near-irm/
├── src/
│   ├── app/                            # Next.js App Router
│   │   ├── layout.tsx                  # Root layout (fonts, providers, global styles)
│   │   ├── middleware.ts               # Next.js middleware (auth redirects)
│   │   ├── (dashboard)/                # Protected dashboard routes
│   │   ├── (public)/                   # Public pages (marketing, auth)
│   │   ├── api/                        # API routes (tRPC, webhooks, health)
│   │   ├── _components/                # Dashboard-scoped components
│   │   ├── docs/                       # Documentation site (fumadocs)
│   │   └── serwist/                    # Service worker
│   │
│   ├── server/                         # Backend logic
│   │   ├── api/
│   │   │   ├── root.ts                 # tRPC router composition
│   │   │   ├── trpc.ts                 # tRPC context, procedures, middleware
│   │   │   ├── routers/                # Domain-specific routers (9 routers)
│   │   │   └── utils/                  # Router utilities (subscription helpers)
│   │   │
│   │   ├── alerts/                     # Alert processing pipeline
│   │   │   ├── worker.ts               # Main alert worker process
│   │   │   ├── normalize.ts            # Severity mapping & normalization
│   │   │   ├── fingerprint.ts          # Alert deduplication logic
│   │   │   ├── acknowledge.ts          # Acknowledgment token validation
│   │   │   ├── resolve.ts              # Alert resolution & auto-timer
│   │   │   ├── audit.ts                # Audit logging
│   │   │   ├── tokens.ts               # Token generation/validation
│   │   │   └── schemas.ts              # Alert payload validation schemas
│   │   │
│   │   ├── db/
│   │   │   └── index.ts                # Prisma Client with extensions
│   │   │
│   │   ├── better-auth/                # Authentication & authorization
│   │   │   ├── config.ts               # Better Auth + Polar billing setup
│   │   │   ├── client.ts               # Client-side Better Auth handler
│   │   │   ├── server.ts               # Server-side Better Auth instance
│   │   │   └── index.ts                # Exports
│   │   │
│   │   ├── queue/                      # BullMQ job queues & workers
│   │   │   ├── queues.ts               # Queue definitions (4 queues)
│   │   │   ├── connection.ts           # Redis connection config
│   │   │   ├── workers/                # Worker implementations
│   │   │   └── test-job.ts             # Test job utilities
│   │   │
│   │   ├── notifications/              # Multi-channel notification delivery
│   │   │   ├── send.ts                 # Notification dispatch logic
│   │   │   └── senders.ts              # Channel implementations (email, Slack, webhook, push, WhatsApp)
│   │   │
│   │   ├── logging/                    # Structured logging
│   │   ├── otel/                       # OpenTelemetry instrumentation
│   │   └── utils/                      # Server-side utilities
│   │
│   ├── components/                     # Reusable React components
│   │   ├── ui/                         # shadcn UI components (Radix + Tailwind)
│   │   ├── marketing/                  # Marketing page components
│   │   ├── billing/                    # Billing/subscription components
│   │   ├── app-sidebar.tsx             # Dashboard sidebar
│   │   └── hydration-marker.tsx        # Hydration debugging
│   │
│   ├── trpc/                           # tRPC client setup
│   │   ├── react.tsx                   # Client-side hooks (React Query integration)
│   │   ├── server.ts                   # Server-side caller (RSC)
│   │   └── query-client.ts             # React Query configuration
│   │
│   ├── lib/                            # Shared utilities & constants
│   │   ├── schemas/
│   │   │   ├── generated/              # Auto-generated Zod schemas (from Prisma)
│   │   │   ├── integrations.ts         # Integration-specific schemas
│   │   │   ├── targets.ts              # Notification target schemas
│   │   │   └── ...                     # Other domain schemas
│   │   ├── policies/                   # Policy matching & escalation logic
│   │   ├── schedules/                  # On-call schedule resolution
│   │   ├── notifications/              # Notification utilities
│   │   ├── validation/                 # Shared validation rules
│   │   ├── logger.ts                   # Pino logger instance
│   │   ├── billing-config.ts           # Billing constants
│   │   └── ...                         # Other utilities
│   │
│   ├── hooks/                          # Custom React hooks
│   ├── styles/                         # Global CSS
│   ├── emails/                         # React Email templates
│   ├── env.js                          # Typed environment validation
│   ├── middleware.ts                   # Next.js middleware
│   └── types/                          # Shared TypeScript types
│
├── prisma/
│   ├── schema.prisma                   # Database schema & migrations
│   ├── schema-auth.prisma              # Better Auth generated schema (auto-generated)
│   └── migrations/                     # Migration files
│
├── e2e/                                # Playwright E2E tests
│   ├── setup/                          # Global setup (DB, mocks)
│   ├── factories/                      # Test data factories
│   ├── utils/                          # E2E test utilities
│   ├── mocks/                          # Mock servers (Polar, WAHA)
│   └── *.spec.ts                       # Test files
│
├── scripts/
│   ├── start-worker.ts                 # Start BullMQ worker process
│   └── worker-otel-preload.ts          # OpenTelemetry preload for worker
│
├── public/                             # Static files
├── content/                            # Markdown content (documentation)
├── .planning/                          # GSD planning docs (auto-generated)
├── package.json                        # Dependencies & scripts
├── tsconfig.json                       # TypeScript configuration
├── next.config.js                      # Next.js configuration
├── tailwind.config.ts                  # Tailwind CSS config
└── biome.json                          # Biome linter config
```

## Directory Purposes

**src/app/:**
- Purpose: Next.js App Router - all routes, pages, and layouts
- Contains: Page components, layouts, API routes, middleware
- Key files: `layout.tsx` (root), `middleware.ts` (auth redirects)

**src/app/(dashboard)/:**
- Purpose: Protected user dashboard routes (require authentication + org membership)
- Contains: Org pages, alert management, policy config, schedule management, team/member management
- Key files: Nested layouts for each resource type, page components

**src/app/(public)/:**
- Purpose: Public-facing pages (no authentication required)
- Contains: Home, pricing, features, contact, blog, login, signup
- Key files: Marketing page components, auth pages

**src/app/api/:**
- Purpose: Backend API routes
- Contains: tRPC handler, webhooks (alerts, Polar), health checks, public endpoints
- Key files: `trpc/[trpc]/route.ts` (tRPC catch-all), `alerts/route.ts` (webhook ingestion)

**src/server/api/:**
- Purpose: tRPC API definition and authorization
- Contains: Router definitions, procedure setup, middleware
- Key files: `root.ts` (compose all routers), `trpc.ts` (procedure factory), `routers/*.ts` (9 domain routers)

**src/server/api/routers/:**
- Purpose: Domain-scoped tRPC procedures
- Contains: alert, billing, delivery, integrations, policies, preferences, schedules, target, teams
- Pattern: Each router exports a tRPC router with queries/mutations for that domain

**src/server/alerts/:**
- Purpose: Alert processing pipeline (from webhook to notification)
- Contains: Validation, normalization, deduplication, acknowledgment, resolution
- Key files: `worker.ts` (orchestrates entire flow), `fingerprint.ts` (dedup logic), `normalize.ts` (severity)

**src/server/db/:**
- Purpose: Database abstraction layer
- Contains: Prisma Client with auto-ID extension
- Key files: `index.ts` (single export: `db`)

**src/server/better-auth/:**
- Purpose: Authentication, session, and billing integration
- Contains: Better Auth configuration, email templates, password utilities
- Key files: `config.ts` (main setup), others are secondary

**src/server/queue/:**
- Purpose: BullMQ job queue infrastructure
- Contains: Queue definitions, Redis connection, worker setup
- Key files: `queues.ts` (4 queue definitions), `connection.ts` (Redis config)

**src/server/queue/workers/:**
- Purpose: Worker implementations for async jobs
- Contains: Notification worker, escalation worker, resolution worker
- Key files: Each worker implements BullMQ processor for one queue

**src/server/notifications/:**
- Purpose: Multi-channel notification delivery
- Contains: Channel-specific senders, delivery tracking
- Key files: `senders.ts` (all channel implementations), `send.ts` (orchestration)

**src/components/:**
- Purpose: Reusable React components
- Contains: UI primitives (shadcn), domain-specific components
- Key files: `ui/` (all shadcn imports), `marketing/` (landing page), `app-sidebar.tsx`

**src/lib/:**
- Purpose: Shared utilities and domain logic
- Contains: Schemas, validation, business logic helpers
- Key files: `logger.ts`, `schemas/` (both auto-generated and manual), `policies/` (escalation logic)

**src/trpc/:**
- Purpose: tRPC client setup (two separate exports for different contexts)
- Contains: React Query integration, server-side caller
- Key files: `react.tsx` (client hooks), `server.ts` (RSC caller)

**prisma/:**
- Purpose: Database schema and migrations
- Contains: Prisma schema definition, migration history
- Key files: `schema.prisma` (source of truth for DB), `migrations/` (deployment history)

**e2e/:**
- Purpose: End-to-end tests with Playwright
- Contains: Test files, global setup, factories, mocks
- Key files: `setup/global-setup.ts` (DB migration, mock servers), `.auth/user.json` (persisted auth)

## Key File Locations

**Entry Points:**
- `src/app/layout.tsx`: Root layout, providers, global styles
- `src/app/(dashboard)/organizations/[id]/page.tsx`: Dashboard home
- `src/app/(public)/page.tsx`: Marketing home
- `src/app/api/alerts/route.ts`: Webhook ingestion
- `src/app/api/trpc/[trpc]/route.ts`: tRPC handler
- `scripts/start-worker.ts`: Worker process entry

**Configuration:**
- `src/env.js`: Typed environment variables
- `src/server/better-auth/config.ts`: Auth + Polar setup
- `prisma/schema.prisma`: Database schema
- `tsconfig.json`: TypeScript config (path aliases, strict mode)

**Core Logic:**
- `src/server/api/root.ts`: tRPC router composition
- `src/server/api/trpc.ts`: Procedure factory and middleware
- `src/server/api/routers/org-guard.ts`: Multi-tenancy authorization
- `src/server/alerts/worker.ts`: Alert processing orchestration
- `src/lib/policies/`: Policy matching and escalation
- `src/lib/schedules/`: On-call schedule resolution

**Testing:**
- `e2e/setup/global-setup.ts`: E2E test setup
- `e2e/factories/`: Test data factories
- `**/*.test.ts`: Vitest unit tests (co-located with source)
- `**/*.spec.ts`: Playwright tests

## Naming Conventions

**Files:**
- Page files: `page.tsx` (standard Next.js)
- Layout files: `layout.tsx` (standard Next.js)
- API routes: `route.ts` (standard Next.js)
- Server utilities: `*.ts` (no .server suffix; use path location to distinguish)
- Client components: `*.tsx` with "use client" directive
- Components: PascalCase (e.g., `AppSidebar.tsx`, `AlertCard.tsx`)
- Utilities/helpers: camelCase (e.g., `logger.ts`, `validate.ts`)

**Directories:**
- Feature directories: lowercase, dash-separated (e.g., `(dashboard)`, `better-auth`, `api`)
- Component directories: lowercase plural (e.g., `components`, `ui`, `marketing`)
- Utility directories: lowercase plural (e.g., `lib`, `utils`, `schemas`, `hooks`)
- Grouped routes: parentheses for layout grouping `(public)`, `(dashboard)`

**TypeScript/Variables:**
- Types/Interfaces: PascalCase (e.g., `AlertPayload`, `ProcessedAlert`)
- Constants: SCREAMING_SNAKE_CASE (e.g., `DEFAULT_DEDUP_WINDOW_HOURS`)
- Functions: camelCase (e.g., `normalizeAlert`, `matchPolicy`)
- React components: PascalCase (e.g., `AlertList`, `PolicyEditor`)

## Where to Add New Code

**New tRPC Procedure:**
1. Add procedure to appropriate router in `src/server/api/routers/{domain}.ts`
2. Use appropriate guard: `publicProcedure`, `protectedProcedure`, `orgGuard`, `orgGuardWithSubscription`, `orgOwnerGuard`
3. Export from router; it's automatically composed in `root.ts`

**New Database Model:**
1. Add model definition to `prisma/schema.prisma`
2. Run `pnpm db:push` (dev) or `pnpm db:migrate dev` to create migration
3. Run `pnpm db:generate` to auto-generate Prisma client + Zod schemas
4. Use generated types in code; manual Zod schema if custom validation needed

**New Component:**
1. Client components: `src/components/{category}/{ComponentName}.tsx` with "use client" at top
2. Server components: `src/components/{category}/{ComponentName}.tsx` (no "use client")
3. UI primitives: Add to `src/components/ui/` (typically imported from shadcn)
4. Marketing-specific: `src/components/marketing/{ComponentName}.tsx`

**New Notification Channel:**
1. Add sender function to `src/server/notifications/senders.ts`
2. Import and use in `src/server/notifications/send.ts` in the dispatcher
3. Add channel type to allowed channels in schema
4. Create corresponding migration to add target table/field if needed

**New Alert Integration:**
1. Add webhook payload schema to `src/server/alerts/schemas.ts`
2. Handle payload in `src/server/alerts/worker.ts` processAlertJob()
3. Add severity mapping in integration config UI
4. Add integration option to integrations router

**New Queue Worker:**
1. Create processor file in `src/server/queue/workers/{name}.ts`
2. Define queue in `src/server/queue/queues.ts` with retry config
3. Register worker in `scripts/start-worker.ts`
4. Enqueue jobs from appropriate trigger point

**Utility/Helper:**
1. Domain logic: `src/lib/{domain}/{helper}.ts`
2. Server-side only: `src/server/{domain}/{helper}.ts`
3. Shared validation: `src/lib/schemas/{schema}.ts`
4. Constants: `src/lib/constants.ts` or `src/lib/{domain}/constants.ts`

## Special Directories

**src/lib/schemas/generated/:**
- Purpose: Auto-generated Zod schemas from Prisma
- Generated: Yes - `pnpm db:generate` via prisma-zod-generator
- Committed: No - regenerated on each schema change
- Never edit manually - changes will be overwritten

**e2e/.auth/:**
- Purpose: Persisted Playwright auth state
- Generated: Yes - created by E2E setup during first run
- Committed: No - .gitignored for security
- Usage: Speeds up E2E tests by reusing auth session

**src/app/_components/:**
- Purpose: Dashboard-scoped components (not shared with public)
- Contains: Dashboard-specific UI, dialogs, tables
- Used by: Only dashboard routes in `(dashboard)`

**content/:**
- Purpose: MDX documentation files (fumadocs)
- Contains: Markdown + React for docs site
- Deployed: As routes under `/docs` via fumadocs loader

**prisma/migrations/:**
- Purpose: Migration history
- Generated: Yes - created by `prisma migrate dev`
- Committed: Yes - part of deployment process
- Never edit manually - only via new migrations

---

*Structure analysis: 2026-02-24*
