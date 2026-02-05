# Phase 16: Polar Payment Integration - Research

**Researched:** 2026-02-05
**Domain:** Payment provider migration (Stripe to Polar.sh)
**Confidence:** HIGH

## Summary

Polar.sh is a complete billing infrastructure platform designed for developers, positioning itself as more than a payment processor by acting as a Merchant of Record. Unlike Stripe, which only handles transactions, Polar provides complete billing infrastructure with automated tax compliance (VAT, sales tax), product management, and customer benefit delivery. The platform integrates seamlessly with BetterAuth through the `@polar-sh/better-auth` plugin, providing native support for checkout, customer portal, webhooks, and usage-based billing.

The migration from Stripe to Polar involves replacing the `@better-auth/stripe` plugin with `@polar-sh/better-auth`, swapping environment variables, implementing Polar's webhook handlers, and updating the embedded checkout UI. Because this project has no existing paying customers, it's a clean cutover without data migration complexity. The BetterAuth integration maintains similar patterns to Stripe (organization-level subscriptions, automatic customer creation, webhook-driven sync), making the transition architecturally straightforward.

**Primary recommendation:** Use BetterAuth's Polar plugin with embedded checkout, leverage webhook-driven subscription sync, test thoroughly in sandbox environment before production deployment, and preserve historical Stripe database columns for audit trail while marking them deprecated.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Migration Strategy:**
- No existing paying customers — fresh start with Polar
- Hard cutover approach — rip out Stripe, implement Polar directly (no feature flag)
- Keep same pricing structure (recreate exact plans in Polar)

**Checkout Experience:**
- Embedded checkout UI within NearIRM pages (not redirect to Polar hosted)
- Upgrade/subscribe buttons appear on Settings/Billing page AND Pricing page
- After successful payment, redirect to "Welcome to Pro" page with next steps

**Subscription Management:**
- Hybrid approach: Show detailed billing info in-app, link to Polar portal for changes/invoices
- In-app billing shows: plan name, status, next billing date, usage stats, payment method last 4 digits, invoice history
- Cancellation keeps access until end of billing period (not immediate)

**Webhook Events:**
- Failed payments trigger both email notification AND in-app alert
- No audit logging for subscription events (subscription state lives in its own tables)

### Claude's Discretion

- Whether to remove Stripe DB columns or preserve historical data
- Welcome page design and content
- Reactivation flow (one-click vs fresh checkout)
- Sync strategy between Polar and local DB (webhook-driven vs hybrid)
- Webhook security implementation (signature verification per Polar's recommendations)

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope
</user_constraints>

## Standard Stack

The established libraries/tools for Polar.sh integration with BetterAuth:

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `@polar-sh/better-auth` | Latest (0.0.5+) | BetterAuth integration plugin | Official Polar adapter for BetterAuth, provides checkout/portal/webhooks |
| `@polar-sh/sdk` | Latest | Polar JavaScript SDK | Official TypeScript/JavaScript SDK with full API coverage |
| `better-auth` | 1.4.13+ | Authentication framework | Already in use, supports Polar plugin architecture |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@polar-sh/nextjs` | Latest | Next.js specific helpers | Optional - provides `Checkout` and `Webhooks` route handlers |

### Migration Path
| Remove | Replace With | Notes |
|--------|--------------|-------|
| `@better-auth/stripe` | `@polar-sh/better-auth` | BetterAuth plugin swap |
| `stripe` | `@polar-sh/sdk` | SDK replacement (Polar SDK much smaller) |

**Installation:**
```bash
pnpm remove @better-auth/stripe stripe
pnpm add @polar-sh/better-auth @polar-sh/sdk
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── server/
│   ├── better-auth/
│   │   ├── config.ts         # Replace stripe() with polar()
│   │   └── client.ts         # Add polarClient() plugin
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   └── polar/
│   │   │       └── webhooks/
│   │   │           └── route.ts   # Polar webhook handler
│   │   └── stripe/           # DELETE this directory
│   ├── (dashboard)/
│   │   └── dashboard/
│   │       ├── settings/
│   │       │   └── billing/
│   │       │       └── page.tsx   # Update to use Polar APIs
│   │       └── welcome-pro/
│   │           └── page.tsx       # NEW: Success landing page
│   └── (public)/
│       └── pricing/
│           └── page.tsx       # Update checkout buttons
├── components/
│   └── billing/
│       └── subscription-manager.tsx  # Replace Stripe API calls
└── env.js                    # Swap STRIPE_* for POLAR_*
```

### Pattern 1: BetterAuth Polar Plugin Configuration

**What:** Server-side BetterAuth configuration with Polar plugin and sub-plugins

**When to use:** Required for all Polar integrations with BetterAuth

**Example:**
```typescript
// Source: https://www.better-auth.com/docs/plugins/polar
import { polar, checkout, portal, webhooks } from "@polar-sh/better-auth";
import { Polar } from "@polar-sh/sdk";

const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  server: process.env.NODE_ENV === "production" ? "production" : "sandbox",
});

