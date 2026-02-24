# Technology Stack

**Analysis Date:** 2026-02-24

## Languages

**Primary:**
- TypeScript 5.9.3 - Application code (server, client, API routes)
- JavaScript (JSX/TSX) - React components and Next.js pages

**Secondary:**
- SQL - Database queries (via Prisma ORM)
- Markdown - Documentation and content (via fumadocs)

## Runtime

**Environment:**
- Node.js 24 (specified in `.nvmrc`)
- ES2022 target compilation

**Package Manager:**
- pnpm 10.24.0 (enforced via `packageManager` field in `package.json`)
- Lockfile: `pnpm-lock.yaml` present

## Frameworks

**Core Web:**
- Next.js 16.1.3 - App Router, React 19.2.3, Turbopack (dev)
- React 19.2.3 - UI framework
- Tailwind CSS 4.1.18 - Utility-first styling
- Radix UI 1.4.3 - Accessible component primitives
- Shadcn - Tailwind + Radix-based component library

**API & Data:**
- tRPC 11.8.1 - End-to-end typesafe APIs
  - `@trpc/server` 11.8.1 - Backend procedures and routers
  - `@trpc/client` 11.8.1 - Frontend request client
  - `@trpc/react-query` 11.8.1 - React hooks integration
  - SuperJSON 2.2.6 - Enhanced JSON transformer (serializes Date, Map, Set, etc.)
- Prisma 7.4.0 - ORM + schema management
  - `@prisma/client` 7.4.0 - Runtime query client
  - `@prisma/adapter-mariadb` 7.4.0 - MariaDB connection adapter

**State Management:**
- TanStack React Query 5.90.18 - Server state + caching (via `@trpc/react-query`)
- TanStack React Table 8.21.3 - Data table library

**Authentication:**
- Better Auth 1.4.13 - Email/password, magic links, organizations
  - `@polar-sh/better-auth` 1.8.0 - Polar.sh integration plugin
  - `better-auth/plugins` - magicLink, organization plugins

**Testing:**
- Vitest 4.0.18 - Unit testing framework
  - `@vitest/ui` 4.0.18 - Interactive test UI
- Playwright 1.58.2 - E2E testing (chromium browser)

**Build & Dev:**
- Biome 2.3.11 - Linting and code formatting (replaces ESLint/Prettier)
- PostCSS 8.5.6 - CSS processing
- esbuild 0.27.3 - JavaScript bundler (used in server scripts)
- tsx 4.21.0 - TypeScript execution for scripts

**Job Queue & Background:**
- BullMQ 5.67.0 - Redis-based job queue
- ioredis 5.9.2 - Redis client library
- pino 10.3.1 - Structured JSON logging

**Monitoring & Observability:**
- OpenTelemetry 1.9.0 (via `@opentelemetry/api`)
  - `@opentelemetry/sdk-node` 0.212.0 - Node.js instrumentation
  - `@opentelemetry/auto-instrumentations-node` 0.70.0 - Auto-instrumentation
  - `@opentelemetry/exporter-trace-otlp-http` 0.212.0 - Trace export (OTLP)
  - `@opentelemetry/exporter-logs-otlp-http` 0.212.0 - Log export (OTLP)

**Email & Notifications:**
- React Email 1.0.4 - Email template rendering
- Nodemailer 7.0.12 - SMTP email delivery
- web-push 3.6.7 - Web Push Notifications (VAPID protocol)

**UI Components & Styling:**
- Lucide React 0.562.0 - Icon library
- Sonner 2.0.7 - Toast notification component
- next-themes 0.4.6 - Dark mode provider
- Lenis 1.3.17 - Smooth scroll library
- Serwist 9.5.0 - Service Worker support
  - `@serwist/next` 9.5.0 - Next.js integration
- CVA (class-variance-authority) 0.7.1 - Component variant styling

