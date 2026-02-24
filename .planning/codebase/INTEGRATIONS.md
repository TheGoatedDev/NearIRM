# External Integrations

**Analysis Date:** 2026-02-24

## APIs & External Services

**Email Delivery:**
- SMTP (Nodemailer) - Sends magic links, password resets, email verification, invitations
  - SDK/Client: `nodemailer` 7.0.12
  - Auth: SMTP_USER, SMTP_PASS environment variables
  - Config: `src/server/notifications/senders.ts` (sendEmailSMTP)
  - Supports any SMTP provider (SES, SendGrid, Mailgun, MailHog for dev)

**Web Push Notifications:**
- Web Push (VAPID standard) - Browser push notifications with deep linking
  - SDK/Client: `web-push` 3.6.7
  - Auth: WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY, WEB_PUSH_SUBJECT environment variables
  - Config: `src/server/notifications/senders.ts` (sendWebPush, ensureVapidConfigured)
  - Implementation: `src/lib/schemas/targets.ts` (webpushConfigSchema)

**Slack Integration:**
- Incoming Webhooks - Post alerts to Slack channels
  - Method: HTTP POST to Slack webhook URL
  - Payload: Text with title, severity, body
  - Code: `src/server/notifications/senders.ts` (sendSlackWebhook)
  - Returns: JSON response from Slack

**Discord Integration:**
- Incoming Webhooks - Post rich embeds to Discord channels
  - Method: HTTP POST to Discord webhook URL
  - Payload: Discord embed format with title, description, severity color, fields, footer
  - Code: `src/server/notifications/senders.ts` (sendDiscordEmbed)
  - Features: Severity-based colors (red/amber/blue/green), emoji severity indicators, @here/@everyone mentions for critical/important tiers

**Generic Webhooks:**
- Custom HTTP Webhooks - Send alert JSON to arbitrary endpoints
  - Method: HTTP POST to webhook URL
  - Payload: JSON with title, body, severity, alertId, organizationId
  - Code: `src/server/notifications/senders.ts` (sendGenericWebhook)
  - Use case: Custom integrations, third-party event systems

**WhatsApp Integration (WAHA):**
- WAHA (self-hosted WhatsApp API) - Send alerts via WhatsApp
  - SDK/Client: Custom implementation via fetch
  - Auth: WAHA_API_KEY header (optional), URL-based
  - Config: `src/lib/whatsapp/client.ts`, `src/server/notifications/send.ts`
  - Environment: WAHA_API_URL (optional, enables graceful degradation)
  - API Endpoints:
    - `POST /api/sendText` - Send text message (requires `session`, `chatId`, `text`)
    - `GET /api/sessions/{session}` - Check session status
  - Features: Phone number formatting (removes +, appends @c.us), message ID tracking, error handling

**Spam Protection (Captcha):**
- Cloudflare Turnstile - Contact form CAPTCHA protection (optional)
  - SDK/Client: `@marsidev/react-turnstile` 1.4.1
  - Auth: TURNSTILE_SECRET_KEY (server-side), NEXT_PUBLIC_TURNSTILE_SITE_KEY (client-side)
  - Config: Optional - if not configured, Turnstile is skipped
  - Use case: Spam prevention on public contact forms

**Analytics:**
- Umami (optional, proxy-based) - Privacy-respecting analytics
  - Method: Script rewrite via `next.config.js` rewrites
  - Endpoints: `/stats/script.js` → Umami server, `/stats/api/send` → Umami API
  - Config: UMAMI_BASE_URL (server-only), NEXT_PUBLIC_UMAMI_WEBSITE_ID (client)
  - Setup: Proxied through Next.js to avoid ad-blockers

## Data Storage

**Databases:**

**Primary - MySQL 8 / MariaDB:**
- Connection: DATABASE_URL environment variable
- Client: Prisma ORM (`@prisma/client` 7.4.0)
- Adapter: `@prisma/adapter-mariadb` 7.4.0 (MariaDB native driver)
- Schema: `prisma/schema.prisma`
- Features: Cuid2 primary keys (via `prisma-extension-cuid2`), auto-generated Zod schemas
- Multi-tenant: All domain data scoped by `organizationId`
- Tables (core): User (Better Auth), Session, Account, Verification, Organization (Better Auth plugin), Team, Schedule, NotificationPolicy, Alert, Integration, and delivery/notification tracking

