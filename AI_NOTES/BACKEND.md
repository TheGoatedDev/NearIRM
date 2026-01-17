# Backend Architecture

**Last Updated:** 2026-01-16  
**Status:** 🟢 Up-to-date

---

## Overview

The NEAR IRM backend is built on a modern, type-safe stack:

- **API Layer**: tRPC for end-to-end type safety
- **Authentication**: Better Auth with magic link support
- **Database**: MySQL with Drizzle ORM
- **Multi-tenancy**: Organization-based isolation
- **Notifications**: Email (SMTP), Webpush, Slack, Webhook support

---

## Architecture Layers

```
┌─────────────────────────────────────────────┐
│          Client (React/Next.js)              │
│  - React Query hooks (auto-generated)       │
│  - Type-safe API calls                       │
└──────────────────┬──────────────────────────┘
                   │ tRPC
┌──────────────────▼──────────────────────────┐
│          API Layer (tRPC Routers)            │
│  - alert.ts    - delivery.ts                │
│  - target.ts   - org-guard middleware       │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│       Business Logic & Services              │
│  - Better Auth (session/org management)     │
│  - Notification senders (email, push, etc)  │
└──────────────────┬──────────────────────────┘
                   │
┌──────────────────▼──────────────────────────┐
│          Database (Drizzle ORM)              │
│  - Schema: alerts, notifications, auth      │
│  - Type-safe queries and relations          │
└─────────────────────────────────────────────┘
```

---

## tRPC API Structure

### Location

All API routers are in `src/server/api/routers/`

### Core Routers

#### 1. **alert.ts** - Alert Management

**Endpoints:**
- `list` - List alerts for an organization
- `create` - Create new alert
- `update` - Update existing alert
- `delete` - Delete alert

**Features:**
- Organization scoping via `orgGuard` middleware
- Automatic delivery triggering on alert creation
- Severity levels: low, medium, high, critical

**Example Usage:**

```typescript
// Client-side
const { data: alerts } = api.alert.list.useQuery({ 
  organizationId 
});

const createAlert = api.alert.create.useMutation({
  onSuccess: () => {
    // Invalidate queries to refetch
    utils.alert.list.invalidate();
  }
});
```

#### 2. **target.ts** - Notification Target Management

**Endpoints:**
- `list` - List notification targets
- `create` - Create new target (email, webpush, slack, webhook)
- `update` - Update target configuration
- `delete` - Delete target
- `toggle` - Enable/disable target

**Target Types:**
- **email**: Send via SMTP (Resend)
- **webpush**: Browser push notifications
- **slack**: Slack webhook integration
- **webhook**: Custom HTTP webhooks

**Config Schema by Type:**

```typescript
// Email target
{ 
  to: "user@example.com" 
}

// Webpush target
{ 
  subscription: PushSubscription 
}

// Slack target
{ 
  webhookUrl: "https://hooks.slack.com/..." 
}

// Webhook target
{ 
  url: "https://api.example.com/webhook",
  method: "POST",
  headers?: Record<string, string>
}
```

#### 3. **delivery.ts** - Alert Delivery Tracking

**Endpoints:**
- `list` - List deliveries with optional alert filter
- `retry` - Retry failed delivery

**Delivery Status:**
- `pending` - Queued for sending
- `sent` - Successfully delivered
- `failed` - Delivery failed (error stored)

**Features:**
- Tracks delivery attempts to all targets
- Stores error messages for failed deliveries
- Supports retry for failed deliveries

#### 4. **org-guard.ts** - Organization Access Middleware

**Purpose:**  
Ensures users can only access data from organizations they belong to.

**Implementation:**

```typescript
export const orgGuard = publicProcedure
  .input(z.object({ organizationId: z.string() }))
  .use(async ({ input, next, ctx }) => {
    // Verify user is member of organization
    // Return 403 if not authorized
  });
```

**Usage:**

```typescript
router({
  myProtectedEndpoint: orgGuard
    .query(async ({ input, ctx }) => {
      // organizationId is validated and guaranteed
    })
});
```

---

## Better Auth Integration

### Configuration

**Location:** `src/server/better-auth/config.ts`

### Features Enabled

1. **Magic Link Authentication**
   - Email-based passwordless login
   - 10-minute expiry
   - SMTP delivery via Resend
   - Sign-up enabled by default

2. **Organization Plugin**
   - Multi-tenant organization support
   - Active organization tracking
   - User-organization membership

3. **Stripe Plugin**
   - Organization-based subscription billing
   - Multiple pricing tiers (Free, Pro, Pro-Annual, Enterprise)
   - Automatic Stripe customer creation on organization sign-up
   - Webhook handling for subscription events
   - Billing portal access for subscription management