export const auth = betterAuth({
  // ... existing config
  plugins: [
    organization({ /* existing org config */ }),
    magicLink({ /* existing magic link config */ }),
    polar({
      client: polarClient,
      createCustomerOnSignUp: true, // Auto-create Polar customers
      use: [
        checkout({
          products: [
            { productId: "prod_basic", slug: "basic" },
            { productId: "prod_pro", slug: "pro" }
          ],
          successUrl: "{BETTER_AUTH_URL}/dashboard/welcome-pro?checkout_id={CHECKOUT_ID}",
          authenticatedUsersOnly: true
        }),
        portal(),
        webhooks({
          onSubscriptionCreated: async ({ subscription }) => {
            // Sync to local DB
          },
          onSubscriptionUpdated: async ({ subscription }) => {
            // Update local subscription state
          },
          onSubscriptionCanceled: async ({ subscription }) => {
            // Handle cancellation (end-of-period or immediate)
          },
          onOrderPaid: async ({ order }) => {
            // Send confirmation email
          },
          onSubscriptionPastDue: async ({ subscription }) => {
            // Failed payment - send email + in-app alert
          }
        })
      ]
    })
  ]
});
```

### Pattern 2: Client-Side Checkout Integration

**What:** Embedded checkout triggered from React components

**When to use:** Upgrade/subscribe buttons on Billing and Pricing pages

**Example:**
```typescript
// Source: https://www.better-auth.com/docs/plugins/polar
import { authClient } from "@/server/better-auth/client";

// In component:
const handleUpgrade = async (planSlug: "basic" | "pro") => {
  const activeOrgId = session?.session?.activeOrganizationId;

  if (!activeOrgId) {
    throw new Error("No active organization");
  }

  const result = await authClient.checkout({
    slug: planSlug,
    referenceId: activeOrgId, // CRITICAL: Links subscription to organization
  });

  // Checkout returns embedded URL or redirects
  if (result.data?.url) {
    window.location.href = result.data.url;
  }
};
```

### Pattern 3: Organization-Scoped Subscription Queries

**What:** Fetching subscription status for an organization (not user)

**When to use:** Checking if organization has active subscription for access control

**Example:**
```typescript
// Source: https://polar.sh/docs/integrate/sdk/adapters/better-auth
const { data: subscriptions } = await authClient.customer.subscriptions.list({
  query: {
    page: 1,
    limit: 10,
    active: true,
    referenceId: organizationId // CRITICAL: Must pass org ID
  }
});

const hasActiveSubscription = subscriptions?.items?.some(
  (sub) => sub.status === "active" || sub.status === "trialing"
);
```

**CRITICAL GOTCHA:** Organization subscriptions do NOT auto-appear in user subscription lists. Always pass `referenceId` parameter when querying org-level subscriptions.

### Pattern 4: Webhook Handler with Signature Verification

**What:** Secure webhook endpoint that verifies Polar signatures

**When to use:** Required for production webhook security

**Example:**
```typescript
// Source: https://polar.sh/docs/guides/nextjs
import { Webhooks } from "@polar-sh/nextjs";

