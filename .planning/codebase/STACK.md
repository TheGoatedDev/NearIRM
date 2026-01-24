# Technology Stack

**Analysis Date:** 2026-01-24

## Languages

**Primary:**
- TypeScript 5.9.3 - Full codebase, strict mode enabled
- JavaScript (Node.js) - Build system and runtime

**Templating:**
- JSX/TSX - React components and email templates

## Runtime

**Environment:**
- Node.js (version unspecified, uses pnpm corepack)
- Next.js 16.1.3 - Full-stack framework with App Router

**Package Manager:**
- pnpm 10.24.0 (specified in `packageManager` field in `package.json`)
- Lockfile: `pnpm-lock.yaml` (present)

## Frameworks & Core Libraries

**Frontend:**
- React 19.2.3 - UI library
- Next.js 16.1.3 - App Router, API routes, middleware

**Backend:**
- tRPC 11.8.1 - Type-safe API layer (`@trpc/server`, `@trpc/react-query`, `@trpc/client`)
- better-auth 1.4.13 - Authentication framework with built-in database adapters
- Better Auth Stripe plugin 1.4.13 - Subscription and payment integration

**Database:**
- Drizzle ORM 0.45.1 - Type-safe ORM for MySQL
- MySQL2 3.16.1 - MySQL client driver
- Database: MySQL (specified in `drizzle.config.ts`, schema at `src/server/db/schema/**/*.ts`)

**Email:**
- nodemailer 7.0.12 - SMTP-based email sender
- @react-email/components 1.0.4 - React-based email templates

**State Management:**
- @tanstack/react-query 5.90.18 - Server state management
- TanStack Query integration with tRPC via `@trpc/react-query`

**UI Components:**
- Radix UI (extensive) - Headless component library
  - react-dialog, react-alert-dialog, react-dropdown-menu
  - react-select, react-tabs, react-tooltip, react-progress
  - react-label, react-avatar, react-separator, react-slot
- lucide-react 0.562.0 - Icon library
- Tailwind CSS 4.1.18 - Utility-first CSS framework
- tailwind-merge 3.4.0 - Merge Tailwind classes
- class-variance-authority 0.7.1 - CSS pattern composition
- clsx 2.1.1 - Class name utilities

**Utilities:**
- zod 4.3.5 - Schema validation (used in environment validation)
- @t3-oss/env-nextjs 0.13.10 - Environment variable validation
- superjson 2.2.6 - JSON serialization for tRPC
- @paralleldrive/cuid2 3.0.6 - ID generation
- hash-wasm 4.12.0 - Password hashing via WebAssembly
- web-push 3.6.7 - Web Push API client
- sonner 2.0.7 - Toast notifications
- next-themes 0.4.6 - Theme switching (light/dark mode)
- server-only 0.0.1 - Prevent server code in client

**PWA/Service Worker:**
- Serwist 9.5.0 - Modern service worker framework
  - @serwist/next 9.5.0 - Next.js integration
  - @serwist/window 9.5.0 - Client-side window API
  - @serwist/turbopack 9.5.0 - Dev environment support

**Testing:**
- @playwright/test 1.57.0 - E2E testing framework
  - Global setup/teardown for database management
  - Chromium browser automation
  - Screenshot and video capture on failure

**Development Tools:**
- Biome 2.3.11 - Linting and formatting (replaces ESLint/Prettier)
- esbuild-wasm 0.27.2 - Build tool
- TypeScript 5.9.3 - Type checking (`typecheck` script)
- drizzle-kit 0.31.8 - Database migration tools
- wait-on 9.0.3 - Service readiness waiter for tests
- @tailwindcss/postcss 4.1.18 - PostCSS plugin for Tailwind v4
- postcss 8.5.6 - CSS transformations
- @serwist/turbopack 9.5.0 - Turbopack compatibility for service workers

**Build System:**
- Next.js built-in bundler with Turbopack
- Config: `next.config.js` (minimal, exports environment validation)

## Type Definitions

- @types/node 25.0.9 - Node.js types
- @types/react 19.2.8 - React types
- @types/react-dom 19.2.3 - React DOM types
- @types/nodemailer 7.0.5 - Nodemailer types
- @types/web-push 3.6.4 - Web Push types

## Configuration Files

**TypeScript:**
- `tsconfig.json` - Strict mode enabled
  - Target: ES2022
  - Module: ESNext
  - JSX: react-jsx
  - Path alias: `@/*` → `./src/*`
  - Excluded: node_modules, generated, e2e, src/app/sw.ts

**Next.js:**
- `next.config.js` - Minimal config
  - External packages: `esbuild-wasm`

**Database:**
- `drizzle.config.ts` - MySQL dialect configuration

**Testing:**
- `playwright.config.ts` - E2E test configuration
  - Base URL: `http://localhost:3000`
  - Global setup/teardown paths
  - Screenshots on failure, video on retry
  - Chromium only (Firefox/Safari commented out)

**Formatting & Linting:**
- Biome configuration (inferred from `check` script)

## Environment Variables

**Required (build time and runtime):**
- `BETTER_AUTH_SECRET` - Authentication secret
- `BETTER_AUTH_URL` - Public auth URL
- `DATABASE_URL` - MySQL connection string
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE` - Email configuration
- `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_SUBJECT` - Push notification keys
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` - Stripe API keys
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Public Stripe key
- `NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY` - Public push key
- `NODE_ENV` - Development/test/production

Validation: `src/env.js` (uses `@t3-oss/env-nextjs`)

## Database Schema

**Provider:** MySQL (via mysql2 driver)

**Managed by:** Drizzle ORM with drizzle-kit

**Schema files:**
- `src/server/db/schema/better-auth.ts` - User, session, account, member, organization, subscription tables
- `src/server/db/schema/alerts.ts` - Alert and related data
- `src/server/db/schema/notifications.ts` - Notification delivery tracking

**Connections:**
- Connection pooling via `mysql2/promise` createPool
- Cached in globalThis during development for HMR compatibility
- Database instance: `src/server/db/index.ts`

## Platform Requirements

**Development:**
- Node.js (any recent version, via corepack with pnpm)
- pnpm 10.24.0
- MySQL database
- SMTP server (for emails)
- Optional: Stripe test account, Web Push setup

**Production:**
- Node.js (same as development)
- MySQL database with production credentials
- SMTP server (SendGrid, Mailgun, etc.)
- Stripe live credentials
- Web Push certificate setup
- Deployment platform: Vercel, Render, or any Node.js-compatible platform

**Build Output:**
- Standard Next.js `.next` directory
- Static assets from public directory
- Exported server artifacts for API routes

---

*Stack analysis: 2026-01-24*