4. **Custom ID Generation**
   - Uses `@paralleldrive/cuid2` for all IDs
   - Ensures consistent 24-character IDs across tables

### Client Usage

**Location:** `src/server/better-auth/client.ts`

```typescript
import { authClient } from "@/server/better-auth/client";

// Get active organization
const { data: activeOrg } = authClient.useActiveOrganization();

// Get session
const { data: session } = authClient.useSession();

// Sign out
await authClient.signOut();

// Upgrade subscription
await authClient.subscription.upgrade({
  plan: "pro",
  customerType: "organization",
  referenceId: organizationId,
  successUrl: "/dashboard?success=true",
  cancelUrl: "/pricing",
});

// Access billing portal
await authClient.subscription.billingPortal({
  customerType: "organization",
  referenceId: organizationId,
  returnUrl: "/settings/billing",
});
```

### Session Type

```typescript
export type Session = typeof auth.$Infer.Session;
```

Provides type-safe session data throughout the application.

---

## Stripe Billing Integration

### Overview

The application uses the `@better-auth/stripe` plugin for organization-based subscription billing. Each organization has its own Stripe customer and can subscribe to different pricing tiers.

### Configuration

**Server:** `src/server/better-auth/config.ts`

```typescript
import { stripe } from "@better-auth/stripe";
import Stripe from "stripe";

const stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-12-15.clover",
});

export const auth = betterAuth({
  // ... other config
  plugins: [
    stripe({
      stripeClient,
      stripeWebhookSecret: env.STRIPE_WEBHOOK_SECRET,
      createCustomerOnSignUp: true,
      subscription: {
        enabled: true,
        customerType: "organization",
        plans: [
          { name: "free", priceId: undefined },
          { name: "pro", priceId: "price_pro_monthly" },
          { name: "pro-annual", priceId: "price_pro_annual" },
          { name: "enterprise", priceId: "price_enterprise_monthly" },
        ],
      },
    }),
  ],
});
```

**Client:** `src/server/better-auth/client.ts`

```typescript
import { stripeClient } from "@better-auth/stripe/client";

export const authClient = createAuthClient({
  plugins: [
    stripeClient({
      subscription: true,
    }),
  ],
});
```

### Webhook Handling

**Location:** `src/app/api/stripe/webhook/route.ts`

Handles Stripe webhook events for subscription updates:
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `checkout.session.completed`
- `invoice.paid`
- `invoice.payment_failed`

```typescript
export async function POST(req: Request) {
  const body = await req.text();
  const signature = (await headers()).get("stripe-signature");

  await auth.api.stripeWebhook({
    body,
    signature,
  });

  return new Response("OK", { status: 200 });
}
```

### Database Tables

The Stripe plugin automatically creates these tables:

**stripeCustomer**
- Links organizations to Stripe customer IDs
- Created automatically on organization sign-up

**subscription**
- Stores subscription details (plan, status, period)
- Updated via webhooks

### Subscription Flow

```
1. User creates organization
   ↓
2. Stripe customer created automatically
   ↓
3. User clicks "Upgrade to Pro"
   ↓
4. Redirect to Stripe Checkout
   ↓
5. User completes payment
   ↓
6. Webhook updates subscription in database
   ↓
7. Organization now has Pro features
```

### UI Components

**Location:** `src/components/billing/subscription-manager.tsx`

Provides UI for:
- Viewing available plans
- Upgrading/downgrading subscriptions
- Accessing Stripe billing portal

```typescript
import { SubscriptionManager } from "@/components/billing/subscription-manager";

<SubscriptionManager />
```

### Environment Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `STRIPE_SECRET_KEY` | Stripe API secret key | `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature verification | `whsec_...` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Client-side Stripe key | `pk_test_...` |

### Local Development

1. Get Stripe test keys from Dashboard > Developers > API Keys
2. Install Stripe CLI: `brew install stripe/stripe-cli/stripe`
3. Login: `stripe login`
4. Forward webhooks: `stripe listen --forward-to localhost:3000/api/stripe/webhook`
5. Copy webhook secret to `.env`

### Testing Checklist

- [ ] Create organization → Verify Stripe customer created
- [ ] Upgrade to Pro → Verify Checkout redirect
- [ ] Complete test payment → Verify subscription active
- [ ] Access billing portal → Verify portal opens
- [ ] Cancel subscription → Verify webhook updates DB

### Pricing Configuration

**In Stripe Dashboard:**

