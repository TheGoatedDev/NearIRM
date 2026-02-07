# Phase 17: Organisation Billing & Plan Management - Research

**Researched:** 2026-02-06
**Domain:** Organisation-scoped subscription billing, trial management, plan switching
**Confidence:** HIGH

## Summary

This phase implements organisation-level billing where each organisation has its own subscription tied to the Polar.sh payment platform. Research focused on Polar's subscription APIs, BetterAuth Polar plugin patterns, trial management, and UX patterns for permission-based access control with read-only modes.

Key findings:
- Polar.sh provides comprehensive subscription management via their JS SDK and BetterAuth plugin
- BetterAuth Polar plugin already configured in Phase 16 — this phase builds UI and business logic on top
- Organisation-scoped subscriptions use `referenceId` parameter to track purchases per org
- Trial management is automatic via Polar webhooks with configurable trial periods
- Read-only mode is standard SaaS pattern for expired subscriptions (preserve data access, block mutations)

The codebase already has:
- Polar SDK (@polar-sh/sdk v0.42.5) and BetterAuth plugin (@polar-sh/better-auth v1.8.0) installed
- Subscription schema with trial fields (trialStart, trialEnd, status)
- Organization schema with one-to-one subscription relation
- Basic subscription guards (orgGuardWithSubscription) for write operations
- Subscription status helper functions (getSubscriptionStatus, calculateTrialProgress)

**Primary recommendation:** Extend existing Polar integration with org-scoped trial auto-start, plan selection UI, permission guards for non-owners, and read-only enforcement on expired orgs.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

**Plan Selection Experience:**
- Single plan ("NearIRM Pro") with two billing intervals: monthly and yearly
- Plan selection page shows price and interval toggle only — no feature comparison list
- 14-day free trial starts automatically when an organisation is created
- During trial: show countdown with option to subscribe early
- No free tier — after trial, org must subscribe or enters read-only mode

**Plan Change Behavior:**
- Switching intervals (monthly ↔ yearly) takes effect immediately with proration
- Cancellation: org keeps access until end of current billing period, then enters read-only
- Expired/post-trial state: read-only mode — org can log in and view data but cannot create/modify alerts, policies, schedules, etc.

**Org-Member Billing Visibility:**
- Non-admin members see plan name + status only (e.g., "Pro Plan (Active)" or "Trial: 8 days left")
- No pricing, invoices, or management controls visible to non-admins
- Trial/expiry banner visible to ALL members (not just admins)
- Non-admin banner CTA: "Ask your organisation admin to subscribe" (no link to billing page)
- Only the org owner can manage billing (select/change plan, access Polar portal) — not any admin role

**Subscription Ownership:**
- Each organisation has its own independent subscription
- One subscription per org — if a user owns multiple orgs, each pays separately
- Trial is per-org (auto-starts on org creation)
- No migration needed for existing subscriptions — no active subs exist, treat any dev subs as disposable

### Claude's Discretion

**Plan Selection Location:**
- Whether plan selection lives on a dedicated billing page or inline in org settings (pick based on existing patterns)
- Recommendation: Inline in org settings (existing pattern from Phase 16 has billing in `/dashboard/settings/organization`)

**Plan Change Confirmation:**
- Whether to show a confirmation dialog before plan change (pick best UX approach)
- Recommendation: Show confirmation dialog for plan changes and cancellations (prevents accidental changes)

### Deferred Ideas (OUT OF SCOPE)

None — discussion stayed within phase scope

