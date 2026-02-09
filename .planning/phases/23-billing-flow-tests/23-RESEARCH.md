# Phase 23: Billing Flow Tests - Research

**Researched:** 2026-02-09
**Domain:** E2E Testing, Billing Integration, Polar Mock Server
**Confidence:** HIGH

## Summary

Phase 23 requires comprehensive E2E testing of the billing lifecycle using Playwright with a mocked Polar server. The existing infrastructure from Phase 20 provides a Node.js HTTP mock server for Polar API endpoints, and Phase 19 provides organization fixtures with proper cleanup. The billing implementation uses BetterAuth's Polar plugin for checkout/portal operations and stores subscription state in the database.

The key challenge is simulating the complete billing lifecycle: trial start (automatic on org creation), checkout flow, webhook-triggered subscription updates, plan changes, and cancellation. Tests must verify both UI state and database state changes, ensure proper role-based access (owner vs. non-owner), and confirm subscription banner visibility across dashboard pages.

**Primary recommendation:** Use Playwright's `page.route()` for client-side mocking (BetterAuth Polar SDK calls), leverage the existing Polar mock server (port 3001) for server-side API calls, and trigger mock webhooks to simulate subscription state changes. Build on the org-context fixture pattern established in Phase 19/22.

## Standard Stack

### Core Testing Infrastructure
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Playwright | ~1.49.0 | E2E test framework | Already established in v1.3, production build testing |
| Node.js `http` | Built-in | Mock server implementation | Zero dependencies, used in Phase 20 |
| Drizzle ORM | 0.38.3 | Database verification | Project's ORM, query subscription state |

### Existing Fixtures (from Phase 19/22)
| Fixture | Purpose | When to Use |
|---------|---------|-------------|
| `org-context` | Authenticated user + org + team setup | All billing tests (owner context required) |
| `authenticated` | Worker-scoped auth with storage state | Base for org-context |
| `base` | Auto-cleanup fixture | All tests (automatic FK-safe cleanup) |

### Mock Infrastructure (from Phase 20)
| Component | Port | Purpose | Status |
|-----------|------|---------|--------|
| Polar mock server | 3001 | Mock Polar API endpoints | Implemented, needs webhook routes |
| WAHA mock server | 3002 | Mock WhatsApp API | Implemented (not needed for billing) |

## Architecture Patterns

### Test Organization Structure
```
e2e/tests/dashboard/billing/
├── trial-flow.spec.ts           # BILL-01, BILL-07 (trial start, banner)
├── checkout-flow.spec.ts         # BILL-02 (initiate checkout via mocked Polar)
├── plan-selection.spec.ts        # BILL-03 (UI displays monthly/yearly pricing)
├── plan-change.spec.ts           # BILL-04 (upgrade/downgrade via mocked flow)
├── cancellation-flow.spec.ts     # BILL-05 (cancel with confirmation dialog)
└── role-based-access.spec.ts     # BILL-06 (non-owner read-only billing)
```

### Pattern 1: Trial Lifecycle Testing (BILL-01, BILL-07)
**What:** Verify new organizations automatically start with 14-day trial and subscription banner displays trial status
**When to use:** Testing automatic trial creation and UI state
**Example:**
```typescript
test("new organization starts with 14-day trial", async ({ page, orgContext }) => {
  // Navigate to dashboard (triggers subscription status query)
  await page.goto("/dashboard");

  // Verify subscription banner shows trial status
  await expect(page.getByText(/trial.*day.*left/i)).toBeVisible();

  // Verify database subscription record
  const db = await getTestDb();
  const sub = await db.query.subscription.findFirst({
    where: eq(subscription.referenceId, orgContext.orgId),
  });

  expect(sub?.status).toBe("trialing");
  expect(sub?.trialEnd).toBeTruthy();

  // Calculate days left (should be ~14)
  const daysLeft = Math.ceil(
    (sub!.trialEnd!.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  expect(daysLeft).toBeGreaterThanOrEqual(13);
  expect(daysLeft).toBeLessThanOrEqual(14);
});
```

