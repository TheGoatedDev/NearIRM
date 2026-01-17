# NEAR IRM (Incident Response Management)

A modern, multi-tenant incident response management system with real-time alerting and multi-channel notification delivery.

---

## Features

🎯 **Multi-Tenant Architecture**
- Organization-based data isolation
- Secure authentication with magic links
- Role-based access control

🚨 **Incident Management**
- Create and manage alerts with severity levels (low, medium, high, critical)
- Track alert lifecycle and delivery status
- Organization-scoped alert history

📣 **Multi-Channel Notifications**
- Email (SMTP)
- Web Push notifications
- Slack webhooks
- Custom webhooks
- Delivery tracking and retry logic

💳 **Subscription Billing**
- Stripe integration via Better Auth
- Organization-based subscriptions
- Multiple pricing tiers (Free, Pro, Enterprise)
- Self-service billing portal

🛠️ **Modern Tech Stack**
- Type-safe end-to-end with tRPC
- React Server Components (Next.js 16 App Router)
- Beautiful UI with Shadcn UI + Tailwind CSS v4
- MySQL with Drizzle ORM

---

## Quick Start

### Prerequisites

- Node.js 18+ (20+ recommended)
- pnpm 10+
- MySQL 8+

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd near-irm
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and configure:

| Variable | Purpose | Where to Get |
|----------|---------|--------------|
| `DATABASE_URL` | MySQL connection string | Your MySQL server |
| `BETTER_AUTH_SECRET` | Auth encryption key | Generate: `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | App URL | `http://localhost:3000` (dev) |
| `SMTP_HOST` | Email server | Your SMTP provider |
| `SMTP_PORT` | Email server port | Usually `587` or `465` |
| `SMTP_USER` | Email username | Your SMTP provider |
| `SMTP_PASS` | Email password | Your SMTP provider |
| `SMTP_FROM` | Sender email | `alerts@yourdomain.com` |
| `STRIPE_SECRET_KEY` | Stripe API key | Stripe Dashboard > API Keys |
| `STRIPE_WEBHOOK_SECRET` | Webhook verification | Stripe CLI or Dashboard |
| `WEB_PUSH_SUBJECT` | Web push contact | `mailto:you@example.com` |
| `WEB_PUSH_PUBLIC_KEY` | VAPID public key | Generate with `web-push generate-vapid-keys` |
| `WEB_PUSH_PRIVATE_KEY` | VAPID private key | Generate with `web-push generate-vapid-keys` |

4. Generate database tables:
```bash
pnpm db:push
```

5. Start development server:
```bash
pnpm dev
```

Visit `http://localhost:3000` to see the app.

---

## Project Structure

```
near-irm/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── _components/          # Page-level components
│   │   ├── api/                  # API routes
│   │   │   ├── auth/             # Better Auth endpoints
│   │   │   ├── stripe/           # Stripe webhook handler
│   │   │   └── trpc/             # tRPC endpoint
│   │   ├── auth/                 # Authentication pages
│   │   └── page.tsx              # Dashboard
│   ├── components/               # Reusable components
│   │   ├── ui/                   # Shadcn UI components
│   │   └── billing/              # Subscription UI
│   ├── server/
│   │   ├── api/
│   │   │   ├── routers/          # tRPC routers
│   │   │   │   ├── alert.ts      # Alert management
│   │   │   │   ├── target.ts     # Notification targets
│   │   │   │   ├── delivery.ts   # Delivery tracking
│   │   │   │   └── org-guard.ts  # Auth middleware
│   │   │   ├── trpc.ts           # tRPC setup
│   │   │   └── root.ts           # Router composition
│   │   ├── better-auth/          # Authentication
│   │   │   ├── config.ts         # Better Auth config
│   │   │   ├── client.ts         # Client-side auth
│   │   │   └── server.ts         # Server-side auth
│   │   ├── db/
│   │   │   ├── schema/           # Drizzle schemas
│   │   │   │   ├── alerts.ts     # Alert tables
│   │   │   │   ├── notifications.ts  # Notification targets & deliveries
│   │   │   │   └── better-auth.ts    # Auth tables (auto-generated)
│   │   │   └── index.ts          # Database client
│   │   └── notifications/
│   │       └── senders.ts        # Notification delivery logic
│   ├── trpc/                     # tRPC client setup
│   └── env.js                    # Environment validation
├── AI_NOTES/                     # Project knowledge base
│   ├── MASTER_INDEX.md           # Central hub
│   ├── BACKEND.md                # Backend architecture
│   ├── DATABASE.md               # Database design
│   ├── UI.md                     # UI framework
│   ├── DECISIONS_LOG.md          # Architectural decisions
│   ├── LEARNINGS.md              # Insights & discoveries
│   ├── QUESTIONS.md              # Open/resolved questions
│   └── QUICK_REFERENCE.md        # Common commands
└── package.json
```