</user_constraints>

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @polar-sh/sdk | ^0.42.5 | Polar API client | Official Polar TypeScript SDK for subscription management |
| @polar-sh/better-auth | ^1.8.0 | BetterAuth Polar plugin | Official Polar integration with BetterAuth for checkout/portal/webhooks |
| better-auth | ^1.4.13 | Authentication framework | Project's auth solution with organization plugin |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| date-fns | ^4.1.0 | Date formatting and calculations | Already used for trial countdown, period formatting |
| @radix-ui/react-dialog | ^1.1.15 | Confirmation dialogs | Plan change confirmations |
| @radix-ui/react-alert-dialog | ^1.1.15 | Destructive action alerts | Cancellation warnings |
| sonner | ^2.0.7 | Toast notifications | User feedback for subscription changes |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Polar.sh | Stripe | Project already migrated to Polar in Phase 16 (better BetterAuth integration) |
| Trial auto-start on org create | Manual trial activation | Auto-start reduces friction (user decision, locked in CONTEXT.md) |

**Installation:**

No new packages required — all dependencies already installed in Phase 16.

## Architecture Patterns

### Recommended Project Structure

```
src/
├── server/
│   ├── api/
│   │   ├── routers/
│   │   │   ├── billing.ts              # New: org billing operations
│   │   │   ├── org-guard.ts            # Existing: extend with owner-only guard
│   │   └── utils/
│   │       ├── subscription-helpers.ts # Existing: extend with trial creation
│   ├── better-auth/
│   │   ├── config.ts                   # Existing: add trial auto-start hook
├── app/
│   ├── (dashboard)/
│   │   ├── dashboard/
│   │   │   ├── settings/
│   │   │   │   ├── organization/
│   │   │   │   │   ├── page.tsx        # Existing: add plan selection UI
│   │   │   │   ├── _components/
│   │   │   │   │   ├── subscription-status-banner.tsx  # Existing: extend for trial
│   │   │   │   │   ├── plan-selection.tsx              # New: monthly/yearly toggle
│   │   │   │   │   ├── trial-status-card.tsx           # New: countdown widget
│   │   │   │   │   ├── expired-banner.tsx              # New: read-only alert
```

### Pattern 1: Organization-Scoped Subscriptions

**What:** Use `referenceId` parameter to associate subscriptions with organizations instead of users.

**When to use:** All checkout, subscription queries, and webhook handling for organization billing.

**Example:**
```typescript
// Source: Context7 BetterAuth Polar plugin docs
// https://github.com/better-auth/better-auth/blob/canary/docs/content/docs/plugins/polar.mdx

// Client-side checkout with organization reference
const organizationId = (await authClient.organization.list())?.data?.[0]?.id;

await authClient.checkout({
  slug: 'monthly', // or 'yearly'
  referenceId: organizationId // Links subscription to org
});

// Server-side: Query subscriptions by organization
const { data: subscriptions } = await authClient.customer.subscriptions.list({
  query: {
    referenceId: organizationId,
    active: true
  }
});
```

### Pattern 2: Trial Auto-Start on Organization Creation

**What:** Create a trial subscription automatically when an organization is created using BetterAuth organization hooks.

**When to use:** In BetterAuth config's `afterCreateOrganization` hook.

**Example:**
```typescript
// Source: BetterAuth organization plugin pattern + Polar subscription APIs
// https://context7.com/polarsource/polar-js/llms.txt

organization({
  organizationHooks: {
    afterCreateOrganization: async ({ organization }) => {
      // Create trial subscription via Polar API
      const trialEndDate = new Date();
      trialEndDate.setDate(trialEndDate.getDate() + 14);

      await db.insert(subscription).values({
        id: createId(),
        referenceId: organization.id,
        plan: 'trial',
        status: 'trialing',
        trialStart: new Date(),
        trialEnd: trialEndDate,
        periodStart: new Date(),
        periodEnd: trialEndDate,
        cancelAtPeriodEnd: false,
      });

      // Send trial started email
      await sendTrialStartedEmail({
        organizationId: organization.id,
        trialEndsAt: trialEndDate
      });
    }
  }
})
```

### Pattern 3: Owner-Only Billing Access Guard

**What:** Create a tRPC middleware that verifies the user is the organization owner before allowing billing operations.

**When to use:** All billing management procedures (start trial, change plan, cancel, access portal).

