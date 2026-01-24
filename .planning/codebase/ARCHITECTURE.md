# Architecture

**Analysis Date:** 2026-01-24

## Pattern Overview

**Overall:** Layered monolith with Next.js 16 frontend, tRPC API layer, and multi-tenant organization structure.

**Key Characteristics:**
- Server-side authentication via Better Auth with Stripe billing integration
- Type-safe RPC communication using tRPC with React Query
- MySQL database with Drizzle ORM
- Organization-scoped multi-tenant data isolation
- Subscription-gated feature access for write operations
- Multiple notification channels (email, web push, Slack, webhooks)
- Progressive web app capabilities with Serwist service worker

## Layers

**Presentation (Client):**
- Purpose: React 19 user interface with server-side rendering
- Location: `src/app/` and `src/components/`
- Contains: Page components, client components, UI component library
- Depends on: tRPC API, Better Auth client, React Query, Radix UI
- Used by: Browser clients

**API (tRPC Router):**
- Purpose: Type-safe RPC endpoints connecting frontend to business logic
- Location: `src/server/api/routers/` and `src/app/api/trpc/`
- Contains: Three main routers (alert, target, delivery) with Zod input validation
- Depends on: Database layer, authentication context, notification senders
- Used by: Frontend client components via tRPC hooks

**Business Logic (Server):**
- Purpose: Core domain logic for alerts, notification targets, and deliveries
- Location: Routers in `src/server/api/routers/`
- Contains: Alert CRUD, target management, delivery orchestration with multi-channel support
- Depends on: Database, authentication, notification system
- Used by: tRPC procedures

**Authentication (Better Auth):**
- Purpose: User identity management, multi-tenant organization support, Stripe billing
- Location: `src/server/better-auth/`
- Contains: Configuration with email/password, magic links, organization plugin, Stripe subscription plugin
- Depends on: Database, email notification system
- Used by: All protected endpoints via middleware

**Data Access (Drizzle ORM):**
- Purpose: Typed database access with schema validation
- Location: `src/server/db/` with schema in `src/server/db/schema/`
- Contains: MySQL connection pooling, three domain schemas (alerts, notifications, better-auth)
- Depends on: MySQL database
- Used by: All server-side code needing data access

**Notifications (Email, Web Push, Webhooks):**
- Purpose: Delivery of alerts through multiple channels
- Location: `src/server/notifications/senders.ts`
- Contains: Email via Nodemailer, web push via web-push library, HTTP webhooks for Slack/generic
- Depends on: Environment config, SMTP, VAPID keys
- Used by: Delivery router and authentication hooks

## Data Flow

**User Authentication:**

1. User submits email/password or requests magic link via `src/app/auth/page.tsx`
2. Better Auth processes request at `src/app/api/auth/[...all]/route.ts`
3. Better Auth verifies credentials and creates session in database
4. Better Auth sends verification or password reset email via `src/server/notifications/senders.ts`
5. User receives email and completes auth flow
6. Session cookie set, user redirected to dashboard

**Alert Creation and Delivery:**

1. Authenticated user creates alert via `src/app/_components/alerts-section.tsx`
2. Client calls `api.alert.create` mutation (tRPC)
3. Request reaches `src/app/api/trpc/[trpc]/route.ts` → `src/server/api/root.ts` → `src/server/api/routers/alert.ts`
4. `orgGuardWithSubscription` middleware validates user membership and active subscription
5. Alert inserted into `alerts` table with `organizationId` scoping
6. User selects alert and calls `api.delivery.send` mutation
7. `src/server/api/routers/delivery.ts::send` retrieves alert and all enabled notification targets
8. For each target, sends via appropriate channel (email, web push, Slack, webhook)
9. Records delivery status in `alertDeliveries` table (sent/failed with error message)
10. Dashboard updates via React Query refetch showing delivery history

**Organization and Subscription Management:**

1. User creates new organization via Better Auth organization plugin
2. Organization created in database via `src/server/better-auth/config.ts`
3. Hooks validate user has permission (first org always allowed, additional orgs require active subscription)
4. User starts trial via Stripe integration
5. `onTrialStart` hook sends welcome email via `src/server/notifications/senders.ts`
6. User can now create alerts/targets, limited by subscription status
7. `orgGuardWithSubscription` middleware blocks write operations if subscription not active/trialing

**State Management:**

- **Session state:** Better Auth manages user session in HTTP cookie, available via `getSession()` server function
- **Application state:** React Query caches API responses, invalidated on mutations
- **Organization context:** Client-side via Better Auth organization client, passed as input to all tRPC procedures
- **UI state:** Component-level useState hooks (alert form state, selected alert, etc.)

## Key Abstractions