export const POST = Webhooks({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET!,
  onSubscriptionUpdated: async (payload) => {
    await db.update(subscription)
      .set({
        status: payload.data.status,
        periodEnd: new Date(payload.data.current_period_end * 1000),
        cancelAtPeriodEnd: payload.data.cancel_at_period_end
      })
      .where(eq(subscription.referenceId, payload.data.metadata.organizationId));
  },
  // ... other handlers
});
```

### Pattern 5: Hybrid Billing UI (In-App + Portal Link)

**What:** Show subscription details in-app, link to Polar portal for management

**When to use:** Per user requirements - detailed info in-app, portal for changes

**Example:**
```typescript
// In-app display
const subscriptionData = await authClient.customer.subscriptions.list({
  query: { referenceId: orgId }
});

// Portal link generation
const handleManageBilling = async () => {
  const result = await authClient.customer.portal({
    referenceId: orgId
  });

  if (result.data?.url) {
    window.open(result.data.url, "_blank"); // Open in new tab
  }
};
```

### Anti-Patterns to Avoid

- **Using user ID as referenceId:** For organization subscriptions, always use organization ID, not user ID
- **Querying subscriptions without referenceId:** Organization subscriptions won't appear unless explicitly queried with org ID
- **Mixing sandbox and production credentials:** Polar strictly separates environments; sandbox tokens cannot access production data
- **Skipping webhook signature verification:** Always verify signatures in production to prevent unauthorized webhook calls
- **Immediate cancellation by default:** Polar supports end-of-period cancellation; honor user expectation of access until period ends
- **Manual customer creation:** Let BetterAuth handle customer creation via `createCustomerOnSignUp: true`

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Customer portal UI | Custom subscription management pages | Polar's hosted customer portal | Polar provides: subscription viewing, payment method updates, invoice downloads, benefit management - all automatically synced and tax-compliant |
| Embedded checkout iframe | Custom payment form with Stripe Elements equivalent | `@polar-sh/better-auth` checkout plugin | Handles: product selection, tax calculation (global), payment processing, 3DS authentication, automatic customer creation, subscription setup |
| Webhook signature verification | Manual signature validation | `@polar-sh/nextjs` Webhooks helper | Automatically verifies Polar-Signature header, parses payload, routes to typed handlers |
| Failed payment retry logic (dunning) | Custom retry schedules and email sequences | Polar's built-in dunning | Polar automatically retries failed payments with smart timing, only triggers `subscription.past_due` webhook when manual intervention needed |
| Subscription state sync | Polling Polar API for subscription status | Webhook-driven updates | Webhooks provide real-time sync for all subscription lifecycle events (created, updated, canceled, renewed, past_due) |
| Tax calculation and compliance | Manual tax rate lookups and filing | Polar as Merchant of Record | Polar handles all international tax compliance: calculates, collects, and remits taxes worldwide - major simplification vs Stripe |
| Invoice generation | Custom invoice PDFs with payment history | Polar customer portal invoices | Polar automatically generates tax-compliant invoices for all orders, accessible via portal |

**Key insight:** Polar's value proposition is "complete billing infrastructure" not just "payment processing." The platform intentionally reduces what you need to build custom. Lean into hosted solutions (portal) and webhook-driven patterns rather than rebuilding features Polar provides.

## Common Pitfalls

### Pitfall 1: Environment Credential Leakage

**What goes wrong:** Using production access token in sandbox or vice versa causes cryptic API errors.

**Why it happens:** Polar sandbox and production are completely separate servers with isolated data. Access tokens, organizations, products, and customers do NOT transfer between environments.

**How to avoid:**
- Create separate Polar organizations for sandbox and production
- Generate separate access tokens for each environment
- Use environment-based configuration: `server: process.env.NODE_ENV === "production" ? "production" : "sandbox"`
- Test in sandbox first with test card numbers (Stripe test cards work)

**Warning signs:**
- API returns `invalid_token` errors despite correct token format
- Products created in dashboard don't appear in API responses
- Checkout sessions fail with "product not found"

**Source:** [Polar Sandbox Documentation](https://polar.sh/docs/integrate/sandbox)

### Pitfall 2: Organization Subscription Invisibility

**What goes wrong:** Organization subscriptions appear "missing" even though checkout succeeded.

**Why it happens:** BetterAuth + Polar integration uses `referenceId` to link subscriptions to organizations. Querying subscriptions without passing the organization ID returns empty results, causing false negatives for access checks.

**How to avoid:**
- ALWAYS pass `referenceId: organizationId` when querying subscriptions for organizations
- Store organization ID during checkout (already available in session)
- Verify subscription sync in webhook handlers by logging `payload.data.metadata.organizationId`

**Warning signs:**
- User completes checkout but app still shows "no subscription"
- Subscription visible in Polar dashboard but not returned by API
- Access control logic fails despite successful payment

**Code fix:**
```typescript
// WRONG - missing referenceId
const subs = await authClient.customer.subscriptions.list();