**Example:**
```typescript
// Source: Existing org-guard.ts pattern + tRPC middleware best practices
// https://trpc.io/docs/v9/middlewares

export const orgOwnerGuard = publicProcedure
  .input(z.object({ organizationId: z.string() }))
  .use(async ({ input, next, ctx }) => {
    if (!ctx.session?.user?.id) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }

    const membership = await db.query.member.findFirst({
      where: and(
        eq(member.organizationId, input.organizationId),
        eq(member.userId, ctx.session.user.id)
      ),
    });

    if (!membership || membership.role !== "owner") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only organization owners can manage billing"
      });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.session.user,
        organizationId: input.organizationId,
        isOwner: true,
      },
    });
  });
```

### Pattern 4: Read-Only Mode Enforcement

**What:** Check subscription status in write-operation guards and reject mutations for expired organizations.

**When to use:** All create/update/delete procedures that modify organization data.

**Example:**
```typescript
// Source: Existing orgGuardWithSubscription pattern + subscription-helpers.ts
// /Users/thomasburridge/Projects/Personal/near-irm/src/server/api/routers/org-guard.ts

export const orgGuardWithSubscription = orgGuard.use(
  async ({ input, next, ctx }) => {
    const { hasAccess, subscription, requiresUpgrade } =
      await getSubscriptionStatus(input.organizationId);

    if (!hasAccess) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: requiresUpgrade
          ? "Your trial has expired. Please upgrade to continue."
          : "This organization requires an active subscription."
      });
    }

    return next({
      ctx: {
        ...ctx,
        organizationId: input.organizationId,
        subscription,
      },
    });
  }
);
```

### Pattern 5: Trial Status Banner Component

**What:** Visible banner at top of dashboard showing trial countdown or expired state with appropriate CTAs.

**When to use:** Render conditionally on all dashboard pages based on subscription status.

**Example:**
```typescript
// Source: Existing subscription-status-banner.tsx + banner UX patterns
// https://polaris-react.shopify.com/components/feedback-indicators/banner

export function TrialStatusBanner({
  subscription,
  isOwner
}: TrialStatusBannerProps) {
  if (!subscription || subscription.status !== 'trialing') return null;

  const daysLeft = Math.ceil(
    (subscription.trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  return (
    <Card className="border-l-4 border-l-amber-500 bg-amber-50">
      <CardContent className="flex items-center justify-between py-4">
        <div className="flex items-center gap-3">
          <Clock className="size-5" />
          <span className="font-medium">
            Trial: {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
          </span>
        </div>
        {isOwner ? (
          <Button onClick={() => router.push('/dashboard/settings/organization')}>
            Subscribe Now
          </Button>
        ) : (
          <span className="text-sm text-muted-foreground">
            Ask your organization admin to subscribe
          </span>
        )}
      </CardContent>
    </Card>
  );
}
```

### Pattern 6: Plan Selection UI with Interval Toggle

**What:** Simple monthly/yearly toggle with price display and subscribe button (no feature comparison).

**When to use:** Organization settings page for billing management.

**Example:**
```typescript
// Source: User requirements + existing pricing page pattern
// /Users/thomasburridge/Projects/Personal/near-irm/src/app/(public)/pricing/page.tsx

export function PlanSelection({ organizationId }: PlanSelectionProps) {
  const [interval, setInterval] = useState<'monthly' | 'yearly'>('monthly');
  const price = interval === 'monthly' ? PRICING.monthly : PRICING.annual;

  const handleSubscribe = async () => {
    const result = await authClient.checkout({
      slug: interval,
      referenceId: organizationId
    });

    if (result.data?.url) {
      window.location.href = result.data.url;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>NearIRM Pro</CardTitle>
        <CardDescription>
          Full access to all features
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-3xl font-bold">${price}</span>
          <Select value={interval} onValueChange={setInterval}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="yearly">Yearly (save {PRICING.savings}%)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={handleSubscribe} className="w-full">
          Subscribe
        </Button>
      </CardContent>
    </Card>
  );
}
```

### Anti-Patterns to Avoid