**orgGuard (Middleware):**
- Purpose: Base authorization that enforces organization membership
- Examples: `src/server/api/routers/org-guard.ts`
- Pattern: Procedure middleware that validates user is member of organization, throws UNAUTHORIZED/FORBIDDEN
- Used by: All org-scoped queries and mutations

**orgGuardWithSubscription (Extended Middleware):**
- Purpose: Write operation protection enforcing active subscription
- Examples: `src/server/api/routers/org-guard.ts`
- Pattern: Extends orgGuard with subscription status check (active or trialing)
- Used by: Alert creation, target creation/deletion, alert delivery operations

**Notification Sender Functions:**
- Purpose: Abstraction over multiple notification channels with consistent interface
- Examples: `sendEmailTemplate`, `sendWebPush`, `sendSlackWebhook`, `sendGenericWebhook` in `src/server/notifications/senders.ts`
- Pattern: Async functions accepting payload, handling transport-specific logic (SMTP, VAPID, HTTP)

**Zod Validation Schemas:**
- Purpose: Runtime input validation with type inference
- Examples: `alertSeveritySchema`, `targetConfigSchema` (discriminated union for 4 target types)
- Pattern: Discriminated unions for type-safe multi-variant configs (email vs webpush vs slack)

**Email Templates (React Email):**
- Purpose: Component-based email templates with JSX syntax
- Examples: `src/emails/magic-link-email.tsx`, `src/emails/alert-delivery-email.tsx`, `src/emails/trial-started-email.tsx`
- Pattern: React components rendering email structure, rendered to HTML/plaintext via `@react-email/components`

## Entry Points

**Web Application:**
- Location: `src/app/page.tsx`
- Triggers: User navigates to base URL
- Responsibilities: Server-side auth check, redirect unauthenticated users to `/auth`, render dashboard

**Authentication:**
- Location: `src/app/auth/page.tsx`
- Triggers: Unauthenticated user visits app
- Responsibilities: Display login/register form via `src/app/auth/_components/auth-form.tsx`, handle form submission to Better Auth

**tRPC HTTP Endpoint:**
- Location: `src/app/api/trpc/[trpc]/route.ts`
- Triggers: Client-side tRPC hooks make HTTP requests to `/api/trpc`
- Responsibilities: Route requests to tRPC handler, extract session from headers, return typed JSON responses

**Authentication API:**
- Location: `src/app/api/auth/[...all]/route.ts`
- Triggers: Better Auth library routes all auth endpoints (signin, signup, verify-email, reset-password, etc.)
- Responsibilities: Delegate to `auth.handler()` from Better Auth config

**Stripe Webhook:**
- Location: `src/app/api/stripe/webhook/route.ts`
- Triggers: Stripe sends webhook for subscription events
- Responsibilities: Verify webhook signature, sync subscription status to database

**Service Worker:**
- Location: `src/app/serwist/[path]/route.ts` and `src/app/sw.ts`
- Triggers: Browser requests service worker files
- Responsibilities: Provide PWA capabilities, offline support

## Error Handling

**Strategy:** Layered error handling with type-safe error codes from tRPC and Zod validation

**Patterns:**

- **tRPC Procedures:** Use `TRPCError` with specific codes (`UNAUTHORIZED`, `FORBIDDEN`, `INTERNAL_SERVER_ERROR`) for client-readable errors
- **Validation:** Zod schema validation at procedure input, errors caught by tRPC `errorFormatter` which extracts `zodError` with field-level details
- **Database:** Drizzle throws on constraint violations, caught and wrapped as tRPC errors
- **Notifications:** Try-catch in delivery loop, failure recorded in `alertDeliveries` table with error message, UX toast notification via Sonner
- **Client:** React Query `onError` callbacks trigger toast notifications, component-level error boundaries for fallback UI

## Cross-Cutting Concerns

**Logging:** Console logs for tRPC timing middleware (`[TRPC] ${path} took ${ms}ms`), Better Auth lifecycle events logged via `console.log()`

**Validation:**
- Input: Zod schemas at procedure boundaries enforce type safety and custom validation rules
- Domain: orgGuard middleware validates organization membership before every request
- Subscription: orgGuardWithSubscription validates trial/active status for write operations

**Authentication:**
- Better Auth session middleware in tRPC context creation checks headers for valid session
- Protected procedures use `protectedProcedure` ensuring `ctx.session.user` is non-null
- Organization context passed as input to procedures, validated against user membership

**Authorization:**
- Organization scoping: All data queries include `organizationId` equality check
- Subscription enforcement: Write operations require active/trialing subscription via middleware
- Membership: orgGuard ensures user is member of target organization

---

*Architecture analysis: 2026-01-24*
