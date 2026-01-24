# Codebase Structure

**Analysis Date:** 2026-01-24

## Directory Layout

```
near-irm/
├── src/
│   ├── app/                          # Next.js app directory (pages, layouts, API routes)
│   │   ├── layout.tsx                # Root layout with providers (TRPC, auth, themes)
│   │   ├── page.tsx                  # Dashboard home page (protected)
│   │   ├── _components/              # Dashboard-specific components
│   │   │   ├── dashboard-content.tsx # Main dashboard orchestrator
│   │   │   ├── alerts-section.tsx    # Alert list and creation form
│   │   │   ├── targets-section.tsx   # Notification target management
│   │   │   ├── deliveries-section.tsx# Alert delivery history
│   │   │   ├── stats-cards.tsx       # Dashboard metrics cards
│   │   │   └── org-switcher.tsx      # Organization selector dropdown
│   │   ├── auth/                     # Authentication pages
│   │   │   ├── page.tsx              # Login/register page
│   │   │   ├── verify-email/page.tsx # Email verification flow
│   │   │   ├── forgot-password/page.tsx
│   │   │   ├── reset-password/page.tsx
│   │   │   └── _components/auth-form.tsx # Shared auth form component
│   │   ├── api/
│   │   │   ├── trpc/[trpc]/route.ts  # tRPC HTTP handler
│   │   │   ├── auth/[...all]/route.ts# Better Auth delegation
│   │   │   └── stripe/webhook/route.ts # Stripe webhook handler
│   │   ├── serwist/                  # Service worker routes
│   │   ├── ~offline/page.tsx         # Offline fallback page
│   │   └── serwist.ts                # Serwist PWA configuration
│   ├── server/                       # Server-only backend code
│   │   ├── api/                      # Business logic and tRPC routers
│   │   │   ├── root.ts               # Root router composition
│   │   │   ├── trpc.ts               # tRPC initialization, context, procedures
│   │   │   ├── routers/
│   │   │   │   ├── alert.ts          # Alert CRUD operations
│   │   │   │   ├── target.ts         # Notification target CRUD
│   │   │   │   ├── delivery.ts       # Alert delivery orchestration
│   │   │   │   └── org-guard.ts      # Auth middleware (orgGuard, orgGuardWithSubscription)
│   │   │   └── utils/
│   │   │       └── subscription-helpers.ts
│   │   ├── db/                       # Database layer
│   │   │   ├── index.ts              # Drizzle connection and schema export
│   │   │   └── schema/
│   │   │       ├── alerts.ts         # Alert table and relations
│   │   │       ├── notifications.ts  # NotificationTarget and AlertDelivery tables
│   │   │       └── better-auth.ts    # Better Auth generated schema
│   │   ├── better-auth/              # Authentication configuration
│   │   │   ├── config.ts             # Better Auth setup (plugins, hooks, email)
│   │   │   ├── index.ts              # Auth instance export
│   │   │   ├── client.ts             # Client-side auth library initialization
│   │   │   └── server.ts             # Server-side auth utilities (getSession)
│   │   ├── notifications/            # Notification system
│   │   │   └── senders.ts            # Email, web push, Slack, webhook senders
│   │   └── utils/
│   │       └── password.ts           # Password hashing/verification (hash-wasm)
│   ├── trpc/                         # tRPC client setup
│   │   ├── react.tsx                 # React provider and client config
│   │   ├── server.ts                 # Server-side tRPC utilities
│   │   └── query-client.ts           # React Query client config
│   ├── emails/                       # Email templates (React Email components)
│   │   ├── utils.ts                  # Email utilities
│   │   ├── components/               # Email component library
│   │   │   └── base-email.tsx        # Base email wrapper
│   │   ├── magic-link-email.tsx
│   │   ├── password-reset-email.tsx
│   │   ├── verify-email-email.tsx
│   │   ├── alert-delivery-email.tsx
│   │   ├── trial-started-email.tsx
│   │   ├── trial-reminder-email.tsx
│   │   └── trial-expired-email.tsx
│   ├── components/                   # Shared UI components
│   │   ├── app-sidebar.tsx           # Main navigation sidebar
│   │   ├── billing/                  # Billing-related components
│   │   │   └── subscription-manager.tsx
│   │   └── ui/                       # Radix UI + shadcn component library
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── badge.tsx
│   │       ├── dialog.tsx
│   │       ├── dropdown-menu.tsx
│   │       ├── tabs.tsx
│   │       ├── table.tsx
│   │       ├── input.tsx
│   │       ├── textarea.tsx
│   │       ├── select.tsx
│   │       ├── alert-dialog.tsx
│   │       ├── tooltip.tsx
│   │       ├── sidebar.tsx
│   │       ├── sheet.tsx
│   │       ├── skeleton.tsx
│   │       ├── sonner.tsx
│   │       └── ... (other Radix UI primitives)
│   ├── hooks/
│   │   └── use-mobile.ts             # Mobile responsive hook
│   ├── lib/
│   │   └── utils.ts                  # Utility functions (cn for classNames)
│   ├── styles/
│   │   └── globals.css               # Tailwind CSS imports and theme
│   └── env.ts                        # Environment variable schema (t3-env)
├── e2e/                              # Playwright E2E tests
│   ├── tests/
│   │   └── auth/                     # Authentication flow tests
│   ├── fixtures/                     # Test data factories
│   ├── utils/                        # Test utilities
│   ├── setup/                        # Global setup/teardown
│   └── playwright.config.ts
├── public/                           # Static assets
│   └── favicon.ico
├── .github/
│   └── workflows/                    # CI/CD pipelines
├── package.json                      # pnpm workspace config
├── tsconfig.json                     # TypeScript configuration
├── next.config.js                    # Next.js configuration
├── tailwind.config.ts                # Tailwind CSS configuration
├── biome.json                        # Biome linting/formatting config
└── drizzle.config.ts                 # Drizzle Kit configuration
```