- **User-level subscriptions:** Don't tie subscriptions to individual users — always use organizationId as referenceId
- **Client-side permission checks only:** Always enforce owner-only billing access on the server (tRPC middleware)
- **Immediate trial termination:** Don't block access immediately on trial end — Polar handles grace periods via subscription status
- **Hard-coding product IDs:** Use environment variables (POLAR_PRODUCT_ID_MONTHLY/YEARLY) for different environments
- **Ignoring webhook events:** Don't rely solely on client-side status — Polar webhooks update subscription state asynchronously

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Subscription state management | Custom subscription status tracking | Polar webhooks + subscription table | Polar handles state transitions, billing cycles, proration automatically |
| Payment processing | Custom Stripe/payment integration | Polar checkout + portal | Polar provides hosted checkout, portal, tax compliance, dunning |
| Trial tracking | Manual trial expiration cron jobs | Polar subscription status | Polar tracks trial end dates and transitions to active/canceled automatically |
| Proration calculation | Custom proration logic for plan changes | Polar subscription.update() | Polar calculates proration for mid-cycle changes |
| Invoice generation | Custom invoice PDFs | Polar customer portal | Polar generates invoices, provides download links in portal |
| Payment retry logic | Custom dunning flow | Polar payment retry | Polar handles failed payment retries with configurable dunning settings |

**Key insight:** Polar handles the entire subscription lifecycle — this phase focuses on UX, permissions, and organization-scoping, not payment infrastructure.

## Common Pitfalls

### Pitfall 1: Forgetting to Check Owner Role Before Billing Operations

**What goes wrong:** Non-owner organization members access billing pages and attempt to change plans.

**Why it happens:** Existing orgGuard only checks membership, not owner role.

**How to avoid:**
- Create separate orgOwnerGuard middleware for billing routes
- Hide billing management UI from non-owners (check role in component)
- Show "Contact your admin" message to non-owners

**Warning signs:**
- Non-owners see "Manage Billing" button
- TRPC errors when non-owners attempt plan changes
- Polar checkout initiated by non-owners

### Pitfall 2: Not Handling Subscription State Transitions

**What goes wrong:** UI shows stale subscription status after Polar webhook updates.

**Why it happens:** Client-side queries cached, webhooks update DB asynchronously.

**How to avoid:**
- Invalidate subscription queries after checkout success
- Poll subscription status on settings page mount
- Use optimistic updates for plan changes

**Warning signs:**
- User subscribes but dashboard still shows trial
- Trial countdown doesn't update after subscription
- Expired banner appears despite active subscription

### Pitfall 3: Blocking Read Access on Expiration

**What goes wrong:** Users locked out of org completely when subscription expires, can't access historical data.

**Why it happens:** Using orgGuardWithSubscription on all routes including read operations.

**How to avoid:**
- Use orgGuardWithSubscription ONLY on create/update/delete procedures
- Use plain orgGuard for read procedures (list, get)
- Show expired banner but allow data viewing

**Warning signs:**
- Users redirected to billing page when viewing alerts
- Historical data inaccessible after trial ends
- Support tickets about "locked out" users

### Pitfall 4: Trial Not Auto-Starting on Organization Creation

**What goes wrong:** New organizations have no subscription record, immediate upgrade required.

**Why it happens:** afterCreateOrganization hook not creating subscription.

**How to avoid:**
- Implement trial creation in afterCreateOrganization hook
- Add database transaction to ensure atomic org + subscription creation
- Send trial confirmation email after creation

**Warning signs:**
- New orgs show "No subscription" immediately
- Users can't access features after signup
- allowUserToCreateOrganization logic fails (checks for active subs)

### Pitfall 5: Hardcoding 14-Day Trial Period

**What goes wrong:** Can't adjust trial length per product or promotion without code changes.

**Why it happens:** Trial period hardcoded in organization creation hook.

**How to avoid:**
- Read trial period from environment variable or config
- Polar products support trial periods — sync with Polar product config
- Consider storing default trial period in database

