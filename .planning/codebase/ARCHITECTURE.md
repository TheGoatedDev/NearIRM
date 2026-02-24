# Architecture

**Analysis Date:** 2026-02-24

## Pattern Overview

**Overall:** Multi-tenant incident response platform using T3 stack (Next.js App Router + tRPC + Prisma) with asynchronous event-driven alert processing via BullMQ job queues.

**Key Characteristics:**
- Full-stack TypeScript with strict type safety
- Server-driven tRPC API with three authorization levels (public, protected, org-scoped)
- Webhook-driven alert ingestion with asynchronous processing pipeline
- Multi-tenancy enforced at database and API layers with `organizationId` scoping
- Queue-based job processing for notifications, escalations, and auto-resolution
- React Server Components for dashboard with client-side interactivity via React Query

## Layers

**Presentation Layer (Client):**
- Purpose: User interfaces for dashboard and public pages
- Location: `src/app/(dashboard)/*` and `src/app/(public)/*`
- Contains: Next.js App Router pages, layouts, and client components
- Depends on: tRPC React hooks (`@/trpc/react`), shadcn UI components, Tailwind CSS
- Used by: End users through browser

**API Layer:**
- Purpose: Expose all backend operations through tRPC procedures with authorization
- Location: `src/server/api/`
- Contains: tRPC routers (9 domain routers), procedure definitions, and org-guard middleware
- Depends on: Database layer, Better Auth, business logic
- Used by: Client via tRPC HTTP transport or server-side RSC caller

**Business Logic Layer:**
- Purpose: Core domain logic for alerts, escalation, policies, scheduling, notifications
- Location: `src/server/alerts/`, `src/lib/policies/`, `src/lib/schedules/`, `src/lib/notifications/`
- Contains: Alert processing (normalize, deduplicate, fingerprint), escalation matching, policy evaluation, schedule resolution
- Depends on: Database layer, logger, schemas
- Used by: API layer, queue workers

**Queue/Worker Layer:**
- Purpose: Async job processing for alerts, escalations, notifications, and resolution
- Location: `src/server/queue/` and `src/server/alerts/worker.ts`
- Contains: BullMQ queue definitions, worker implementations, retry logic
- Depends on: Redis, database, notification senders, business logic
- Used by: Alert ingestion webhook, escalation triggers, scheduled jobs

**Notification Layer:**
- Purpose: Multi-channel message delivery (email, push, Slack, webhook, WhatsApp)
- Location: `src/server/notifications/`
- Contains: Channel-specific senders, delivery tracking, acknowledgment tokens
- Depends on: Database, SMTP, web-push APIs, webhooks
- Used by: Queue workers and direct triggering from alert processing

**Data Layer:**
- Purpose: Database abstraction and persistence
- Location: `src/server/db/` with schema in `prisma/schema.prisma`
- Contains: Prisma Client with auto-ID extension, schema definition, migrations
- Depends on: MySQL/MariaDB, Prisma ORM
- Used by: All other layers

**Authentication & Authorization:**
- Purpose: Session management, user identity, organization membership validation
- Location: `src/server/better-auth/`
- Contains: Better Auth configuration, email templates, password hashing, Polar billing integration
- Depends on: Prisma, Redis (session cache), email sender, Polar API
- Used by: All protected routes and API procedures

## Data Flow

**Alert Ingestion Pipeline:**

1. External system (Grafana, Signoz, generic webhook) → `POST /api/alerts`
2. Webhook handler validates payload and enqueues to `alertIngestionQueue` (BullMQ)
3. Worker processes alert: normalizes, deduplicates (within dedup window), fingerprints
4. Alert is created in database with status `triggered` or `escalated`
5. Policy matching determines escalation rules
6. Escalation job is enqueued to `escalationQueue` with calculated delay
7. Escalation worker finds on-call target from schedule
8. Notification job is enqueued for each notification channel
9. Notification worker sends via appropriate channel (email, Slack, etc.) and tracks delivery

**Acknowledgment & Resolution:**

1. User clicks acknowledgment link in notification (embed acknowledgment token)
2. Deep link → `POST /api/alerts/{alertId}/acknowledge?token={token}`
3. Token validated, alert marked as `acknowledged`
4. Auto-resolution timer canceled (if configured)
5. If no escalation configured, alert resolved automatically after ack timeout

**Subscription Lifecycle:**

1. User initiates billing intent via Polar checkout
2. Polar webhook received at `/api/webhooks/polar`
3. Subscription status synced to database
4. `orgGuardWithSubscription` middleware enforces active subscription on writes
5. On trial expiry or cancellation, organization loses write access until renewal

**State Management:**

- **Session State**: Cached in Redis via Better Auth, validated on request
- **Alert State**: Transactional updates in Prisma (triggered → acknowledged → resolved)
- **Job State**: BullMQ tracks job lifecycle with exponential backoff retries
- **Notification Delivery**: Tracked as `NotificationDelivery` records with channel-specific IDs