1. Products > Create Product
2. Add prices for each plan:
   - Pro Monthly: $29/month
   - Pro Annual: $290/year
   - Enterprise: $99/month
3. Copy price IDs (e.g., `price_1234567890`)
4. Update in `src/server/better-auth/config.ts`

### Security Considerations

- Webhook signature verification prevents unauthorized events
- Secret key never exposed to client
- Organization membership validated before billing actions
- HTTPS required for production webhooks

---

## Notification System

### Senders

**Location:** `src/server/notifications/senders.ts`

#### Email Sender (SMTP)

```typescript
export async function sendEmailSMTP({
  to: string,
  subject: string,
  html: string,
  text: string
}): Promise<void>
```

**Provider:** Any SMTP provider (Gmail, SendGrid, Mailgun, AWS SES, etc.)  
**Features:**
- HTML and plain text support
- Uses environment variables for configuration
- Error handling and retry logic

#### Future Senders (Planned)

- **Webpush**: Browser push notifications
- **Slack**: Slack API integration
- **Webhook**: Generic HTTP webhook delivery

### Alert Delivery Flow

```
1. User creates alert via alert.create
   ↓
2. Alert saved to database
   ↓
3. System queries all enabled targets for organization
   ↓
4. For each target, create delivery record (status: pending)
   ↓
5. Attempt delivery via appropriate sender
   ↓
6. Update delivery record:
   - Success: status = sent, sentAt = timestamp
   - Failure: status = failed, error = message
```

---

## Multi-Tenancy Implementation

### Organization Scoping

**Every data table includes:**

```typescript
organizationId: varchar("organization_id", { length: 24 })
  .notNull()
  .references(() => organization.id, { onDelete: "cascade" })
```

**Index on organizationId:**

```typescript
index("table_org_idx").on(t.organizationId)
```

### Data Isolation Strategy

1. **Middleware Enforcement**: `orgGuard` validates organization access
2. **Query Scoping**: All queries filter by `organizationId`
3. **Cascade Deletes**: Organization deletion removes all related data
4. **Client-side Context**: Active organization tracked in client state

### Security Considerations

- Users can only query data for organizations they're members of
- Organization membership validated on every API call
- No cross-organization data leakage
- Database-level foreign key constraints ensure referential integrity

---

## Database Connection

### Configuration

**Location:** `src/server/db/index.ts`

**Connection Type:** MySQL via Drizzle ORM

**Connection String:** `process.env.DATABASE_URL`

**Features:**
- Connection pooling
- Type-safe queries
- Migration support
- Schema introspection

---

## Environment Variables

**Defined in:** `src/env.js`

### Required Variables

| Variable | Purpose | Example |
|----------|---------|---------|
| `DATABASE_URL` | MySQL connection string | `mysql://user:pass@localhost:3306/db` |
| `BETTER_AUTH_SECRET` | Auth encryption secret | Random 32+ character string |
| `BETTER_AUTH_URL` | Auth callback URL | `http://localhost:3000` |
| `SMTP_HOST` | Email server host | `smtp.gmail.com` |
| `SMTP_PORT` | Email server port | `587` (STARTTLS) or `465` (SSL) |
| `SMTP_USER` | Email username | Your SMTP username |
| `SMTP_PASS` | Email password | Your SMTP password |
| `SMTP_FROM` | Sender email address | `alerts@example.com` |
| `SMTP_SECURE` | Use SSL (true for 465) | `false` (for 587/STARTTLS) |

### Validation

Uses Zod schemas to validate environment variables at build time. Missing or invalid variables cause build failures.

---

## API Type Safety

### tRPC Benefits

1. **End-to-end type safety**
   - Input validation via Zod schemas
   - Output types inferred automatically
   - Autocomplete in IDE

2. **React Query Integration**
   - Automatic caching
   - Optimistic updates
   - Background refetching
   - Loading/error states

3. **No Code Generation Required**
   - Types derived directly from implementation
   - Always in sync with backend

### Example Flow

```typescript
// Backend: Define procedure
export const alertRouter = router({
  list: orgGuard.query(async ({ input }) => {
    return db.query.alerts.findMany({
      where: eq(alerts.organizationId, input.organizationId)
    });
  })
});

// Frontend: Use with full types
const { data, isLoading } = api.alert.list.useQuery({ 
  organizationId 
});
// data is typed as Alert[] automatically
```

---

## Error Handling

### tRPC Errors

```typescript
import { TRPCError } from "@trpc/server";

throw new TRPCError({
  code: "FORBIDDEN",
  message: "You don't have access to this organization"
});
```