**Warning signs:**
- Different trial lengths in Polar vs database
- Marketing promotions require code deploy
- Trial period inconsistent across environments

### Pitfall 6: Not Handling Plan Downgrades

**What goes wrong:** Users switch from yearly to monthly but expect immediate refund or credit.

**Why it happens:** Polar proration not communicated to user before change.

**How to avoid:**
- Show confirmation dialog explaining proration behavior
- Use Polar's preview API to show prorated amount before confirming
- Link to support for refund questions

**Warning signs:**
- User support tickets about "unexpected charges"
- Confusion about when plan change takes effect
- Users cancel entirely instead of downgrading

## Code Examples

Verified patterns from official sources:

### List Organization Subscriptions

```typescript
// Source: Context7 Polar JS SDK documentation
// https://context7.com/polarsource/polar-js/llms.txt

import { Polar } from "@polar-sh/sdk";

const polar = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN,
});

async function getOrgSubscription(organizationId: string) {
  try {
    const result = await polar.subscriptions.list({
      organizationId: "polar_org_id", // Your Polar organization ID (not customer org)
      // Filter by referenceId to get subscriptions for specific customer org
      limit: 50,
      page: 1,
    });

    for await (const page of result) {
      if (page.ok) {
        // Find subscription with matching referenceId in metadata
        const orgSub = page.value.items.find(sub =>
          sub.metadata?.referenceId === organizationId
        );
        return orgSub;
      }
    }
  } catch (error) {
    console.error("Failed to list subscriptions:", error);
    throw error;
  }
}
```

### Update Subscription (Change Plan)

```typescript
// Source: Context7 Polar JS SDK documentation
// https://context7.com/polarsource/polar-js/llms.txt

async function changePlan(subscriptionId: string, newPriceId: string) {
  try {
    const result = await polar.subscriptions.update({
      id: subscriptionId,
      subscriptionUpdate: {
        productPriceId: newPriceId, // New monthly or yearly price ID
      },
    });

    if (result.ok) {
      console.log("Subscription updated:", result.value);
      // Proration handled automatically by Polar
      return result.value;
    }
  } catch (error) {
    console.error("Failed to update subscription:", error);
    throw error;
  }
}
```

### Cancel Subscription at Period End

```typescript
// Source: Context7 Polar JS SDK documentation
// https://context7.com/polarsource/polar-js/llms.txt

async function cancelSubscription(subscriptionId: string) {
  try {
    // Cancel at period end (user keeps access until billing period ends)
    const result = await polar.customerPortal.subscriptions.cancel(
      { customerSession: "session_token" },
      { id: subscriptionId }
    );

    if (result.ok) {
      console.log("Subscription will cancel at:", result.value.cancelAtPeriodEnd);
      return result.value;
    }
  } catch (error) {
    console.error("Failed to cancel subscription:", error);
    throw error;
  }
}
```

### Check Subscription Access

```typescript
// Source: Existing subscription-helpers.ts + Context7 patterns
// /Users/thomasburridge/Projects/Personal/near-irm/src/server/api/utils/subscription-helpers.ts

export async function getSubscriptionStatus(organizationId: string) {
  // Bypass for development
  if (env.BYPASS_SUBSCRIPTION_CHECK) {
    return {
      hasAccess: true,
      subscription: null,
      isTrialing: false,
      daysLeftInTrial: null,
      requiresUpgrade: false,
    };
  }

  const sub = await db.query.subscription.findFirst({
    where: eq(subscription.referenceId, organizationId),
  });

  if (!sub) {
    return {
      hasAccess: false,
      subscription: null,
      isTrialing: false,
      daysLeftInTrial: null,
      requiresUpgrade: true,
    };
  }

  const isTrialing =
    sub.status === "trialing" && sub.trialEnd && sub.trialEnd > new Date();

  const daysLeftInTrial =
    isTrialing && sub.trialEnd
      ? Math.ceil((sub.trialEnd.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
      : null;

  const hasAccess = sub.status === "active" || isTrialing;

  return {
    hasAccess,
    subscription: sub,
    isTrialing,
    daysLeftInTrial,
    requiresUpgrade: !hasAccess,
  };
}
```

