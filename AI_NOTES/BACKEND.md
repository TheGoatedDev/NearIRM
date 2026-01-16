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
- **Notifications**: Email (SMTP via Resend), Webpush, Slack, Webhook support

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

3. **Custom ID Generation**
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
```

### Session Type

```typescript
export type Session = typeof auth.$Infer.Session;
```

Provides type-safe session data throughout the application.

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

**Provider:** Resend  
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
| `RESEND_API_KEY` | Email delivery | `re_...` |
| `RESEND_FROM_EMAIL` | Sender email address | `alerts@example.com` |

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
| Email not sending | Verify `RESEND_API_KEY` and sender domain |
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