---

## Core Concepts

### Organizations

Multi-tenant isolation is achieved through organizations:
- Every user belongs to one or more organizations
- All data is scoped to organizations
- Users can switch between organizations
- Subscriptions are per-organization

### Alerts

Incidents that need to be communicated:
- **Severity levels**: low, medium, high, critical
- **Organization scoped**: Only visible to members
- **Tracked delivery**: See which notifications succeeded/failed

### Notification Targets

Channels where alerts are delivered:
- **Email**: Send via any SMTP provider
- **Web Push**: Browser notifications
- **Slack**: Webhook integration
- **Custom Webhooks**: HTTP POST to any endpoint

Each target can be enabled/disabled independently.

### Deliveries

Tracks notification attempts:
- **Status**: pending, sent, or failed
- **Error tracking**: Stores failure reasons
- **Retry support**: Re-attempt failed deliveries

---

## Development

### Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start dev server (with Turbopack) |
| `pnpm build` | Build for production |
| `pnpm start` | Start production server |
| `pnpm preview` | Build and start (preview mode) |
| `pnpm typecheck` | Run TypeScript checks |
| `pnpm check` | Lint with Biome |
| `pnpm check:write` | Lint and auto-fix |
| `pnpm db:generate` | Generate migrations |
| `pnpm db:migrate` | Run migrations |
| `pnpm db:push` | Push schema to database |
| `pnpm db:studio` | Open Drizzle Studio |
| `pnpm auth:generate` | Regenerate Better Auth schema |

### Database Workflow

1. **Modify schema** in `src/server/db/schema/*.ts`
2. **Push changes**:
   ```bash
   pnpm db:push
   ```
3. For production, generate migrations:
   ```bash
   pnpm db:generate
   pnpm db:migrate
   ```

### Adding a New Router

1. Create router file: `src/server/api/routers/my-feature.ts`
2. Use `orgGuard` middleware for organization scoping
3. Define procedures with Zod input validation
4. Export router and add to `src/server/api/root.ts`

Example:

```typescript
import { router } from "../trpc";
import { orgGuard } from "./org-guard";
import { z } from "zod";

export const myRouter = router({
  list: orgGuard.query(async ({ input, ctx }) => {
    return ctx.db.query.myTable.findMany({
      where: eq(myTable.organizationId, input.organizationId)
    });
  }),
});
```

### Adding a Shadcn UI Component

```bash
pnpm dlx shadcn@latest add <component-name>
```

Components are installed to `src/components/ui/`.

---

## Stripe Setup

### Local Development

1. Get test API keys from [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys)
2. Add to `.env`:
   ```env
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```
3. Install Stripe CLI:
   ```bash
   brew install stripe/stripe-cli/stripe
   ```
4. Forward webhooks to local server:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
5. Copy webhook secret from CLI output to `.env`:
   ```env
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

### Configure Products

1. Go to Stripe Dashboard > Products
2. Create products with prices:
   - Pro Monthly: `$29/month`
   - Pro Annual: `$290/year`
   - Enterprise: `$99/month`
3. Copy price IDs (e.g., `price_1234...`)
4. Update in `src/server/better-auth/config.ts`:
   ```typescript
   plans: [
     { name: "pro", priceId: "price_..." },
     { name: "pro-annual", priceId: "price_..." },
     { name: "enterprise", priceId: "price_..." },
   ]
   ```

---

## Deployment

### Environment Setup

Set all environment variables in your hosting platform.

**Critical for production:**
- Use strong `BETTER_AUTH_SECRET` (32+ characters)
- Set correct `BETTER_AUTH_URL` (your production domain)
- Use production Stripe keys
- Configure webhook secret from Stripe Dashboard

### Database

Recommended: PlanetScale, Railway, or any MySQL-compatible host.

Run migrations on first deploy:
```bash
pnpm db:migrate
```

### Stripe Webhooks

1. Go to Stripe Dashboard > Webhooks
2. Add endpoint: `https://yourdomain.com/api/stripe/webhook`
3. Select events:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `checkout.session.completed`
   - `invoice.paid`
   - `invoice.payment_failed`
4. Copy signing secret to `STRIPE_WEBHOOK_SECRET`

### Vercel (Recommended)

```bash
pnpm build
vercel deploy
```

Environment variables can be set in Vercel dashboard.

---

## Tech Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **React**: 19.2
- **Styling**: Tailwind CSS v4
- **UI Components**: Shadcn UI (Radix primitives)
- **Icons**: Lucide React
- **Fonts**: Poppins (via next/font)