### Webhook Handler for Subscription Events

```typescript
// Source: BetterAuth Polar plugin webhook configuration
// /Users/thomasburridge/Projects/Personal/near-irm/src/server/better-auth/config.ts

webhooks({
  secret: env.POLAR_WEBHOOK_SECRET,
  onSubscriptionCreated: async (payload) => {
    console.log("Subscription created:", payload.data.id);
    // Subscription already in DB from checkout — no action needed
  },
  onSubscriptionUpdated: async (payload) => {
    console.log("Subscription updated:", payload.data.id);
    // Update subscription record in database
    await db
      .update(subscription)
      .set({
        status: payload.data.status,
        periodStart: new Date(payload.data.current_period_start),
        periodEnd: new Date(payload.data.current_period_end),
        cancelAtPeriodEnd: payload.data.cancel_at_period_end ?? false,
      })
      .where(eq(subscription.id, payload.data.id));
  },
  onSubscriptionCanceled: async (payload) => {
    console.log("Subscription canceled:", payload.data.id);
    // Mark as canceled (user keeps access until period end)
    await db
      .update(subscription)
      .set({
        status: "canceled",
        canceledAt: new Date(),
        cancelAt: payload.data.cancel_at
          ? new Date(payload.data.cancel_at)
          : null,
      })
      .where(eq(subscription.id, payload.data.id));
  },
  onOrderPaid: async (payload) => {
    console.log("Order paid:", payload.data.id);
    // Handle subscription renewals, one-time purchases
  },
})
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Stripe with custom integration | Polar.sh with BetterAuth plugin | Phase 16 (Feb 2026) | Simpler integration, better auth, no publishable key needed |
| User-level subscriptions | Organization-level subscriptions | Phase 17 | Aligns with team-based SaaS model |
| Manual trial activation | Auto-start on org creation | Phase 17 | Reduces friction, improves onboarding |
| Subscription blocking on expiry | Read-only mode on expiry | Phase 17 | Better UX, preserves historical data access |

**Deprecated/outdated:**
- Stripe columns in schema: marked `_deprecated`, scheduled for removal 2026-05-05
- User-level billing: Phase 16 kept user.stripeCustomerId for backwards compat, Phase 17 fully org-scoped

## Open Questions

### 1. Should trial email be sent immediately or delayed?

**What we know:**
- Trial starts automatically on org creation
- Users just signed up, likely checking email already
- Trial confirmation email exists (trial-started-email.tsx)

**What's unclear:**
- Whether immediate email feels spammy after signup email
- If users prefer summary email with trial + setup tips

**Recommendation:**
- Send trial email immediately (user expectation set by "14-day free trial" messaging)
- Combine with onboarding tips to add value
- Track email open rates and adjust if engagement low

### 2. How to handle abandoned trial activations if auto-start fails?

**What we know:**
- afterCreateOrganization hook creates trial
- Hook could fail due to DB errors, network issues
- Organization would exist without subscription

**What's unclear:**
- Whether to retry automatically
- How to notify user of activation failure
- If admin dashboard needed to manually activate trials

**Recommendation:**
- Wrap trial creation in try-catch, log errors
- Add background job to detect orgs without subscriptions
- Show "Activate Trial" button in UI if no subscription found
- Alert admin via monitoring if failure rate exceeds threshold

### 3. Should plan changes be instant or scheduled for next period?

**What we know:**
- User requirement: "takes effect immediately with proration"
- Polar supports immediate changes with proration
- Downgrades might feel unfair if charged immediately

**What's unclear:**
- User expectation for downgrades (immediate vs end of period)
- Whether to offer both options (immediate vs scheduled)

**Recommendation:**
- Implement immediate changes as specified (matches user requirement)
- Show preview of proration before confirming
- Add "scheduled change" option in future iteration if users request it

### 4. What happens to organization data after extended expiration?

**What we know:**
- Read-only mode preserves data access
- User requirement: orgs need historical alerts even if expired
- No data deletion requirement specified

**What's unclear:**
- Whether to ever delete inactive org data
- If extended expiration should trigger warnings
- Compliance requirements for data retention

**Recommendation:**
- Keep data indefinitely in read-only mode (matches user requirement)
- Add "Archive Organization" feature in future for owner-initiated deletion
- Review data retention policy with legal/compliance before production

### 5. Should we track plan change history for analytics?

**What we know:**
- Polar webhooks fire on all subscription changes
- Useful for churn analysis, pricing optimization
- No explicit requirement for history tracking

**What's unclear:**
- Whether to store full history vs just current state
- If analytics team needs this data

**Recommendation:**
- Log all webhook events to separate audit table for analytics
- Keep current subscription state in main subscription table
- Review with product team for specific analytics needs

## Sources

### Primary (HIGH confidence)

- [Polar JS SDK Documentation](https://context7.com/polarsource/polar-js/llms.txt) - Subscription management APIs, webhooks
- [BetterAuth Polar Plugin Documentation](https://github.com/better-auth/better-auth/blob/canary/docs/content/docs/plugins/polar.mdx) - Organization-scoped checkout, portal integration
- [Polar Trials Feature Documentation](https://polar.sh/docs/features/trials) - Trial period configuration, abuse prevention
- Existing codebase:
  - `/src/server/better-auth/config.ts` - Polar plugin configuration, webhook handlers
  - `/src/server/db/schema/better-auth.ts` - Subscription and organization schema
  - `/src/server/api/routers/org-guard.ts` - Organization permission guards
  - `/src/server/api/utils/subscription-helpers.ts` - Subscription status helpers
  - `/src/app/(dashboard)/dashboard/settings/organization/page.tsx` - Existing billing UI

### Secondary (MEDIUM confidence)

- [Polar.sh Subscription Billing Feature Page](https://polar.sh/features/products) - General platform capabilities
- [Polar.sh Customer Management](https://polar.sh/features/customers) - Customer lifecycle, portal
- [Polar.sh + BetterAuth for Organizations - DEV Community](https://dev.to/phumudzosly/polarsh-betterauth-for-organizations-1j1b) - Community implementation guide
- [Microsoft Learn: Managing SaaS Subscription Lifecycle](https://learn.microsoft.com/en-us/partner-center/marketplace-offers/pc-saas-fulfillment-life-cycle) - Read-only mode patterns
- [Next.js Middleware Authentication Guide](https://www.hashbuilds.com/articles/next-js-middleware-authentication-protecting-routes-in-2025) - Permission guard patterns
- [tRPC Middlewares Documentation](https://trpc.io/docs/v9/middlewares) - Middleware composition
- [Shopify Polaris Banner Component](https://polaris-react.shopify.com/components/feedback-indicators/banner) - Banner UX patterns

### Tertiary (LOW confidence)

- [Carbon Design System Notification Pattern](https://carbondesignsystem.com/patterns/notification-pattern/) - General notification UX
- [Website Notification Banner Best Practices](https://userguiding.com/blog/website-notification-banner) - CTA placement, dismissibility

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - All packages already installed and configured in Phase 16
- Architecture: HIGH - Existing codebase provides clear patterns, Polar docs comprehensive
- Pitfalls: HIGH - Common SaaS billing pitfalls well-documented, org-specific patterns clear from existing code
- Code examples: HIGH - Official Polar SDK and BetterAuth docs, existing codebase as reference

**Research date:** 2026-02-06
**Valid until:** 60 days (stable billing APIs, well-established patterns)

**Notes:**
- Phase 16 laid excellent foundation — this phase is primarily UI and business logic
- User decisions are clear and specific — low ambiguity in requirements
- Codebase already has subscription guards and helpers — extend, don't rebuild
- Polar handles payment complexity — focus on UX and organization-scoping