**Common Error Codes:**
- `UNAUTHORIZED` - Not logged in
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource doesn't exist
- `BAD_REQUEST` - Invalid input
- `INTERNAL_SERVER_ERROR` - Unexpected error

### Client-side Error Handling

```typescript
const mutation = api.alert.create.useMutation({
  onError: (error) => {
    // error.message is user-friendly
    toast.error(error.message);
  }
});
```

---

## Performance Considerations

### Query Optimization

1. **Indexes on Foreign Keys**
   - All `organizationId` fields indexed
   - Alert severity indexed for filtering
   - Target type indexed for delivery routing

2. **Selective Queries**
   - Only fetch needed columns
   - Use `findFirst` when possible
   - Implement pagination for large lists

3. **React Query Caching**
   - Queries cached by default
   - Stale-while-revalidate pattern
   - Manual invalidation on mutations

### Future Optimizations

- [ ] Implement request batching for tRPC
- [ ] Add Redis caching layer
- [ ] Queue system for alert deliveries (Bull/BullMQ)
- [ ] Read replicas for analytics queries

---

## Testing Strategy

### Current State

No automated tests currently implemented.

### Recommended Testing Approach

1. **Unit Tests**
   - Test individual routers
   - Mock database calls
   - Validate input schemas

2. **Integration Tests**
   - Test full API flows
   - Real database (test instance)
   - Test organization isolation

3. **E2E Tests**
   - Test critical user flows
   - Real browser testing
   - Test notification delivery

---

## Related Documentation

- [Database Design](./DATABASE.md) - Schema structure and relationships
- [UI Framework](./UI.md) - Frontend architecture
- [Quick Reference](./QUICK_REFERENCE.md) - Common commands and patterns
- [Decisions Log](./DECISIONS_LOG.md) - Why we made these choices

---

## Common Patterns

### Creating a New tRPC Router

```typescript
// 1. Create router file: src/server/api/routers/my-feature.ts
import { router } from "../trpc";
import { orgGuard } from "./org-guard";
import { z } from "zod";

export const myFeatureRouter = router({
  list: orgGuard.query(async ({ input, ctx }) => {
    return ctx.db.query.myTable.findMany({
      where: eq(myTable.organizationId, input.organizationId)
    });
  }),
  
  create: orgGuard
    .input(z.object({
      organizationId: z.string(),
      name: z.string(),
      // ... other fields
    }))
    .mutation(async ({ input, ctx }) => {
      await ctx.db.insert(myTable).values(input);
    })
});

// 2. Add to root router: src/server/api/root.ts
export const appRouter = router({
  // ... existing routers
  myFeature: myFeatureRouter,
});
```

### Querying with Relations

```typescript
const alertsWithDeliveries = await db.query.alerts.findMany({
  where: eq(alerts.organizationId, organizationId),
  with: {
    deliveries: {
      with: {
        target: true
      }
    }
  }
});
```

### Triggering Notifications

```typescript
// After creating alert
const targets = await db.query.notificationTargets.findMany({
  where: and(
    eq(notificationTargets.organizationId, organizationId),
    eq(notificationTargets.enabled, true)
  )
});

for (const target of targets) {
  await db.insert(alertDeliveries).values({
    organizationId,
    alertId: alert.id,
    targetId: target.id,
    status: "pending"
  });
  
  // Attempt delivery
  try {
    await sendToTarget(target, alert);
    await db.update(alertDeliveries)
      .set({ status: "sent", sentAt: new Date() });
  } catch (error) {
    await db.update(alertDeliveries)
      .set({ status: "failed", error: error.message });
  }
}
```

---

## Troubleshooting

### Common Issues

| Problem | Solution |
|---------|----------|
| Type errors after schema change | Restart TypeScript server, regenerate types |
| 403 errors on API calls | Verify user is member of organization |
| Database connection fails | Check `DATABASE_URL`, ensure MySQL is running |
| Email not sending | Verify SMTP credentials and host configuration |
| tRPC procedure not found | Check router is exported and added to app router |

---

## Future Enhancements

### Planned Features

1. **Background Job Queue**
   - Move alert delivery to background jobs
   - Retry logic with exponential backoff
   - Monitoring and alerting for failed jobs

2. **Webhook Security**
   - HMAC signature verification
   - Retry with exponential backoff
   - Webhook endpoint validation

3. **Analytics**
   - Alert delivery metrics
   - Target success rates
   - Organization usage statistics

4. **Rate Limiting**
   - Per-organization rate limits
   - Prevent notification spam
   - Configurable limits per target type

---

**Maintenance Note:** Update this document when:
- Adding new routers or endpoints
- Changing authentication strategy
- Modifying notification system
- Adding new integrations