**Job Queue - Redis:**
- Connection: REDIS_HOST (default: localhost:6379), REDIS_PORT, REDIS_PASSWORD (optional)
- Client: ioredis 5.9.2
- Config: `src/server/queue/connection.ts` (separate queue/worker connections)
- BullMQ queues: notification, escalation, resolution (in `src/server/queue/queues.ts`)
- Features: Job retry logic, worker concurrency, persistent job storage
- Health check: Custom PING via `checkRedisHealth()` function

**File Storage:**
- Local filesystem only - No cloud storage (S3, GCS, etc.)
- Use case: Generated email templates, static assets

**Caching:**
- Redis (via ioredis) - BullMQ queue cache, session cache in Better Auth
- TanStack React Query - Client-side cache with tRPC integration (5.90.18)

## Authentication & Identity

**Auth Provider:**
- Better Auth 1.4.13 (self-hosted) - Email/password, magic links, multi-tenancy
- Plugins:
  - `organization` - Multi-org support with teams
  - `magicLink` - Passwordless email link authentication
  - `@polar-sh/better-auth` (Polar checkout & portal plugins)
- Session: Cookie-based with cache (5min TTL), configurable for secure/non-secure
- Implementation: `src/server/better-auth/config.ts`
- Email delivery: Custom sendEmailTemplate integration with Nodemailer
- Password hashing: Custom hash/verify via `src/server/utils/password` (using argon2 or bcrypt backend)

**Authorization Levels (tRPC):**
- `publicProcedure` - No session required
- `protectedProcedure` - Valid session required
- `orgGuard` - Organization membership required
- `orgGuardWithSubscription` - Organization + active Polar subscription
- `orgOwnerGuard` - Organization owner role (for billing)
- Implementation: `src/server/api/routers/org-guard.ts`, `src/server/api/trpc.ts`

## Billing & Payments

**Billing Provider:**
- Polar.sh (`@polar-sh/sdk` 0.42.5) - Subscription management
- Environment:
  - POLAR_ACCESS_TOKEN - API token (required)
  - POLAR_WEBHOOK_SECRET - Webhook signature validation
  - POLAR_PRODUCT_ID_MONTHLY - Monthly subscription product ID
  - POLAR_PRODUCT_ID_YEARLY - Yearly subscription product ID
  - POLAR_SERVER_URL - Override server (optional, for E2E testing with mock)
- Features: Checkout links, organization portal, webhook subscriptions
- Implementation: `src/server/better-auth/config.ts` (checkout, portal plugins)
- Subscription sync: `src/server/api/utils/subscription-helpers.ts` (syncPolarSubscriptionToDb)
- Router: `src/server/api/routers/billing.ts` - List products, get checkout URLs, sync subscriptions
- E2E mock: `e2e/mocks/polar-server.ts` provides mock Polar API for testing
- Bypass: BYPASS_SUBSCRIPTION_CHECK (development/self-hosted deployments only)

## Monitoring & Observability

**Error Tracking:**
- None detected - No Sentry, Rollbar, or similar
- Fallback: Structured logging via pino to stdout

**Logs:**
- Pino 10.3.1 - Structured JSON logging
- Output: stdout (containerized deployment-ready)
- Levels: Debug in development, error-only in production
- Transports: None configured - output only to console/stdout
- Usage: Alert processing, email delivery, queue operations

**Distributed Tracing:**
- OpenTelemetry (optional) - OTLP exporter for SigNoz or similar
  - `@opentelemetry/sdk-node` - Node.js instrumentation
  - `@opentelemetry/auto-instrumentations-node` - Auto-instrument libraries
  - Exporters: OTLP HTTP for traces and logs
  - Environment: OTEL_SERVICE_NAME, OTEL_EXPORTER_OTLP_ENDPOINT, OTEL_EXPORTER_OTLP_BEARER_TOKEN
  - Config: `scripts/worker-otel-preload.ts` (worker process instrumentation)
  - Implementation: `src/server/otel/spans.ts`

## CI/CD & Deployment

**Hosting:**
- Vercel (assumed) or self-hosted Docker containers (standalone output mode)
- Docker image: `output: "standalone"` configured in `next.config.js`