### Pattern 2: Checkout Flow with Mock Webhooks (BILL-02)
**What:** Simulate checkout initiation and webhook-based subscription confirmation
**When to use:** Testing checkout → webhook → database update flow
**Example:**
```typescript
test("owner can initiate checkout and receive webhook confirmation", async ({ page, orgContext }) => {
  await page.goto("/dashboard/settings");

  // Mock the BetterAuth checkout SDK call (client-side)
  await page.route("**/api/auth/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.includes("/checkout") && route.request().method() === "POST") {
      // Return mock checkout session URL
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          url: "http://localhost:3001/checkout/mock-session",
          id: "cs_mock_123",
        }),
      });
      return;
    }
    await route.continue();
  });

  // Click "Subscribe Now" button
  await page.getByRole("button", { name: /subscribe now/i }).click();

  // Verify redirect attempt to checkout URL
  await page.waitForURL(/checkout\/mock-session/);

  // Simulate webhook from Polar (server-side)
  // Trigger mock webhook to update subscription status
  const webhookPayload = {
    type: "subscription.created",
    data: {
      id: "sub_mock_123",
      status: "active",
      customer_id: "cus_mock_123",
      product_id: "prod_monthly",
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30*24*60*60*1000).toISOString(),
      metadata: { referenceId: orgContext.orgId },
    },
  };

  // POST webhook to app (triggers syncPolarSubscriptionToDb)
  await fetch("http://localhost:3000/api/auth/polar/webhooks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(webhookPayload),
  });

  // Wait for database update
  await page.waitForTimeout(500);

  // Navigate back to settings and verify subscription updated
  await page.goto("/dashboard/settings");
  await expect(page.getByText(/current plan/i)).toBeVisible();

  // Verify database state
  const db = await getTestDb();
  const sub = await db.query.subscription.findFirst({
    where: eq(subscription.referenceId, orgContext.orgId),
  });
  expect(sub?.status).toBe("active");
});
```

### Pattern 3: Plan Selection UI Verification (BILL-03)
**What:** Verify plan selection displays monthly/yearly options with correct pricing
**When to use:** Testing UI renders correct pricing from billing config
**Example:**
```typescript
test("plan selection shows monthly and yearly options with correct pricing", async ({ page, orgContext }) => {
  await page.goto("/dashboard/settings");

  // Verify monthly pricing (default)
  await expect(page.getByText("$49")).toBeVisible();
  await expect(page.getByText(/month/i)).toBeVisible();

  // Toggle to yearly
  await page.getByLabel(/toggle billing period/i).click();

  // Verify yearly pricing
  await expect(page.getByText("$490")).toBeVisible();
  await expect(page.getByText(/year/i)).toBeVisible();

  // Verify savings badge
  await expect(page.getByText(/save.*%/i)).toBeVisible();
});
```

### Pattern 4: Role-Based Access Control (BILL-06)
**What:** Verify non-owner members see read-only billing info
**When to use:** Testing permission boundaries
**Example:**
```typescript
test("non-owner sees read-only billing info", async ({ page, browser, orgContext }) => {
  // Create a second user (non-owner member)
  const memberData = {
    email: `member-${Date.now()}@e2e-test.local`,
    password: "TestPassword123!",
    name: "Non-Owner Member",
  };
  await createTestUser(memberData.email, memberData.password, memberData.name, true);

  // Add member to organization
  const db = await getTestDb();
  const [memberUser] = await db.select({ id: user.id })
    .from(user)
    .where(eq(user.email, memberData.email))
    .limit(1);

  await db.insert(member).values({
    id: crypto.randomUUID(),
    organizationId: orgContext.orgId,
    userId: memberUser.id,
    role: "member", // NOT owner
    createdAt: new Date(),
  });

  // Login as member in new context
  const memberContext = await browser.newContext({ storageState: undefined });
  const memberPage = await memberContext.newPage();
  await memberPage.goto("/login");
  await memberPage.fill("#email", memberData.email);
  await memberPage.fill("#password", memberData.password);
  await memberPage.click('button[type="submit"]');
  await memberPage.waitForURL("**/dashboard**");

  // Navigate to settings
  await memberPage.goto("/dashboard/settings");

  // Verify member sees billing status but no management actions
  await expect(memberPage.getByText(/nearirm pro/i)).toBeVisible();

  // Verify NO subscribe button or management actions
  await expect(memberPage.getByRole("button", { name: /subscribe/i })).not.toBeVisible();
  await expect(memberPage.getByRole("button", { name: /manage billing/i })).not.toBeVisible();

  // Verify read-only message
  await expect(memberPage.getByText(/ask your organisation admin/i)).toBeVisible();

  await memberContext.close();
});
```