### Backend
- **API**: tRPC 11
- **Auth**: Better Auth (magic link, organization plugin, Stripe plugin)
- **Database**: MySQL with Drizzle ORM
- **Notifications**: Nodemailer (email), web-push, webhooks
- **Payments**: Stripe (via @better-auth/stripe)

### Developer Experience
- **Package Manager**: pnpm
- **Linter**: Biome
- **Type Safety**: TypeScript 5.9
- **Schema Validation**: Zod
- **State Management**: TanStack React Query
- **Build Tool**: Turbopack (Next.js)

---

## Architecture

### Authentication Flow

```
User enters email
    ↓
Magic link sent via SMTP
    ↓
User clicks link
    ↓
Session created (Better Auth)
    ↓
Redirect to dashboard
```

### Alert Flow

```
User creates alert
    ↓
Alert saved to database
    ↓
Query enabled notification targets
    ↓
Create delivery records (pending)
    ↓
Attempt delivery to each target
    ↓
Update delivery status (sent/failed)
```

### Subscription Flow

```
User upgrades plan
    ↓
Redirect to Stripe Checkout
    ↓
User completes payment
    ↓
Webhook updates subscription in DB
    ↓
Organization has new plan features
```

---

## Testing

### E2E Testing with Playwright

The project uses Playwright for end-to-end testing with Testcontainers for database isolation.

#### Prerequisites

- **Docker Desktop** must be running (required by Testcontainers)
- Development server must be running on `http://localhost:3000`

#### Running Tests

```bash
# Run all E2E tests
pnpm test:e2e

# Run tests with UI mode (interactive)
pnpm test:e2e:ui

# Run tests in headed mode (see browser)
pnpm test:e2e:headed

# Debug tests
pnpm test:e2e:debug

# View last test report
pnpm test:e2e:report
```

#### How It Works

1. **Testcontainers** starts a fresh MySQL 8.0 container
2. **Migrations** run automatically against the container
3. **Test user** and organization created with authentication state
4. **Tests execute** in parallel against the container database
5. **Container stops** and is destroyed after tests complete

**Key Benefits:**
- Fresh database for every test run
- No manual database setup required
- True test isolation
- Safe parallel execution
- Automatic cleanup

#### Test Structure

```
e2e/
├── fixtures/          # Custom test helpers
├── setup/             # Global setup/teardown
├── tests/             # Test files
│   ├── auth.spec.ts
│   ├── dashboard.spec.ts
│   └── billing.spec.ts
└── utils/             # Database and test data utilities
```

#### Writing Tests

Tests use Playwright's test framework with custom fixtures:

```typescript
import { test, expect } from "../fixtures/test-helpers";

test("should load dashboard", async ({ page }) => {
  await page.goto("/");
  // Test authenticated user can access dashboard
  await expect(page).not.toHaveURL(/\/auth/);
});
```

#### CI/CD

Tests run automatically on GitHub Actions for:
- Pushes to `main` branch
- Pull requests

See [`.github/workflows/playwright.yml`](./.github/workflows/playwright.yml) for configuration.

---

## Security

- **Organization Scoping**: `orgGuard` middleware validates access
- **Input Validation**: Zod schemas on all API inputs
- **SQL Injection**: Drizzle ORM parameterizes queries
- **Authentication**: Secure session management via Better Auth
- **CSRF Protection**: Built into Better Auth
- **Webhook Verification**: Stripe signature validation
- **Environment Secrets**: Validated at build time, never exposed to client

---

## Contributing

This is a personal project, but improvements are welcome:

1. Fork the repository
2. Create a feature branch
3. Make changes with tests (if applicable)
4. Run `pnpm check` and `pnpm typecheck`
5. Submit a pull request

---

## Documentation

Comprehensive internal documentation is maintained in the `AI_NOTES/` directory:

- **[MASTER_INDEX.md](./AI_NOTES/MASTER_INDEX.md)**: Central knowledge hub
- **[BACKEND.md](./AI_NOTES/BACKEND.md)**: Backend architecture deep-dive
- **[DATABASE.md](./AI_NOTES/DATABASE.md)**: Schema design and relationships
- **[UI.md](./AI_NOTES/UI.md)**: UI framework and design system
- **[DECISIONS_LOG.md](./AI_NOTES/DECISIONS_LOG.md)**: Why we made certain choices
- **[QUICK_REFERENCE.md](./AI_NOTES/QUICK_REFERENCE.md)**: Common commands and patterns

These docs follow the AI_NOTES system for persistent knowledge across development sessions.

---

## License

MIT (or specify your license)

---

## Support

For issues or questions:
- Check the [AI_NOTES documentation](./AI_NOTES/)
- Open an issue on GitHub
- Review the [Quick Reference](./AI_NOTES/QUICK_REFERENCE.md) for common solutions