// CORRECT - includes organization reference
const subs = await authClient.customer.subscriptions.list({
  query: { referenceId: organizationId }
});
```

**Source:** [Polar BetterAuth Organizations Guide](https://dev.to/phumudzosly/polarsh-betterauth-for-organizations-1j1b)

### Pitfall 3: Next.js App Router + Turbopack Incompatibility

**What goes wrong:** Client-side BetterAuth Polar APIs (checkout, portal, customer.*) fail or return undefined in development mode with Turbopack enabled.

**Why it happens:** Known compatibility issue between `@polar-sh/better-auth` client APIs and Next.js Turbopack bundler (as of December 2025). Portal endpoints become unreachable, checkout only works via server-side fetch.

**How to avoid:**
- Disable Turbopack during Polar integration development: `next dev` (without `--turbo` flag)
- Test production builds early: `next build && next start`
- Consider server-side API calls as workaround if Turbopack required

**Warning signs:**
- `authClient.checkout()` returns undefined in development
- Portal links generate but navigate to 404
- Client APIs work in production but not dev

**Status:** Active issue as of 2026-02-05. Check [GitHub Issue #6845](https://github.com/better-auth/better-auth/issues/6845) for resolution status.

**Source:** [BetterAuth Issue #6845](https://github.com/better-auth/better-auth/issues/6845)

### Pitfall 4: Polar Customer Creation Errors Silent Failures

**What goes wrong:** User account created in BetterAuth database but customer NOT created in Polar, causing checkout to fail later with "customer not found."

**Why it happens:** BetterAuth creates the user FIRST, then attempts Polar customer creation. If Polar rejects the request (invalid email, API error, network timeout), BetterAuth doesn't roll back user creation. This causes permanent desync.

**How to avoid:**
- Validate email format strictly on signup form (before BetterAuth submission)
- Monitor webhook `customer.created` events to detect missing customers
- Implement retry logic in webhook handler to create missing customers on-demand
- Add health check endpoint that verifies Polar connectivity before allowing signups

**Warning signs:**
- Users successfully sign up but cannot initiate checkout
- Polar dashboard shows fewer customers than BetterAuth database
- Checkout errors with "Customer not found" for recently created accounts

**Workaround:**
```typescript
// In checkout handler, verify customer exists and create if missing
const customer = await polarClient.customers.list({ email: user.email });
if (customer.items.length === 0) {
  await polarClient.customers.create({
    email: user.email,
    metadata: { userId: user.id }
  });
}
```

**Source:** [BetterAuth Issue #2254](https://github.com/better-auth/better-auth/issues/2254)

### Pitfall 5: Cancellation Timing Confusion

**What goes wrong:** User cancels subscription expecting immediate revocation but retains access until period end (or vice versa).

**Why it happens:** Polar supports two cancellation modes: end-of-period (default, sets `cancel_at_period_end: true`) and immediate revocation. The webhook event sequence differs significantly:

- **End-of-period:** `subscription.updated` + `subscription.canceled` fire immediately, `subscription.revoked` fires at period end
- **Immediate:** All three events (`subscription.updated`, `subscription.canceled`, `subscription.revoked`) fire simultaneously

**How to avoid:**
- Use end-of-period cancellation (user requirement: "keeps access until end of billing period")
- In webhook handler, check `cancel_at_period_end` field to determine mode
- Update UI to show "Cancels on [date]" not "Canceled" for end-of-period cancellations
- Only revoke access when `subscription.revoked` event fires, not on `subscription.canceled`

**Warning signs:**
- Users report access lost immediately after cancellation
- Subscription shows "canceled" status but user still has access
- Confusion about when cancellation takes effect

**Source:** [Polar Webhook Events Documentation](https://polar.sh/docs/integrate/webhooks/events)

### Pitfall 6: Database Schema Migration Incomplete Cleanup

**What goes wrong:** Stripe-specific columns remain in database schema, causing confusion about which fields are authoritative. Queries may still reference `stripeCustomerId` instead of Polar equivalents.

**Why it happens:** Migration focuses on adding Polar integration without removing Stripe artifacts. Old code may continue referencing Stripe fields, causing null pointer errors or stale data reads.

**How to avoid:**
- **Option A (Recommended):** Mark Stripe columns as deprecated but preserve for audit trail:
  - Rename columns: `stripeCustomerId_deprecated`, `stripeSubscriptionId_deprecated`
  - Add comments: "Historical data only - DO NOT USE"
  - Update all queries to use Polar equivalents

- **Option B:** Full removal if no historical value:
  - Create database migration to drop columns
  - Search codebase for all references to Stripe columns
  - Remove or update to Polar equivalents before deploying

**Warning signs:**
- Queries return null unexpectedly
- Code references both Stripe and Polar customer IDs
- Schema diagrams show outdated relationships

**Recommended approach:** Preserve historical columns with `_deprecated` suffix for 90 days post-migration, then remove if truly unused.

## Code Examples

Verified patterns from official sources:

### Example 1: Complete Server Configuration

```typescript
// Source: https://www.better-auth.com/docs/plugins/polar
// File: src/server/better-auth/config.ts