### Pattern 5: Subscription Banner Cross-Page Verification (BILL-07)
**What:** Verify subscription banner displays on all dashboard pages
**When to use:** Testing global UI state consistency
**Example:**
```typescript
const dashboardPages = [
  "/dashboard",
  "/dashboard/alerts",
  "/dashboard/policies",
  "/dashboard/schedules",
  "/dashboard/teams",
  "/dashboard/settings",
];

for (const pageUrl of dashboardPages) {
  test(`subscription banner displays on ${pageUrl}`, async ({ page, orgContext }) => {
    await page.goto(pageUrl);

    // Verify trial banner visible (org-context creates trialing org)
    await expect(page.getByText(/trial.*day.*left/i)).toBeVisible();
  });
}
```

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Webhook signature verification | Custom HMAC validation | Svix signature format (already in mock) | Polar uses Svix, Phase 20 implemented headers |
| Subscription state management | Manual trial expiry checks | `getSubscriptionStatus()` helper | Already handles bypass, trial, active, canceled logic |
| Mock server routing | Express.js or custom framework | Node.js `http.createServer()` | Phase 20 pattern, zero dependencies |
| Database cleanup | Manual DELETE queries | `cleanupTestData()` utility | FK-safe 5-tier deletion from Phase 18 |
| Organization setup | Manual INSERT statements | `org-context` fixture | Phase 19/22 pattern with deterministic seeding |

**Key insight:** The billing infrastructure is already built — tests verify integration points (UI → tRPC → database, webhooks → database) rather than reimplementing billing logic.

## Common Pitfalls

### Pitfall 1: Race Conditions in Webhook Processing
**What goes wrong:** Test checks database immediately after sending webhook, but async webhook handler hasn't completed yet
**Why it happens:** Webhook endpoint delegates to BetterAuth plugin callbacks which update database asynchronously
**How to avoid:** Add explicit wait after webhook POST (500-1000ms) or poll database with retry logic
**Warning signs:** Intermittent test failures where `subscription.status` is still "trialing" instead of "active"

### Pitfall 2: Forgetting BYPASS_SUBSCRIPTION_CHECK Override
**What goes wrong:** Tests fail because `getSubscriptionStatus()` bypasses all checks in test environment
**Why it happens:** `playwright.config.ts` sets `BYPASS_SUBSCRIPTION_CHECK=true` for E2E tests (to allow testing without real subscriptions)
**How to avoid:** Either remove bypass for billing tests (set to "false") or create subscription records in database explicitly to test actual logic
**Warning signs:** All billing status checks return `hasAccess: true` regardless of subscription state

### Pitfall 3: Mock Server Not Handling Webhook Routes
**What goes wrong:** Tests send webhooks to mock server which returns 404
**Why it happens:** Phase 20 Polar mock doesn't implement webhook endpoint (only customer/checkout/portal)
**How to avoid:** Extend Polar mock server with webhook endpoint that validates Svix signature format
**Warning signs:** Webhook POST fails with 404 or signature validation errors