**CI Pipeline:**
- Playwright E2E tests via GitHub Actions (`.github/workflows/playwright.yml`)
- E2E global setup: `e2e/setup/global-setup.ts` (DB migration, seed cleanup, mock servers)
- Mock servers:
  - Polar API mock on `http://localhost:3001` for E2E tests
  - WAHA mock server for WhatsApp testing
  - BullMQ workers started for E2E job processing

**Build Process:**
- Next.js 16.1.3 with Turbopack (dev), Webpack (prod)
- Production build: `pnpm build` → `pnpm start`
- Environment validation: TypeScript at build time via `src/env.js`

## Environment Configuration

**Required env vars:**
- Authentication: BETTER_AUTH_SECRET, BETTER_AUTH_URL
- Database: DATABASE_URL
- Email (SMTP): SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_FROM, SMTP_PORT (default: 587), SMTP_SECURE (default: false)
- Web Push: WEB_PUSH_PUBLIC_KEY, WEB_PUSH_PRIVATE_KEY, WEB_PUSH_SUBJECT
- Billing (Polar): POLAR_ACCESS_TOKEN, POLAR_WEBHOOK_SECRET, POLAR_PRODUCT_ID_MONTHLY, POLAR_PRODUCT_ID_YEARLY
- Redis (Queue): REDIS_HOST (default: localhost), REDIS_PORT (default: 6379)
- Public App: NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY

**Optional env vars:**
- API authentication: API_KEY_SECRET (falls back to BETTER_AUTH_SECRET)
- WhatsApp: WAHA_API_URL, WAHA_API_KEY
- Captcha: TURNSTILE_SECRET_KEY, NEXT_PUBLIC_TURNSTILE_SITE_KEY
- Analytics: UMAMI_BASE_URL, NEXT_PUBLIC_UMAMI_WEBSITE_ID
- Billing bypass: BYPASS_SUBSCRIPTION_CHECK (dev/self-hosted only)
- Notification channels: DISABLED_NOTIFICATION_CHANNELS (comma-separated list)
- OpenTelemetry: OTEL_SERVICE_NAME, OTEL_EXPORTER_OTLP_ENDPOINT, OTEL_EXPORTER_OTLP_BEARER_TOKEN
- Polar override: POLAR_SERVER_URL (for E2E mocking)

**Secrets location:**
- Environment variables file: `.env` (not committed to git)
- Docker: environment section in docker-compose.yml or container env vars
- Vault: Implementation depends on deployment target (Vercel, self-hosted, etc.)

**Build-time validation:**
- Skip via: SKIP_ENV_VALIDATION=true (Docker builds)
- E2E test override: E2E_TEST=true disables Better Auth rate limiting for parallel workers

## Webhooks & Callbacks

**Incoming Webhooks:**

**Alert Ingestion:**
- Endpoint: `src/app/api/alerts/route.ts` (HTTP POST)
- Authentication: API Key header (API_KEY_SECRET env var or BETTER_AUTH_SECRET fallback)
- Payload: Alert JSON (title, body, severity, source, labels, etc.)
- Processing: Webhook → BullMQ notification queue → normalization → deduplication → escalation → multi-channel delivery
- Status tracking: AlertDelivery and NotificationDelivery records

**Other Incoming:**
- `/api/auth/*` - Better Auth endpoints (sign-in, sign-up, password reset, magic link, etc.)
- `/api/health` - Health check endpoint

**Outgoing Webhooks:**

**Polar.sh Webhooks:**
- Payload: Subscription events (checkout.completed, subscription.updated, subscription.canceled)
- Handler: Better Auth Polar plugin via `src/server/better-auth/config.ts`
- Processing: Syncs subscription state to database via `syncPolarSubscriptionToDb`
- Signature validation: POLAR_WEBHOOK_SECRET

**Notification Delivery (Outgoing):**
- Slack: Webhook POST to customer-provided Slack webhook URL
- Discord: Webhook POST to customer-provided Discord webhook URL
- Generic: HTTP POST to customer-provided endpoint
- WhatsApp (WAHA): POST to WAHA_API_URL (self-hosted)
- Email: SMTP POST to configured SMTP server
- Web Push: Push message to client browser (via web-push library)

**Status Callbacks:**
- NotificationDelivery records track: status (pending/sent/failed), provider response ID, timestamp
- AlertDelivery records track: alert delivery attempts, escalation chains
- No external callback to upstream (webhooks are fire-and-forget with retry logic)

---

*Integration audit: 2026-02-24*