**Utilities & Helpers:**
- date-fns 4.1.0 - Date manipulation
- date-fns-tz 3.2.0 - Timezone support for dates
- clsx 2.1.1 - Conditional className utility
- tailwind-merge 3.4.0 - Tailwind class merging
- hash-wasm 4.12.0 - WebAssembly-based hashing
- schema-dts 1.1.5 - Schema.org type definitions
- feed 5.2.0 - Feed generation (RSS/Atom)
- cuid2 3.0.6 - Collision-resistant unique IDs
- prisma-extension-cuid2 1.1.1 - Cuid2 integration for Prisma

**Documentation:**
- Fumadocs 16.5.0 - MDX-based docs framework
  - `fumadocs-mdx` 14.2.6 - MDX integration
  - `fumadocs-ui` 16.5.0 - Documentation UI components

**Form Validation & Environment:**
- Zod 4.3.5 - Schema validation library
- @t3-oss/env-nextjs 0.13.10 - Typed environment variable validation

**Web Platform Integrations:**
- Turnstile 1.4.1 (via `@marsidev/react-turnstile`) - CAPTCHA service
- Polar SDK `@polar-sh/sdk` 0.42.5 - Billing/subscription management

**Drag & Drop:**
- dnd-kit 6.3.1 - Headless drag-drop library
  - `@dnd-kit/core` 6.3.1 - Core library
  - `@dnd-kit/sortable` 10.0.0 - Sortable preset
  - `@dnd-kit/utilities` 3.2.2 - Utilities

**Image & Media:**
- `@takumi-rs/image-response` 0.66.13 - OG image generation

**Database:**
- MariaDB 3.4.5 (via `mariadb` npm package) - MySQL-compatible driver
- MySQL 8 - Database server (via MariaDB adapter in Prisma)

**Development Tools:**
- TypeScript compiler (via `typescript` 5.9.3)
- tsx watch - TypeScript file watcher for scripts
- Faker.js 10.3.0 - Test data generation

## Configuration

**Environment:**
- Type-safe env vars via `src/env.js` (t3-oss/env-nextjs + Zod)
- Required vars: BETTER_AUTH_SECRET, BETTER_AUTH_URL, DATABASE_URL, SMTP_* (SMTP configuration), POLAR_* (billing), REDIS_*, WEB_PUSH_* (push notifications)
- Optional vars: WAHA_API_URL (WhatsApp integration), TURNSTILE_SECRET_KEY (CAPTCHA), UMAMI_BASE_URL (analytics), OpenTelemetry (OTEL_*) configuration
- Client-exposed vars prefixed with NEXT_PUBLIC_

**Build:**
- `next.config.js` - Turbopack configuration, security headers, Umami analytics rewrites
- `biome.jsonc` - Linting and formatting rules
- `tsconfig.json` - TypeScript strict mode, path aliases (`@/*` → `./src/*`)
- `playwright.config.ts` - E2E test setup with global setup/teardown
- `vitest.config.ts` - Unit test configuration with node environment

**Database Schema:**
- Prisma schema at `prisma/schema.prisma`
- Auto-generated Zod schemas in `src/lib/schemas/generated/` (from `prisma-zod-generator`)
- Auto-generated JSON types in `prisma/generated/json-types/`
- MariaDB adapter with Cuid2 ID generation
- Migrations in `prisma/migrations/`

**Package Metadata:**
- ct3aMetadata version 7.40.0 (create-t3-app base version)

## Platform Requirements

**Development:**
- Node.js 24+
- pnpm 10.24.0
- Redis server (local or networked) for BullMQ queue
- MySQL 8 or MariaDB compatible database
- SMTP server for email delivery (dev/test: can use MailHog on localhost:1025)

**Production:**
- Node.js 24+
- Redis instance
- MySQL 8 or MariaDB instance
- SMTP server (SES, SendGrid, Mailgun, etc.)
- Webhooks endpoint publicly accessible for alert ingestion
- SSL/TLS certificate (enforced via HSTS headers, HTTPS only)
- Environment variables for auth, database, email, billing APIs

**Docker:**
- Standalone output mode (`output: "standalone"`) - can run in containers
- Docker Compose for local development (includes MySQL, Redis)

---

*Stack analysis: 2026-02-24*