### Pitfall 4: BetterAuth Polar SDK Client-Side vs. Server-Side Calls
**What goes wrong:** Tests mock wrong API layer (browser vs. server)
**Why it happens:** BetterAuth Polar plugin has both client SDK (`authClient.checkout()`) and server SDK (`polarClient.subscriptions.list()`)
**How to avoid:** Use `page.route()` for client SDK mocking (checkout, portal) and mock server (port 3001) for server SDK (subscription queries)
**Warning signs:** Mocks never intercept or tests see real Polar API errors

### Pitfall 5: Trial Auto-Creation Not Happening
**What goes wrong:** New organizations don't have trial subscription in database
**Why it happens:** Trial creation happens server-side after org creation, but test creates org directly via database INSERT (bypassing server logic)
**How to avoid:** Either create trial subscription explicitly in fixture OR trigger trial creation via UI signup flow
**Warning signs:** `subscription.findFirst()` returns null for newly created org

### Pitfall 6: Subscription Banner Not Visible Due to Cache
**What goes wrong:** Subscription banner doesn't update after webhook despite database change
**Why it happens:** tRPC query cache holds stale subscription status
**How to avoid:** Wait for auto-refetch (useQuery default: staleTime 0) or manually invalidate cache
**Warning signs:** Database shows `status: "active"` but UI still shows trial banner

## Code Examples

Verified patterns from existing codebase:

### Database Subscription Query
```typescript
// Source: src/server/api/utils/subscription-helpers.ts
const sub = await db.query.subscription.findFirst({
  where: eq(subscription.referenceId, organizationId),
});

if (!sub) {
  return {
    hasAccess: false,
    isTrialing: false,
    requiresUpgrade: true,
  };
}

const isTrialing = sub.status === "trialing" && sub.trialEnd && sub.trialEnd > new Date();
const daysLeftInTrial = isTrialing && sub.trialEnd
  ? Math.ceil((sub.trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  : null;
```

### Polar Mock Server Route Pattern
```typescript
// Source: e2e/mocks/polar-server.ts (extend for webhooks)
// GET /v1/subscriptions - List subscriptions
if ((url === "/v1/subscriptions" || url === "/v1/subscriptions/") && method === "GET") {
  res.writeHead(200);
  res.end(JSON.stringify({
    items: [
      {
        id: "sub_mock_123",
        status: "active",
        customer_id: "cus_mock_123",
        product_id: "prod_mock_monthly",
        current_period_start: new Date(Date.now() - 7*24*60*60*1000).toISOString(),
        current_period_end: new Date(Date.now() + 23*24*60*60*1000).toISOString(),
        metadata: { referenceId: orgId },
      },
    ],
  }));
  return;
}
```

### Org Context Fixture Usage
```typescript
// Source: e2e/tests/dashboard/policies/policy-crud.spec.ts
import { expect, test } from "../../../fixtures/org-context";

test("displays policies list page", async ({ page, orgContext }) => {
  // orgContext provides: { userId, orgId, orgName, orgSlug, teamId, teamName }
  await page.goto("/dashboard/policies");

  // Fixture ensures:
  // - User authenticated (worker-scoped)
  // - Organization created with deterministic data
  // - Team created and user added as admin
  // - session.activeOrganizationId set to orgId
});
```

### tRPC Billing Query
```typescript
// Source: src/app/(dashboard)/_components/subscription-banner.tsx
const { data: billingStatus, isLoading } = api.billing.getStatus.useQuery(
  { organizationId: org?.id ?? "" },
  { enabled: !!org?.id },
);

// Returns: { hasAccess, isTrialing, daysLeftInTrial, requiresUpgrade, planName, status, periodEnd }
```