## Key Abstractions

**tRPC Procedure (Authorization):**
- Purpose: Encapsulate authorization and context for API operations
- Examples: `publicProcedure`, `protectedProcedure`, `orgGuard`, `orgGuardWithSubscription`, `orgOwnerGuard`
- Pattern: Middleware stack that validates conditions and passes context down the procedure chain (see `src/server/api/trpc.ts` and `src/server/api/routers/org-guard.ts`)

**Routers (Domain Operations):**
- Purpose: Group related API procedures by domain
- Examples: `alertRouter`, `policiesRouter`, `schedulesRouter`, `teamsRouter`, `integrationsRouter`
- Pattern: Each router exports procedures for CRUD + domain-specific actions, composed into `appRouter` in `src/server/api/root.ts`

**Alert Fingerprinting:**
- Purpose: Group recurring alerts with same root cause (deduplication)
- Location: `src/server/alerts/fingerprint.ts` and `src/lib/policies/fingerprint.ts`
- Pattern: Hash payload fields (labels, source, group) to compute incident key

**Notification Targeting:**
- Purpose: Resolve user + schedule + notification preference → concrete delivery channel
- Examples: Email address, Slack webhook, push subscription, WhatsApp number
- Pattern: Query schedule for on-call, validate notification preferences, resolve target destination

**Policy Evaluation:**
- Purpose: Match alert to escalation policy and return escalation steps
- Location: `src/lib/policies/`
- Pattern: Find policy by integration/alert matcher, evaluate conditions, return step sequence

## Entry Points

**HTTP Webhook (Alert Ingestion):**
- Location: `src/app/api/alerts/route.ts`
- Triggers: External system POST with alert payload
- Responsibilities: Validate API key, enqueue to BullMQ, return 202 Accepted

**tRPC Handler:**
- Location: `src/app/api/trpc/[trpc]/route.ts`
- Triggers: Client-side tRPC calls via HTTP
- Responsibilities: Route to appropriate tRPC procedure, handle auth, return response

**Better Auth Endpoints:**
- Location: `src/app/api/auth/[...auth]`
- Triggers: Login, signup, logout, session validation
- Responsibilities: Create/validate sessions, send magic links, sync billing

**Next.js Pages (Dashboard):**
- Location: `src/app/(dashboard)/organizations/[id]/*`
- Triggers: Authenticated user navigation
- Responsibilities: Render protected UI, hydrate with tRPC data

**Public Pages:**
- Location: `src/app/(public)/*`
- Triggers: Anyone can access
- Responsibilities: Marketing, pricing, contact pages, login

**Worker Process:**
- Location: `scripts/start-worker.ts` (runs BullMQ workers)
- Triggers: Long-running background process
- Responsibilities: Process alert, escalation, notification, and resolution jobs

## Error Handling

**Strategy:** Layered error handling with retry logic at queue level and circuit-breaker patterns at notification level.

**Patterns:**

- **tRPC Errors**: Throw `TRPCError` with appropriate codes (UNAUTHORIZED, FORBIDDEN, BAD_REQUEST, INTERNAL_SERVER_ERROR). Zod validation errors are parsed and returned in response `data.zodError` field.
- **Queue Retries**: BullMQ exponential backoff (attempts and delays configurable per queue). Failed jobs retained for debugging.
- **Alert Processing**: Errors logged but don't block pipeline; alerts stored with error state.
- **Notification Delivery**: Each channel has try/catch; delivery record created regardless of success/failure for observability.
- **Database Transactions**: Prisma `$transaction()` used for multi-step atomic operations (e.g., creating alert + audit log).

## Cross-Cutting Concerns

**Logging:** Pino logger with structured JSON format. Middleware logs tRPC procedure execution time. Workers log job processing with job ID context.

**Validation:** Zod schemas at API boundaries and database layer. Auto-generated Zod schemas in `src/lib/schemas/generated/` from Prisma schema via prisma-zod-generator. Manual schemas for integrations and settings in `src/lib/schemas/`.

**Authentication:** Better Auth session validation in middleware (checks cookie) and procedures (checks `ctx.session`). Sessions cached in Redis. Org membership validated via `orgGuard` middleware before any org-scoped operation.

**Multi-tenancy:** Every query/mutation scoped by `organizationId` at database level via Prisma where clauses. `orgGuard` middleware enforces membership check before accepting organizationId input.

**Subscription Enforcement:** `orgGuardWithSubscription` checks Polar subscription status before write operations. Bypass available via `BYPASS_SUBSCRIPTION_CHECK` env var for development.

**Observability:** OpenTelemetry instrumentation (optional via OTEL_EXPORTER_OTLP_ENDPOINT). Worker jobs wrapped with `withJobSpan()` for tracing.

---

*Architecture analysis: 2026-02-24*