import { polar, checkout, portal, webhooks } from "@polar-sh/better-auth";
import { Polar } from "@polar-sh/sdk";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { organization } from "better-auth/plugins";
import { db } from "@/server/db";
import { schema } from "../db";

const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  server: process.env.NODE_ENV === "production" ? "production" : "sandbox",
});

export const auth = betterAuth({
  appName: "near-irm",
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL!,

  database: drizzleAdapter(db, {
    provider: "mysql",
    schema: schema,
  }),

  plugins: [
    organization({
      // Existing organization config
      allowUserToCreateOrganization: async (user) => {
        // Keep existing logic
      },
    }),
    polar({
      client: polarClient,
      createCustomerOnSignUp: true,
      use: [
        checkout({
          products: [
            { productId: "prod_basic_id", slug: "basic" },
            { productId: "prod_pro_id", slug: "pro" }
          ],
          successUrl: "{BETTER_AUTH_URL}/dashboard/welcome-pro?checkout_id={CHECKOUT_ID}",
          authenticatedUsersOnly: true
        }),
        portal(),
        webhooks({
          onSubscriptionCreated: async ({ subscription }) => {
            console.log("Subscription created:", subscription.id);
            // Sync handled by webhook endpoint
          },
          onSubscriptionUpdated: async ({ subscription }) => {
            console.log("Subscription updated:", subscription.id);
          },
          onSubscriptionCanceled: async ({ subscription }) => {
            console.log("Subscription canceled:", subscription.id);
          },
          onSubscriptionPastDue: async ({ subscription }) => {
            console.log("Payment failed:", subscription.id);
            // TODO: Send email + in-app alert
          },
          onOrderPaid: async ({ order }) => {
            console.log("Order paid:", order.id);
          }
        })
      ]
    })
  ]
});
```

### Example 2: Client-Side Checkout Component

```typescript
// Source: https://www.better-auth.com/docs/plugins/polar
// File: src/components/billing/subscription-manager.tsx

"use client";

import { authClient } from "@/server/better-auth/client";
import { Button } from "@/components/ui/button";