## Directory Purposes

**src/app/:**
- Purpose: Next.js App Router pages, layouts, and API routes
- Contains: Page components, route handlers, middleware
- Key files: `layout.tsx` (root), `page.tsx` (dashboard), `auth/page.tsx` (login)

**src/app/_components/:**
- Purpose: Dashboard feature components
- Contains: Alert management, target configuration, delivery history, stats display
- Key files: `dashboard-content.tsx` (orchestrator), `alerts-section.tsx`, `targets-section.tsx`, `deliveries-section.tsx`

**src/app/auth/:**
- Purpose: Authentication and password reset flows
- Contains: Login/register page, email verification, password reset forms
- Key files: `page.tsx`, `verify-email/page.tsx`, `reset-password/page.tsx`

**src/app/api/:**
- Purpose: Backend API routes and webhooks
- Contains: tRPC handler, Better Auth delegation, Stripe webhook handler
- Key files: `trpc/[trpc]/route.ts`, `auth/[...all]/route.ts`, `stripe/webhook/route.ts`

**src/server/:**
- Purpose: Server-only code not accessible from client
- Contains: Database, authentication, business logic, external integrations
- Key files: All files in this directory are server-only (enforced by `server-only` package)

**src/server/api/:**
- Purpose: tRPC routers and request handling
- Contains: Procedure definitions, middleware, authorization logic
- Key files: `root.ts` (router composition), `trpc.ts` (context and setup), `routers/*.ts`

**src/server/api/routers/:**
- Purpose: Domain-specific tRPC procedures
- Contains: Alert CRUD, target management, delivery orchestration
- Key files: `alert.ts`, `target.ts`, `delivery.ts`, `org-guard.ts`

**src/server/db/:**
- Purpose: Database initialization and schema
- Contains: Drizzle ORM setup, MySQL connection pooling, schema definitions
- Key files: `index.ts` (db instance), `schema/*.ts`

**src/server/db/schema/:**
- Purpose: Database table definitions using Drizzle
- Contains: Alerts, notification targets, deliveries, Better Auth tables
- Key files: `alerts.ts`, `notifications.ts`, `better-auth.ts` (generated)

**src/server/better-auth/:**
- Purpose: User authentication and organization management
- Contains: Better Auth configuration, email hooks, Stripe integration, client setup
- Key files: `config.ts` (main setup), `client.ts` (browser auth), `server.ts` (session retrieval)

**src/server/notifications/:**
- Purpose: Multi-channel notification delivery
- Contains: Email via Nodemailer, web push, Slack webhooks, generic webhooks
- Key files: `senders.ts` (all implementations)

**src/trpc/:**
- Purpose: tRPC client configuration
- Contains: React provider, client initialization, type exports
- Key files: `react.tsx` (provider), `query-client.ts` (React Query config)

**src/emails/:**
- Purpose: Email template components
- Contains: React Email based email templates
- Key files: Individual email template files (e.g., `magic-link-email.tsx`)

**src/components/:**
- Purpose: Shared reusable UI components
- Contains: Radix UI based component library, sidebar navigation, billing components
- Key files: `app-sidebar.tsx` (main nav), `ui/*.tsx` (component library)

## Key File Locations

**Entry Points:**
- `src/app/layout.tsx`: Root HTML layout with global providers
- `src/app/page.tsx`: Dashboard page (protected with auth check)
- `src/app/auth/page.tsx`: Login/register page (public)
- `src/app/api/trpc/[trpc]/route.ts`: tRPC HTTP endpoint

**Configuration:**
- `tsconfig.json`: TypeScript compiler options, path aliases (`@/*`)
- `next.config.js`: Next.js config (external packages)
- `tailwind.config.ts`: Tailwind CSS theme and plugins
- `drizzle.config.ts`: Drizzle Kit database migrations
- `biome.json`: Code formatting and linting rules
- `package.json`: Dependencies and scripts

