# External Integrations

**Analysis Date:** 2026-01-24

## APIs & External Services

**Payment Processing:**
- Stripe - Subscription billing and payment collection
  - SDK: `stripe` v20.2.0
  - Auth: `STRIPE_SECRET_KEY` (server), `STRIPE_WEBHOOK_SECRET` (webhook validation)
  - Client: `@better-auth/stripe` v1.4.13 plugin
  - API Version: "2025-12-15.clover"
  - Webhook Handler: `src/app/api/stripe/webhook/route.ts`
  - Features: Customer creation on signup, subscription plans (basic/pro with 30-day trials)
  - Webhook Events Handled:
    - `customer.subscription.trial_will_end` - Sends trial reminder email 3 days before expiry
    - Better Auth integration handles subscription lifecycle (trial start/end/expiry)

**Email/SMTP:**
- SMTP Server (any provider: SendGrid, Mailgun, etc.)
  - SDK: `nodemailer` v7.0.12
  - Connection details: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE`
  - Template rendering: `@react-email/components` v1.0.4
  - Sender function: `src/server/notifications/senders.ts` → `sendEmailTemplate()`

**Notifications:**
- Web Push Notifications (W3C Push API)
  - SDK: `web-push` v3.6.7
  - VAPID Keys: `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_SUBJECT`
  - Client Key: `NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY` (public browser key)
  - Implementation: `src/server/notifications/senders.ts` → `sendWebPush()`

**Webhooks (Outgoing):**
- Slack Webhooks - Alert notification integration
  - Implementation: `src/server/notifications/senders.ts` → `sendSlackWebhook()`
  - Format: Slack message payload (text with bold title and severity)

- Generic Webhooks - Custom integration point
  - Implementation: `src/server/notifications/senders.ts` → `sendGenericWebhook()`
  - Format: JSON payload with title, body, severity, alertId, organizationId

## Data Storage

**Primary Database:**
- MySQL (any version compatible with drizzle-orm)
  - Connection: `DATABASE_URL` (mysql://user:pass@host:port/dbname)
  - Client: `mysql2/promise` v3.16.1
  - ORM: Drizzle ORM v0.45.1
  - Mode: "default" (connection pooling)

**Schema Tables:**
- Authentication (managed by better-auth):
  - user, session, account (OAuth providers)
  - verification (email verification tokens)
  - member (organization membership)
  - organization, organizationInvitation
  - subscription (Stripe subscription tracking)

- Application Data:
  - alerts, alert_rules (IRM alert rules and instances)
  - targets (alert targets/rules)
  - alert_delivery (delivery tracking)
  - push_subscriptions (web push endpoints)
  - webhook_logs (custom webhook audit)

**File Storage:**
- Local filesystem only
  - E2E test reports: `e2e/playwright-report/`
  - Test results: `e2e/test-results/`
  - Auth storage: `e2e/.auth/user.json` (Playwright stored auth state)
  - No cloud storage (S3, GCS, etc.) detected

**Caching:**
- None explicitly configured
- React Query client-side state caching via @tanstack/react-query
- Database connection pooling (development cached in globalThis)

## Authentication & Identity

**Auth Provider:**
- better-auth v1.4.13 (self-hosted)
  - Database Adapter: Drizzle ORM with MySQL
  - ID Generation: CUID2 via `@paralleldrive/cuid2`
  - Session Storage: MySQL via better-auth tables

**Auth Methods Supported:**
- Email/Password
  - Min length: 8 characters
  - Password hashing: Custom via `hash-wasm` (WebAssembly-based)
  - Verification functions: `src/server/utils/password.ts`
  - Requires email verification on signup
  - Password reset flow with email link

- Magic Link
  - Duration: 10 minutes
  - Email sender: React Email templates
  - Signup allowed: Yes

- OAuth Providers
  - Account adapter in place for OAuth (table: account)
  - Specific providers not configured in visible code

**Organizations:**
- Multi-tenancy via better-auth organization plugin
- Roles: owner, member (inferred from schema)
- Owner can create organizations if:
  - First organization: Always allowed
  - Additional organizations: Requires active subscription (active or trialing)

**Stripe Subscription Integration:**
- better-auth/stripe plugin manages:
  - Customer creation on user signup
  - Subscription lifecycle
  - Trial period management (30 days default)
  - Plans: "basic" and "pro" with Stripe price IDs

**Secret Management:**
- Environment variable-based (see `src/env.js`)
- No external secret manager detected (HashiCorp Vault, AWS Secrets Manager, etc.)

## Monitoring & Observability

**Error Tracking:**
- None detected in visible integrations
- Console.log for debugging (see better-auth config hooks)

**Logs:**
- Server-side: console.log throughout application
  - Stripe webhook errors logged in `src/app/api/stripe/webhook/route.ts`
  - Better Auth hooks log organization creation and trial events
- Client-side: React Query requests logged via tRPC
- No external logging service (Datadog, New Relic, etc.) detected

**Monitoring Gaps:**
- No metrics/analytics integration
- No error reporting service
- No structured logging

## CI/CD & Deployment

**Hosting:**
- Not specified in codebase
- Compatible with: Vercel, Render, Railway, any Node.js platform
- Edge runtime: Middleware compatible (Next.js Edge Middleware)

**CI Pipeline:**
- GitHub Actions detected (`.github/workflows/` referenced in Playwright config)
- Playwright E2E tests in CI:
  - MySQL service container
  - MailHog service for SMTP testing
  - Stripe test keys from GitHub secrets
  - Run on pull requests (inferred from `forbidOnly: !!process.env.CI`)

**Environment Configuration:**
- Separate .env files per environment implied:
  - `.env.example` (checked in, contains placeholders)
  - `.env.local` (development, not tracked)
  - Platform secrets for production (GitHub Secrets, Vercel Env Vars, etc.)

**Build System:**
- Next.js `next build` command
- Output: Standalone Node.js server
- Start: `next start` or Vercel deployment

## Environment Configuration

**Required Environment Variables:**

Server-side (required):
- `BETTER_AUTH_SECRET` - Auth token signing key (optional in dev, required in prod)
- `BETTER_AUTH_URL` - Public URL for auth callbacks
- `DATABASE_URL` - MySQL connection string
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `SMTP_SECURE` - Email config
- `WEB_PUSH_PUBLIC_KEY`, `WEB_PUSH_PRIVATE_KEY`, `WEB_PUSH_SUBJECT` - Web Push VAPID keys
- `STRIPE_SECRET_KEY` - Stripe API key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook signing secret
- `NODE_ENV` - Environment (development/test/production)

Client-side (prefixed with NEXT_PUBLIC_):
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Stripe public key
- `NEXT_PUBLIC_WEB_PUSH_PUBLIC_KEY` - Web Push public key

**Validation:**
- Schema validation in `src/env.js` via @t3-oss/env-nextjs
- Empty strings treated as undefined
- Can skip validation with `SKIP_ENV_VALIDATION` (for Docker)

**Secrets Location:**
- Development: `.env.local` file (not tracked in git)
- Production: Platform-specific (Vercel Env Vars, GitHub Secrets, etc.)
- Test: Hardcoded placeholders or CI secrets (see `.env.example`)

## Webhooks & Callbacks

**Incoming Webhooks:**
- Stripe Webhook: `POST /api/stripe/webhook`
  - Signature validation via `stripe.webhooks.constructEvent()`
  - Signature header: `stripe-signature`
  - Handled Events:
    - All Stripe events delegated to better-auth plugin
    - Custom handling: `customer.subscription.trial_will_end` → sends trial reminder email
  - Route file: `src/app/api/stripe/webhook/route.ts`

**Outgoing Webhooks:**
- Slack Webhooks (custom alert integration)
  - Method: POST to webhook URL from database/config
  - Payload: `{text: "*{title}* ({severity})\n{body}"}`
  - Implementation: `src/server/notifications/senders.ts` → `sendSlackWebhook()`

- Generic Webhooks (custom integration point)
  - Method: POST to webhook URL
  - Payload: `{title, body, severity, alertId, organizationId}`
  - Implementation: `src/server/notifications/senders.ts` → `sendGenericWebhook()`

- Email Notifications (SMTP)
  - Method: SMTP protocol (not HTTP webhook)
  - Templates: React Email components in `src/emails/`
  - Triggers: Authentication, subscription lifecycle, alerts

- Web Push Notifications (W3C Push API)
  - Method: Web Push protocol (HTTP/2)
  - Payload: JSON with title, body, alert ID
  - Implementation: `src/server/notifications/senders.ts` → `sendWebPush()`

**Callback URLs:**
- Authentication redirects: Configured via `BETTER_AUTH_URL`
  - Email verification: `/auth/verify-email`
  - Password reset: `/auth/reset-password`
  - Magic link: `/auth/`
- Stripe subscription: Handled via webhook at `/api/stripe/webhook`
- tRPC RPC calls: `/api/trpc/[trpc]` (dynamic route)

## API Communication

**Client-to-Server:**
- tRPC for type-safe RPC calls (`@trpc/react-query` client)
- HTTP JSON over `/api/trpc/[trpc]` dynamic route
- Server-side queries and mutations in `src/server/api/routers/`
- Routers: alert, target, delivery, org-guard (authorization)

**Server-to-Client:**
- Next.js API routes (`src/app/api/**`)
- tRPC responses serialized with superjson
- WebSocket support via tRPC (if enabled)

**External API Calls:**
- Stripe API: Called server-side only via Stripe SDK
- SMTP: Nodemailer for email sending
- Web Push: Direct HTTP/2 POST requests
- Slack/Generic Webhooks: Direct HTTPS requests
- Better Auth API: Called from auth routes via better-auth instance

---

*Integration audit: 2026-01-24*