export function SubscriptionManager() {
  const { data: session } = authClient.useSession();
  const activeOrgId = session?.session?.activeOrganizationId;

  const handleUpgrade = async (slug: "basic" | "pro") => {
    if (!activeOrgId) {
      console.error("No active organization");
      return;
    }

    try {
      const result = await authClient.checkout({
        slug,
        referenceId: activeOrgId, // CRITICAL: Links to organization
      });

      // Embedded checkout will open in modal or redirect
      if (result.data?.url) {
        window.location.href = result.data.url;
      }
    } catch (error) {
      console.error("Checkout error:", error);
    }
  };

  const handleManageBilling = async () => {
    if (!activeOrgId) return;

    try {
      const result = await authClient.customer.portal({
        referenceId: activeOrgId,
      });

      if (result.data?.url) {
        window.open(result.data.url, "_blank");
      }
    } catch (error) {
      console.error("Portal error:", error);
    }
  };

  return (
    <div>
      <Button onClick={() => handleUpgrade("basic")}>
        Upgrade to Basic
      </Button>
      <Button onClick={() => handleUpgrade("pro")}>
        Upgrade to Pro
      </Button>
      <Button onClick={handleManageBilling}>
        Manage Billing
      </Button>
    </div>
  );
}
```

### Example 3: Webhook Handler with Database Sync

```typescript
// Source: https://polar.sh/docs/guides/nextjs
// File: src/app/api/auth/polar/webhooks/route.ts

import { Webhooks } from "@polar-sh/nextjs";
import { db } from "@/server/db";
import { subscription } from "@/server/db/schema/better-auth";
import { eq } from "drizzle-orm";
import { sendEmailTemplate } from "@/server/notifications/senders";
import { PaymentFailedEmail } from "@/emails/payment-failed-email";

export const POST = Webhooks({
  accessToken: process.env.POLAR_ACCESS_TOKEN!,
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET!,

  onSubscriptionCreated: async (payload) => {
    const sub = payload.data;

    await db.insert(subscription).values({
      id: sub.id,
      plan: sub.product.name.toLowerCase(),
      referenceId: sub.metadata.organizationId,
      status: sub.status,
      periodStart: new Date(sub.current_period_start * 1000),
      periodEnd: new Date(sub.current_period_end * 1000),
      trialStart: sub.trial_start ? new Date(sub.trial_start * 1000) : null,
      trialEnd: sub.trial_end ? new Date(sub.trial_end * 1000) : null,
    });
  },

  onSubscriptionUpdated: async (payload) => {
    const sub = payload.data;

    await db.update(subscription)
      .set({
        status: sub.status,
        periodEnd: new Date(sub.current_period_end * 1000),
        cancelAtPeriodEnd: sub.cancel_at_period_end,
        canceledAt: sub.canceled_at ? new Date(sub.canceled_at * 1000) : null,
      })
      .where(eq(subscription.id, sub.id));
  },

  onSubscriptionPastDue: async (payload) => {
    const sub = payload.data;

    // Update status
    await db.update(subscription)
      .set({ status: "past_due" })
      .where(eq(subscription.id, sub.id));

    // Send email notification
    const org = await db.query.organization.findFirst({
      where: eq(organization.id, sub.metadata.organizationId),
      with: { members: { where: eq(member.role, "owner") } }
    });

    const ownerEmail = org?.members[0]?.email;
    if (ownerEmail) {
      await sendEmailTemplate({
        to: ownerEmail,
        subject: "Payment Failed - Action Required",
        template: PaymentFailedEmail({
          portalUrl: `${process.env.BETTER_AUTH_URL}/dashboard/settings/billing`
        }),
      });
    }

    // TODO: Create in-app alert (as per user requirement)
  },

  onOrderCreated: async (payload) => {
    const order = payload.data;

    // Check if this is a renewal (subscription_cycle)
    if (order.billing_reason === "subscription_cycle") {
      console.log("Subscription renewal:", order.subscription_id);
    }
  },
});
```

### Example 4: Subscription Status Query with Organization Scope

```typescript
// Source: https://polar.sh/docs/integrate/sdk/adapters/better-auth
// File: src/server/api/utils/subscription-helpers.ts

import { authClient } from "@/server/better-auth/client";