**Core Logic:**
- `src/server/api/root.ts`: tRPC router composition (alert, target, delivery)
- `src/server/api/trpc.ts`: tRPC initialization, context, procedure definitions
- `src/server/api/routers/alert.ts`: Alert CRUD mutations/queries
- `src/server/api/routers/target.ts`: Notification target management
- `src/server/api/routers/delivery.ts`: Alert delivery orchestration
- `src/server/better-auth/config.ts`: Authentication setup with all plugins

**Testing:**
- `e2e/tests/`: Playwright test files
- `e2e/playwright.config.ts`: Playwright configuration
- `e2e/setup/`: Global setup and teardown

## Naming Conventions

**Files:**
- React components: PascalCase with `.tsx` extension (e.g., `AlertsSection.tsx`)
- Server modules: camelCase with `.ts` extension (e.g., `senders.ts`, `password.ts`)
- Routes: lowercase with brackets for dynamic segments (e.g., `[trpc]`, `[...all]`)
- Schema files: descriptive plural nouns (e.g., `alerts.ts`, `notifications.ts`)
- Email templates: descriptive with `-email.tsx` suffix (e.g., `magic-link-email.tsx`)

**Directories:**
- Route-based: follow app router convention with `page.tsx` and `layout.tsx`
- Feature-based: `_components` for private components grouped by feature
- Layer-based: `server`, `components`, `emails`, `styles` by responsibility
- Schema: `schema` subdirectory of `db`
- Utility: `utils` for shared helper modules

**Functions:**
- Procedures: verb phrases like `create`, `list`, `get`, `delete`, `send`
- Mutations: start with action verbs (create, update, delete, send)
- Queries: start with get or list
- Utilities: verb-noun like `sendEmail`, `requireOrgMember`, `cn`

**Variables:**
- React state: prefixed with setter pattern (state, setState)
- Queries: suffixed with `Query` (e.g., `alertsQuery`)
- Mutations: suffixed with `Mutation` (e.g., `createAlert`)
- Org-scoped: include `organizationId` or `orgId` explicitly

**Types:**
- Inferred types: use `RouterInputs`, `RouterOutputs` from tRPC
- Schema types: exported from `better-auth` schema modules
- Props interfaces: suffixed with `Props` (e.g., `AlertsSectionProps`)
- Enums: use Zod `.enum()` at runtime (no TypeScript enums)

## Where to Add New Code

**New Feature (Alert Types, Delivery Channels):**
- Primary code: `src/server/api/routers/` for new procedures or extend existing router
- Database: Add schema to `src/server/db/schema/` if new table needed
- Validation: Define Zod schemas in router file
- Tests: Create in `e2e/tests/` with Playwright

**New Component/Module:**
- UI Components: `src/components/` (button, card, etc.) or `src/app/_components/` if dashboard-specific
- Server utility: `src/server/` with appropriate subdirectory (notifications, utils, etc.)
- Email template: `src/emails/` following `{name}-email.tsx` pattern
- Hooks: `src/hooks/` for React hooks

**Utilities:**
- Shared helpers: `src/lib/utils.ts` for general utilities like `cn()`
- Password operations: `src/server/utils/password.ts`
- Subscription logic: `src/server/api/utils/subscription-helpers.ts`
- API utilities: Functions used by multiple routers in `src/server/api/utils/`

**New Database Table:**
1. Create schema file in `src/server/db/schema/{feature}.ts`
2. Export from `src/server/db/index.ts` in schema object
3. Run `pnpm db:generate` to create migration
4. Define Drizzle relations in same schema file
5. Create router in `src/server/api/routers/` for CRUD operations

**New API Endpoint:**
1. Create procedure in `src/server/api/routers/{feature}.ts`
2. Add to `appRouter` in `src/server/api/root.ts`
3. Call from client using `api.{router}.{procedure}.useQuery()` or `.useMutation()`
4. Add input validation with Zod schema

**New Email Template:**
1. Create component in `src/emails/{template}-email.tsx`
2. Export function accepting props
3. Call from Better Auth hooks or notification senders
4. Use `BaseEmail` component from `src/emails/components/`

## Special Directories

**src/app/api:**
- Purpose: Next.js route handlers
- Generated: No
- Committed: Yes
- Note: All routes must be `.ts` files; directories don't have `.ts` extension

**src/server/db/schema/better-auth.ts:**
- Purpose: Better Auth generated schema tables (user, account, session, organization, member, subscription)
- Generated: Yes (via `pnpm auth:generate` from `src/server/better-auth/config.ts`)
- Committed: Yes
- Note: Can be regenerated via CLI when auth config changes

**e2e/:**
- Purpose: End-to-end tests using Playwright
- Generated: test-results/, playwright-report/ (ignored)
- Committed: Test files and config only, not results
- Note: Runs against live database in test environment

**.next/**
- Purpose: Next.js build output
- Generated: Yes (via `pnpm build`)
- Committed: No (in .gitignore)

**node_modules/**
- Purpose: Installed dependencies
- Generated: Yes (via `pnpm install`)
- Committed: No (in .gitignore)

---

*Structure analysis: 2026-01-24*