### Cleanup Pattern
```typescript
// Source: e2e/fixtures/base.ts
test.afterEach(async ({ testId }) => {
  // Auto-cleanup deletes all data matching %@e2e-test.local
  // FK-safe 5-tier deletion: leaves first, roots last
  await cleanupTestData("%@e2e-test.local");
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| MSW for API mocking | Playwright `page.route()` + Node.js mock servers | Phase 18 (v1.3 redesign) | Simpler, no MSW dependency |
| Manual spawn() for servers | Playwright `webServer` config | Phase 18 | Automatic server lifecycle |
| Test-scoped auth login | Worker-scoped auth with storage state | Phase 19 | 1 login per worker (faster) |
| Generic test emails | `@e2e-test.local` domain pattern | Phase 18 | Clear distinction, simple cleanup queries |
| Stripe billing | Polar billing via BetterAuth plugin | 2026-01 | Simpler integration, webhook handling built-in |

**Deprecated/outdated:**
- Stripe references in schema (`stripeCustomerId_deprecated`, `stripeSubscriptionId_deprecated`) - marked for removal after 2026-05-05
- `BYPASS_SUBSCRIPTION_CHECK` in production - only for dev/self-hosted, E2E tests should test real logic

## Open Questions

1. **Trial Auto-Creation Timing**
   - What we know: `BILLING_CONFIG.trialDays = 14`, subscription schema has `trialStart`/`trialEnd`
   - What's unclear: Where/when is trial subscription created for new orgs? Not in `allowUserToCreateOrganization()` hook
   - Recommendation: Check for trial creation logic in organization creation flow or implement explicit trial creation in tests

2. **Webhook Signature Validation in Tests**
   - What we know: Phase 20 uses Svix header format (`webhook-id`, `webhook-timestamp`, `webhook-signature`)
   - What's unclear: Does BetterAuth Polar plugin validate signatures? Will test webhooks fail validation?
   - Recommendation: Test webhook endpoint first, add signature generation to mock if needed

3. **Plan Change Webhook Flow**
   - What we know: `PlanChangeDialog` opens billing portal, expects user to complete change there
   - What's unclear: What webhook event triggers after plan change? `subscription.updated`?
   - Recommendation: Document expected webhook event for plan changes, implement in mock server

4. **Subscription Banner Auto-Sync Behavior**
   - What we know: `SubscriptionBanner` calls `syncMutation` on mount (owner only, once per org)
   - What's unclear: Will this interfere with test assertions (race condition with manual sync)?
   - Recommendation: Disable auto-sync in tests or wait for sync completion before assertions

## Sources

### Primary (HIGH confidence)
- `/Users/thomasburridge/Projects/Personal/near-irm/e2e/mocks/polar-server.ts` - Existing mock server implementation
- `/Users/thomasburridge/Projects/Personal/near-irm/e2e/fixtures/org-context.ts` - Organization fixture pattern
- `/Users/thomasburridge/Projects/Personal/near-irm/src/server/api/routers/billing.ts` - Billing tRPC routes
- `/Users/thomasburridge/Projects/Personal/near-irm/src/server/api/utils/subscription-helpers.ts` - Subscription status logic
- `/Users/thomasburridge/Projects/Personal/near-irm/src/server/db/schema/better-auth.ts` - Subscription schema
- `/Users/thomasburridge/Projects/Personal/near-irm/src/app/(dashboard)/dashboard/settings/page.tsx` - Billing UI implementation
- `/Users/thomasburridge/Projects/Personal/near-irm/playwright.config.ts` - E2E test configuration

### Secondary (MEDIUM confidence)
- Phase 18-22 decision logs (cleanup strategy, fixture patterns, mock server design)
- `@polar-sh/better-auth` plugin documentation (checkout, portal, webhooks)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Playwright, Node.js http, existing patterns documented
- Architecture: HIGH - Existing fixture and mock patterns established in Phases 19-22
- Pitfalls: MEDIUM-HIGH - Some inferred from code (trial creation, webhook validation) vs. proven issues

**Research date:** 2026-02-09
**Valid until:** 2026-03-09 (30 days - stable testing infrastructure)