export async function getOrganizationSubscriptionStatus(organizationId: string) {
  // CRITICAL: Must pass referenceId for organization subscriptions
  const { data: subscriptions } = await authClient.customer.subscriptions.list({
    query: {
      page: 1,
      limit: 10,
      active: true,
      referenceId: organizationId
    }
  });

  const activeSub = subscriptions?.items?.[0];

  if (!activeSub) {
    return {
      hasAccess: false,
      isTrialing: false,
      requiresUpgrade: true,
      plan: null,
    };
  }

  return {
    hasAccess: activeSub.status === "active" || activeSub.status === "trialing",
    isTrialing: activeSub.status === "trialing",
    requiresUpgrade: false,
    plan: activeSub.product.name.toLowerCase(),
    daysLeftInTrial: activeSub.trial_end
      ? Math.ceil((activeSub.trial_end * 1000 - Date.now()) / (1000 * 60 * 60 * 24))
      : null,
  };
}
```

## State of the Art

| Old Approach (Stripe) | Current Approach (Polar) | When Changed | Impact |
|----------------------|-------------------------|--------------|--------|
| Payment processor only | Complete billing infrastructure | Polar launched 2023-2024 | Must handle own tax compliance vs automated MoR |
| Manual tax calculation | Automatic global tax handling | Polar as MoR | Eliminates need for Stripe Tax product + manual filing |
| Custom billing portal | Hosted customer portal | Built-in feature | Reduces custom UI development by ~50% |
| Separate customer creation | Automatic BetterAuth integration | `@polar-sh/better-auth` plugin 2025 | Single `createCustomerOnSignUp` flag replaces manual sync |
| Stripe Checkout redirect | Embedded iframe checkout | PolarEmbedCheckout class | Better UX - users stay within app |
| Complex webhook routing | Typed webhook handlers | Webhooks plugin 2025 | Type-safe event handling with granular callbacks |

**Deprecated/outdated:**
- **Stripe Billing Portal:** Polar's hosted portal provides equivalent functionality (subscription management, invoice access, payment method updates) without custom integration
- **Manual dunning logic:** Polar's built-in smart retry obsoletes custom retry schedules; only `subscription.past_due` webhook needs handling
- **Tax compliance services:** If using Stripe, third-party tax tools (Avalara, TaxJar) were needed; Polar MoR status eliminates this entirely

**Pricing model shift:**
- Stripe: ~2.9% + 30¢ + Billing ($5-10/mo) + Tax (~$100/mo) = Complex
- Polar: 4% + 40¢ flat (includes MoR) = Simpler, predictable for small SaaS

## Open Questions

Things that couldn't be fully resolved:

### 1. Polar BetterAuth Plugin Production Stability

**What we know:**
- Plugin exists and is actively maintained
- Official documentation from both Polar and BetterAuth
- Community examples available

**What's unclear:**
- Production usage maturity (plugin relatively new, late 2025)
- Edge case handling (what happens if Polar API is down during signup?)
- Migration tooling for Stripe → Polar data transfer (not needed for this project but worth noting)

**Recommendation:** Test thoroughly in sandbox environment, implement graceful degradation (e.g., if Polar customer creation fails during signup, log error but allow account creation, retry later via webhook). Monitor BetterAuth + Polar GitHub issues for any critical bugs before production deployment.

**Confidence:** MEDIUM - Plugin is official but relatively new

### 2. Embedded Checkout UX on Mobile

**What we know:**
- Polar supports embedded iframe checkout
- Desktop integration patterns well-documented
- Mobile responsive checkout exists

**What's unclear:**
- Mobile iframe behavior in different browsers (iOS Safari, Android Chrome)
- Whether to use modal overlay vs inline embed on small screens
- Payment method UX on mobile (card scanning, Apple Pay, Google Pay support)

**Recommendation:** Test checkout flow on multiple mobile devices during sandbox phase. Consider fallback to hosted checkout URL on mobile if embedded experience degrades. Polar's `PolarEmbedCheckout` class supports both patterns.

**Confidence:** MEDIUM - Need hands-on testing to validate mobile UX

### 3. Historical Stripe Data Preservation Strategy

**What we know:**
- Current database has `stripeCustomerId` and `stripeSubscriptionId` columns
- No existing paying customers to migrate
- User requirement defers decision to Claude's discretion

**What's unclear:**
- Whether there's value in preserving Stripe columns for future audit needs
- If Stripe webhooks ever created subscription records that should be retained
- Cleanup timing (immediate vs staged removal)

**Recommendation:**
- **Option A (Conservative):** Rename to `stripeCustomerId_deprecated` and `stripeSubscriptionId_deprecated`, preserve for 90 days, remove if unused
- **Option B (Aggressive):** Drop columns immediately via migration since no paying customers exist

**Recommended:** Option A - Minimal cost to preserve, provides rollback safety if issues discovered post-deployment

**Confidence:** HIGH on technical approach, LOW on business requirement priority

### 4. Welcome Page Content and Flow

**What we know:**
- User requirement: Redirect to "Welcome to Pro" page after successful payment
- Page should include "next steps"

**What's unclear:**
- Specific content: onboarding checklist? Feature tour? Direct to dashboard?
- Whether to show different content for Basic vs Pro plans
- Timing: Immediate redirect or confirmation email first?

**Recommendation:** Create simple welcome page with:
- Confirmation message ("You're now on [Plan]!")
- Key features unlocked (bullet list)
- Primary CTA: "Go to Dashboard"
- Secondary CTA: "View Billing Details"
- Defer complex onboarding flows to post-MVP

**Confidence:** LOW - Design decision best made during implementation phase

## Sources

### Primary (HIGH confidence)

- [Polar Official Documentation - Introduction](https://polar.sh/docs/introduction)
- [Polar BetterAuth Integration Guide](https://polar.sh/docs/integrate/sdk/adapters/better-auth)
- [BetterAuth Polar Plugin Documentation](https://www.better-auth.com/docs/plugins/polar)
- [Polar Webhook Events Reference](https://polar.sh/docs/integrate/webhooks/events)
- [Polar Next.js Integration Guide](https://polar.sh/docs/guides/nextjs)
- [Polar Sandbox Environment Documentation](https://polar.sh/docs/integrate/sandbox)
- [Polar Customer Portal Documentation](https://polar.sh/docs/features/customer-portal)
- [Polar Embedded Checkout Documentation](https://polar.sh/docs/features/checkout/embed)

### Secondary (MEDIUM confidence)

- [Polar vs Stripe Comparison](https://polar.sh/resources/comparison/stripe)
- [Buildcamp: Stripe vs Polar.sh Comparison](https://www.buildcamp.io/blogs/stripe-vs-polarsh-which-payment-platform-is-best-for-your-saas)
- [DEV Community: Polar.sh + BetterAuth for Organizations](https://dev.to/phumudzosly/polarsh-betterauth-for-organizations-1j1b)
- [Medium: How to Integrate Polar Payments in Next.js](https://medium.com/@paudelronish/how-to-integrate-polar-payments-for-subscriptions-and-one-time-payments-in-next-js-fc79da765379)

### Tertiary (LOW confidence - flagged for validation)

- [BetterAuth Issue #6845 - Turbopack Incompatibility](https://github.com/better-auth/better-auth/issues/6845) - Active issue, may be resolved by implementation phase
- [BetterAuth Issue #2254 - Customer Creation Error Handling](https://github.com/better-auth/better-auth/issues/2254) - Reported bug, workaround provided

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Official packages and documentation
- Architecture patterns: HIGH - Verified against official docs and working examples
- Common pitfalls: MEDIUM - Based on recent GitHub issues and community reports (some 2025, may be resolved)
- Embedded checkout mobile UX: LOW - Requires hands-on testing
- Production stability: MEDIUM - Plugin is new (late 2025) but officially supported

**Research date:** 2026-02-05
**Valid until:** 2026-03-05 (30 days - Polar is fast-moving, revalidate before implementation)

**Key dependencies:**
- `@polar-sh/better-auth` version compatibility with `better-auth@1.4.13`
- Next.js 16 compatibility (project uses Next.js 16.1.3)
- Turbopack compatibility issue resolution status

**Recommended pre-implementation validation:**
- Check [BetterAuth Polar plugin releases](https://www.npmjs.com/package/@polar-sh/better-auth) for updates
- Review [Polar changelog](https://github.com/polarsource/polar/releases) for breaking changes
- Test checkout flow in sandbox environment before production deployment
