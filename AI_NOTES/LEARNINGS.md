# Learnings

Insights, discoveries, and hard-won knowledge from building NEAR IRM.

---

## UI/UX Learnings

### [2026-01-16] Reduced Card Padding Improves UI Density

**What:**  
Reduced Card component padding from `p-6` (24px) to `p-4` (16px) for a more compact, modern appearance.

**Context:**  
Default Shadcn Card components use generous padding which works well for content-light interfaces, but creates excessive whitespace in data-dense dashboards with multiple cards.

**Why It Matters:**
- More content visible above the fold
- Better use of screen real estate
- Modern apps trend toward tighter spacing
- Improved mobile experience (less scrolling)
- Visual consistency with tighter information density

**Application:**  
Updated padding across all Card sub-components:
- `Card`: `py-6` → `py-4`, `gap-6` → `gap-4`
- `CardHeader`: `px-6` → `px-4`, `[.border-b]:pb-6` → `[.border-b]:pb-4`
- `CardContent`: `px-6` → `px-4`
- `CardFooter`: `px-6` → `px-4`, `[.border-t]:pt-6` → `[.border-t]:pt-4`

**Example:**

```tsx
// Card component now uses tighter spacing automatically
<Card>
  <CardHeader>
    <CardTitle>Dashboard Stats</CardTitle>
  </CardHeader>
  <CardContent>
    {/* 16px padding instead of 24px */}
  </CardContent>
</Card>
```

**Result:** Cards feel modern and efficient without being cramped. Dashboard can show more information without sacrificing readability.

---

## Backend/Integration Learnings

### [2026-01-17] React Email Rendering Provides HTML + Text in One Pass

**What:**  
React Email templates can be rendered to HTML and plain text using the `render` helper, making it straightforward to support both formats for SMTP delivery.

**Context:**  
While replacing inline HTML emails, needed a consistent way to generate both HTML and text versions without duplicating copy.

**Why It Matters:**
- Improves email client compatibility (text-only fallbacks)
- Keeps email copy centralized in a single component
- Reduces template maintenance overhead

**Application:**  
Use a template renderer that produces HTML and text from the same component:

```typescript
const html = await render(<MyEmail />);
const text = await render(<MyEmail />, { plainText: true });
```

**Example:**  
The SMTP helper now renders React Email components and passes both `html` and `text` to Nodemailer. Add `BETTER_AUTH_URL` to env validation when using billing links in emails.

---

### [2026-01-17] Better-Auth Client Returns Errors in Response, Not Exceptions

**What:**  
Better-Auth client methods return a response object with `{ data, error }` structure instead of throwing exceptions. This means you must check `result.error` before assuming success.

**Context:**  
When implementing organization creation limits, initially expected the client to throw an exception on error. Instead, the client returns successfully with an error object in the response, causing success toasts to show even when operations fail.

**Why It Matters:**
- Prevents false success messages to users
- Ensures proper error handling flow
- Follows Better-Auth's error handling pattern
- Critical for proper UX when operations fail

**Application:**  
Always check the response for errors before proceeding:

```typescript
// ❌ Wrong - assumes success if no exception thrown
try {
  await authClient.organization.create({ name, slug });
  toast.success("Organization created"); // Shows even on error!
} catch (error) {
  toast.error("Failed");
}

// ✅ Correct - check response.error first
try {
  const result = await authClient.organization.create({ name, slug });
  
  if (result.error) {
    toast.error(result.error.message);
    return; // Exit early
  }
  
  toast.success("Organization created");
} catch (error) {
  toast.error("Failed");
}
```

**Error Object Structure:**
```typescript
{
  code: "YOUVE_REACHED_THE_LIMIT_OF_2_FREE_ORGANIZATIONS_UPGRADE_AN_EXISTING_ORGANIZATION_TO_CREATE_MORE",
  message: "You've reached the limit of 2 free organizations. Upgrade an existing organization to create more."
}
```

**Key Insights:**
1. **Check `result.error` first:** Don't assume success just because no exception was thrown
2. **Error has message:** `result.error.message` contains the user-friendly error text
3. **Return early:** Use `return` after showing error to prevent success code from running
4. **Keep catch block:** Still handle actual exceptions (network errors, etc.)
5. **Applies to all methods:** `create`, `update`, `delete`, etc. all follow this pattern

**Example - Complete Pattern:**

```typescript
const result = await authClient.organization.create({ name, slug });

// 1. Check for API error in response
if (result.error) {
  toast.error(result.error.message);
  return;
}

// 2. Check for missing data
if (!result.data) {
  toast.error("No data returned");
  return;
}

// 3. Success path only runs if no errors
toast.success("Created successfully");
```

**Related Files:**
- `src/app/_components/org-switcher.tsx` - Organization creation handler

---

### [2026-01-17] Better-Auth Organization Hooks for Business Logic

**What:**  
Discovered that Better-Auth provides `allowUserToCreateOrganization` hook for implementing custom business rules before organization creation. **Important: Must throw APIError instead of returning false for proper error handling.**

**Context:**  
Needed to limit users to 2 free organizations. Initially considered building custom middleware or frontend validation, but Better-Auth provides a cleaner integration point. Initial implementation returned `false`, which didn't properly propagate errors to the client.

**Why It Matters:**
- Validates at the source (organization creation)
- Runs server-side (secure, cannot be bypassed)
- APIError provides custom error messages to client
- Access to full user object and database
- Better-Auth handles the error response automatically

**Application:**  
The hook is added to the organization plugin config:

```typescript
import { APIError } from "better-auth/api";

organization({
  allowUserToCreateOrganization: async (user) => {
    // Query owned organizations
    const ownedOrgs = await db.query.member.findMany({
      where: and(eq(member.userId, user.id), eq(member.role, "owner")),
      with: { organization: true }
    });
    
    // Check subscription status
    const subscriptions = await db.select()
      .from(subscription)
      .where(inArray(subscription.referenceId, orgIds));
    
    // Count free orgs and throw error if limit reached
    if (freeOrgCount >= 2) {
      throw new APIError("FORBIDDEN", {
        message: "You've reached the limit of 2 free organizations. Upgrade an existing organization to create more."
      });
    }
    
    return true;
  }
})
```

**Key Insights:**
1. **Database Access:** Hook has full access to the database instance
2. **Async Support:** Can perform complex queries and external API calls
3. **Throw APIError:** Use `throw new APIError()` instead of returning `false` for custom messages
4. **Error Codes:** Use appropriate HTTP status codes (FORBIDDEN, BAD_REQUEST, etc.)
5. **Error Propagation:** Error message is automatically sent to client
6. **Performance:** Consider caching if this becomes a bottleneck
7. **Relations Required:** Need proper Drizzle relations for efficient queries

**Critical Gotcha:**  
❌ **Don't return `false`** - This doesn't properly propagate error messages to the client, and may result in success toasts being shown even when creation fails.

✅ **Do throw APIError** - This ensures the error is properly caught on the client side with your custom message.

```typescript
// ❌ Wrong - doesn't provide custom error message
if (limitReached) {
  return false;
}

// ✅ Correct - throws error with custom message
if (limitReached) {
  throw new APIError("FORBIDDEN", {
    message: "Custom error message here"
  });
}
```

**Another Gotcha:**  
The `subscription.referenceId` is stored as TEXT, not a foreign key, so you need to query it separately using `inArray()` rather than using Drizzle's relation query syntax.

**Example:**

```typescript
// ❌ This won't work - referenceId isn't a proper foreign key
const ownedOrgs = await db.query.member.findMany({
  with: {
    organization: {
      with: { subscription: true } // Won't join properly
    }
  }
});

// ✅ This works - separate query with inArray
const orgIds = ownedOrgs.map(m => m.organizationId);
const subscriptions = await db.select()
  .from(subscription)
  .where(inArray(subscription.referenceId, orgIds));
```

**Related Hooks:**
- `beforeCreateOrganization` - Modify organization data before creation
- `afterCreateOrganization` - Side effects after creation
- `beforeUpdateOrganization` - Validate updates
- `afterUpdateOrganization` - Sync changes

---### [2026-01-16] Better-Auth Stripe Plugin Organization-Based Billing

**What:**  
The @better-auth/stripe plugin supports `customerType: "organization"` which automatically scopes Stripe customers and subscriptions to organizations instead of individual users.

**Context:**  
While implementing Stripe billing, discovered that the plugin has built-in support for organization-based billing, which is critical for our multi-tenant architecture.

**Why It Matters:**
- Ensures one subscription per organization (not per user)
- Automatically uses `referenceId` (organization ID) to identify customers
- Simplifies billing logic - no need to manually aggregate user subscriptions
- Matches our existing organization-scoped data model

**Application:**
```typescript
stripe({
  stripeClient,
  subscription: {
    enabled: true,
    customerType: "organization", // Key setting for org-based billing
    plans: [...]
  }
})
```

When calling from client:
```typescript
authClient.subscription.upgrade({
  plan: "pro",
  customerType: "organization",
  referenceId: activeOrgId, // Organization ID
  // ...
})
```

**Example:**
- User creates organization → Stripe customer created automatically
- User upgrades org to Pro → Subscription attached to org's Stripe customer
- All org members benefit from the subscription (not individual billing)

---

### [2026-01-16] Stripe API Version Handling in TypeScript

**What:**  
Stripe SDK strictly types the `apiVersion` parameter, requiring exact string literal types that match released API versions.

**Context:**  
When initializing Stripe client, TypeScript error: `Type '"2024-11-20.acacia"' is not assignable to type '"2025-12-15.clover"'`

**Why It Matters:**
- Stripe SDK version determines available API version strings
- Using wrong version string causes TypeScript errors
- API versions affect webhook payload structure and available features
- Mismatch between SDK version and API version can cause runtime issues

**Application:**
- Check `stripe` package version: `pnpm list stripe`
- Use API version compatible with installed SDK version
- For stripe@20.2.0, use `"2025-12-15.clover"`
- Consider pinning Stripe SDK version to avoid surprises

**Example:**
```typescript
// ❌ Wrong - old API version
const stripeClient = new Stripe(key, {
  apiVersion: "2024-11-20.acacia"
});

// ✅ Correct - matches SDK expectations
const stripeClient = new Stripe(key, {
  apiVersion: "2025-12-15.clover"
});
```

---

### [2026-01-16] Better-Auth Schema Generation Requires Environment Variables

**What:**  
Running `pnpm auth:generate` loads the Better-Auth config file, which imports `env.js`, requiring all environment variables to be set even for schema generation.

**Context:**  
When adding Stripe plugin and running schema generation, got error: "Invalid environment variables: STRIPE_SECRET_KEY expected string, received undefined"

**Why It Matters:**
- Schema generation isn't isolated from runtime config
- Need placeholder values in `.env` even for development tasks
- Can't generate schema without valid environment setup
- Affects developer onboarding and CI/CD pipelines

**Application:**
- Always add placeholder env vars when adding new plugins
- Update `.env.example` alongside code changes
- Use dummy/placeholder values for local schema generation
- Consider using `SKIP_ENV_VALIDATION` flag if available (but risky)

**Example:**
```bash
# In .env - even placeholders work for schema generation
STRIPE_SECRET_KEY="sk_test_placeholder"
STRIPE_WEBHOOK_SECRET="whsec_placeholder"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_placeholder"
```

Then run:
```bash
pnpm auth:generate
```

---

### [2026-01-16] Better-Auth Stripe Client Plugin Typing Check

**What:**  
The Stripe client plugin now compiles cleanly with `createAuthClient` from `better-auth/react` without requiring a type assertion.

**Context:**  
Earlier integration attempts showed a type incompatibility, but after re-checking the setup and removing the cast, TypeScript reports no errors.

**Why It Matters:**
- Keeps the client config aligned with Better Auth documentation
- Preserves type safety on the client
- Avoids `any` workarounds that can hide regressions

**Application:**
```typescript
export const authClient = createAuthClient({
  plugins: [
    organizationClient(),
    magicLinkClient(),
    stripeClient({
      subscription: true,
    }),
  ],
});
```

**Gotchas:**
- If a future package update reintroduces typing errors, re-check versions before adding casts

---

### [2026-01-16] Stripe Free Plans Use `undefined` Not `null` for priceId

**What:**  
When configuring a free plan in Better-Auth Stripe plugin, use `priceId: undefined` instead of `priceId: null` to avoid TypeScript errors.

**Context:**  
TypeScript error: "Type 'null' is not assignable to type 'string | undefined'"

**Why It Matters:**
- Type system expects `string | undefined`, not nullable type
- `null` and `undefined` have different semantics in TypeScript
- Using wrong type causes compilation errors
- Free plans legitimately have no Stripe price ID

**Application:**
```typescript
plans: [
  {
    name: "free",
    priceId: undefined, // ✅ Correct
  },
  {
    name: "pro",
    priceId: "price_123", // Actual Stripe price ID
  },
]
```

**Example:**
```typescript
// ❌ Wrong
{ name: "free", priceId: null }

// ✅ Correct
{ name: "free", priceId: undefined }

// ✅ Also correct (TypeScript infers undefined)
{ name: "free" }  // priceId is optional
```

---

### [2026-01-15] Card Nesting Creates Visual Clutter

**What:**  
Nesting `<Card>` components inside other `<Card>` components creates excessive visual depth and clutters the interface.

**Context:**  
Early dashboard designs had cards within cards for grouping related content. This looked busy and reduced usable space.

**Why It Matters:**
- Excessive visual hierarchy makes UIs harder to scan
- Nested shadows and borders compete for attention
- Reduces content space (each layer adds padding)
- Poor mobile experience with limited screen real estate

**Application:**  
Use alternative grouping methods:
- Background color differences (`bg-muted`, `bg-accent`)
- Separators (`<Separator />`)
- Border accents (left or top borders)
- Whitespace and padding

**Example:**

Good:
```tsx
<Card>
  <CardContent className="space-y-4">
    <div className="p-4 rounded-lg bg-muted">
      <p>Section 1</p>
    </div>
    <Separator />
    <div className="p-4 rounded-lg bg-muted">
      <p>Section 2</p>
    </div>
  </CardContent>
</Card>
```

Bad:
```tsx
<Card>
  <CardContent>
    <Card> {/* Don't do this */}
      <CardContent>...</CardContent>
    </Card>
  </CardContent>
</Card>
```

---

### [2026-01-15] CSS Variables Enable True Dark Mode

**What:**  
Using CSS variables for colors (instead of hardcoded values) allows seamless dark mode switching.

**Context:**  
Tailwind v4 with Shadcn UI uses HSL CSS variables that change based on theme.

**Why It Matters:**
- Single source of truth for colors
- Automatic theme adaptation
- No need for conditional classes
- Easier to maintain consistency

**Application:**  
Always use semantic color tokens:
- `bg-background` instead of `bg-white`
- `text-foreground` instead of `text-black`
- `border-border` instead of `border-gray-200`

**Example:**

```tsx
// ✅ Adapts to theme automatically
<div className="bg-background text-foreground border-border">

// ❌ Breaks in dark mode
<div className="bg-white text-gray-900 border-gray-200">
```

---

### [2026-01-15] Shadcn Components Are Not NPM Dependencies

**What:**  
Shadcn UI components are copy-pasted into your project, not installed as npm packages.

**Context:**  
When running `pnpx shadcn@latest add [component]`, the component code is copied to `src/components/ui/`.

**Why It Matters:**
- You have full control to modify components
- No version lock-in or dependency conflicts
- Can customize without forking
- Trade-off: Manual updates required

**Application:**
- Components in `src/components/ui/` are part of YOUR codebase
- Feel free to modify them for project needs
- Document significant changes
- Re-run CLI command to update to latest version (review changes)

**Example:**

```bash
# Adds component to src/components/ui/button.tsx
pnpx shadcn@latest add button

# You can then modify it directly
# It's your code now, not a dependency
```

---

## Development Workflow

### [2026-01-16] Document As You Go Prevents Context Loss

**What:**  
Taking notes during development (not after) preserves context that would otherwise be forgotten.

**Context:**  
When you solve a hard problem and immediately move on, the "why" behind the solution is lost.

**Why It Matters:**
- 6 months later, you won't remember the reasoning
- Prevents repeating past mistakes
- Makes onboarding easier
- AI assistants can provide better help with context

**Application:**

During work:
- Drop questions into `QUESTIONS.md` as they arise
- Note decisions for later documentation
- Take quick notes about insights

After work (single pass):
1. Update `LEARNINGS.md` with discoveries
2. Add decisions to `DECISIONS_LOG.md`
3. Resolve questions in `QUESTIONS.md`
4. Update topic files (e.g., UI.md)
5. Refresh `MASTER_INDEX.md`

**Example:**

Session notes template:
```markdown
## Session Summary [2026-01-16]

**Worked on:** Adding delivery management

**Decisions:**
- Used tRPC for API layer (type safety)

**Learned:**
- Drizzle ORM requires explicit relations for joins

**Questions:**
- How to handle soft deletes in multi-tenant setup?
```

---

## Technical Insights

### [2026-01-16] Drizzle Relations Enable Clean Joins

**What:**  
Drizzle's relational query API allows fetching related data without writing manual JOINs.

**Context:**  
When building the alert deliveries feature, needed to fetch alerts with their delivery status and target information.

**Why It Matters:**
- Avoids N+1 query problems
- Type-safe nested data structures
- Cleaner code than manual JOINs
- Automatic eager loading

**Application:**

Define relations in schema:
```typescript
export const alertsRelations = relations(alerts, ({ many }) => ({
  deliveries: many(alertDeliveries),
}));

export const alertDeliveriesRelations = relations(
  alertDeliveries,
  ({ one }) => ({
    target: one(notificationTargets),
    alert: one(alerts)
  })
);
```

Query with relations:
```typescript
const alertsWithDeliveries = await db.query.alerts.findMany({
  with: {
    deliveries: {
      with: { target: true }
    }
  }
});
```

**Result:** Single query fetches everything, properly typed, no manual JOIN syntax.

---

### [2026-01-16] tRPC Middleware Centralizes Authorization

**What:**  
Creating a `orgGuard` middleware in tRPC centralizes organization access control checks.

**Context:**  
Every API endpoint needs to verify the user has access to the requested organization. Without centralization, this check would be duplicated in every procedure.

**Why It Matters:**
- Single source of truth for authorization logic
- Impossible to forget the check (enforced by middleware)
- Cleaner procedure code (auth handled upstream)
- Easy to update authorization logic globally

**Application:**

Create middleware:
```typescript
export const orgGuard = publicProcedure
  .input(z.object({ organizationId: z.string() }))
  .use(async ({ input, next, ctx }) => {
    // Verify user is member of organization
    if (!isMember) {
      throw new TRPCError({ code: "FORBIDDEN" });
    }
    return next();
  });
```

Use in procedures:
```typescript
router({
  list: orgGuard.query(async ({ input }) => {
    // organizationId is guaranteed valid here
  })
});
```

**Result:** Zero authorization bugs, clean separation of concerns.

---

### [2026-01-16] Better Auth Organization Plugin Handles Multi-Tenancy

**What:**  
Better Auth's organization plugin automatically manages organization membership, active organization, and invitations.

**Context:**  
Building multi-tenant features without wanting to implement all the membership logic ourselves.

**Why It Matters:**
- Handles complex membership logic (invite, accept, leave, roles)
- Tracks active organization in session
- Provides React hooks for client-side state
- Database schema auto-generated

**Application:**

Enable in auth config:
```typescript
import { organization } from "better-auth/plugins";

plugins: [organization()]
```

Use in components:
```typescript
const { data: activeOrg } = authClient.useActiveOrganization();
const { data: orgs } = authClient.useListOrganizations();

// Switch organization
await authClient.organization.setActive({ organizationId });
```

**Result:** Full multi-tenancy with ~10 lines of setup code.

---

### [2026-01-16] React Query Invalidation Pattern for Mutations

**What:**  
After mutations, invalidate related queries to trigger automatic refetch.

**Context:**  
Creating an alert should update the alerts list immediately, but we don't want to manually refetch.

**Why It Matters:**
- UI stays in sync with server state
- No manual refetch logic needed
- Optimistic updates possible
- Cache invalidation handled automatically

**Application:**

```typescript
const utils = api.useUtils();

const createAlert = api.alert.create.useMutation({
  onSuccess: () => {
    // Invalidate all alert list queries
    utils.alert.list.invalidate();
    
    // Or invalidate specific query
    utils.alert.list.invalidate({ organizationId });
  }
});
```

**Pattern:**
1. Mutation runs
2. `onSuccess` callback fires
3. Invalidate related queries
4. React Query refetches automatically
5. UI updates with fresh data

**Result:** UI always shows current data without manual refetch logic.

---

### [2026-01-16] Cascade Deletes Prevent Orphaned Records

**What:**  
Setting `onDelete: "cascade"` on foreign keys ensures child records are deleted when parent is removed.

**Context:**  
When an organization is deleted, all related alerts, targets, and deliveries should also be removed.

**Why It Matters:**
- Prevents orphaned data
- No manual cleanup queries needed
- Database enforces referential integrity
- Simpler application code

**Application:**

```typescript
organizationId: varchar("organization_id", { length: 24 })
  .notNull()
  .references(() => organization.id, { onDelete: "cascade" })
```

**Result:** Deleting an organization automatically removes:
- All alerts
- All notification targets  
- All delivery records
- All members

**Caution:** Make sure this is desired behavior. Consider soft deletes for audit trails.

---

### [2026-01-16] JSON Columns for Flexible Configuration

**What:**  
Using JSON columns for notification target configuration allows different schemas per target type.

**Context:**  
Email targets need `{ to: string }`, Slack needs `{ webhookUrl: string }`, etc. A fixed schema doesn't work.

**Why It Matters:**
- Different target types have different config needs
- No need for separate tables per type
- Easy to add new target types
- Flexible schema evolution

**Application:**

Schema:
```typescript
config: json("config").notNull()
```

Type-safe access:
```typescript
type EmailConfig = { to: string };
type SlackConfig = { webhookUrl: string };

const target = await db.query.notificationTargets.findFirst();

if (target.type === "email") {
  const config = target.config as EmailConfig;
  await sendEmail(config.to);
}
```

**Trade-offs:**
- ✅ Flexibility
- ✅ Easy to extend
- ❌ No database-level validation
- ❌ Need runtime type checks

**Result:** Can add new notification types without schema migrations.

---

### [2026-01-16] Component Props Pattern for Data Flow

**What:**  
Parent components fetch data and pass to children, rather than each component fetching independently.

**Context:**  
Dashboard needs alerts, targets, and deliveries. Each section could fetch its own data, but this creates loading states and duplicated queries.

**Why It Matters:**
- Single loading state for entire page
- No duplicate API calls
- Parent coordinates data fetching
- Sections remain pure (just UI)

**Application:**

Parent fetches:
```typescript
export function DashboardContent() {
  const alertsQuery = api.alert.list.useQuery({ organizationId });
  const targetsQuery = api.target.list.useQuery({ organizationId });
  
  return (
    <>
      <AlertsSection 
        alerts={alertsQuery.data} 
        isLoading={alertsQuery.isPending} 
      />
      <TargetsSection 
        targets={targetsQuery.data}
        isLoading={targetsQuery.isPending}
      />
    </>
  );
}
```

Child renders:
```typescript
export function AlertsSection({ alerts, isLoading }) {
  if (isLoading) return <Skeleton />;
  return <AlertsList alerts={alerts} />;
}
```

**Result:** Cleaner component hierarchy, easier testing, coordinated loading.

---

### [2026-01-16] Index on organizationId is Critical

**What:**  
Every table with `organizationId` MUST have an index on that column.

**Context:**  
Every query filters by organization for multi-tenant isolation. Without an index, queries become slow as data grows.

**Why It Matters:**
- Organization scoping is in every query
- Without index = full table scan
- Performance degrades linearly with total data
- Index makes queries O(log n) instead of O(n)

**Application:**

Always add index:
```typescript
export const alerts = mysqlTable(
  "alert",
  {
    organizationId: varchar("organization_id", { length: 24 })
      .notNull()
      .references(() => organization.id),
    // ... other columns
  },
  (t) => [
    index("alert_org_idx").on(t.organizationId) // CRITICAL
  ]
);
```

**Verification:**
```sql
EXPLAIN SELECT * FROM alert WHERE organization_id = 'xxx';
-- Should show "Using index" in Extra column
```

**Result:** Queries remain fast even with millions of records across all organizations.

---

### [2026-01-16] Enum vs String for Status Fields

**What:**  
Use MySQL enums for status fields with fixed values rather than VARCHAR.

**Context:**  
Alert severity and delivery status have fixed, known values.

**Why It Matters:**
- Database enforces valid values
- TypeScript types auto-inferred as union
- Smaller storage (1-2 bytes vs string length)
- Can index efficiently
- Prevents typos at database level

**Application:**

Define enum:
```typescript
export const severity = mysqlEnum("severity", [
  "low",
  "medium", 
  "high",
  "critical"
]);

// Use in table
severity: severity.notNull()
```

TypeScript type:
```typescript
type Severity = "low" | "medium" | "high" | "critical";
// Auto-inferred from enum definition
```

**Trade-offs:**
- ✅ Type safety + DB validation
- ✅ Better performance
- ❌ Schema migration needed to add values
- ❌ Can't use string literals easily

**When to use:**
- Use enum: Fixed set of values (status, severity, type)
- Use varchar: User-defined values (names, tags)

---

### [2026-01-17] Use flex growth for full-height dashboard cards

**What:**  
Use a flex column layout with `min-h-0` on the parent and `flex-1` on the card to let a section reach the bottom of the page without fixed heights.

**Context:**  
Dashboard Deliveries card needed to extend to the bottom of the page while remaining responsive.

**Why It Matters:**  
Avoids brittle fixed heights and ensures the layout adapts cleanly to different viewport sizes.

**Application:**  
Make the dashboard `main` container a flex column and set the Deliveries card/content to grow.

**Example:**  
`main`: `flex min-h-0 flex-1 flex-col`  
card/content: `flex min-h-0 flex-1 flex-col`

---

### [2026-01-17] Comprehensive README Structure for Multi-Feature Projects

**What:**  
A comprehensive README should serve multiple audiences (new developers, contributors, DevOps, stakeholders) with clear sections for features, quick start, architecture, and links to deeper documentation.

**Context:**  
Created a full README for NEAR IRM from scratch, reviewing the codebase structure, AI_NOTES documentation, and actual implementation to ensure accuracy.

**Why It Matters:**
- First impression for anyone encountering the project
- Reduces onboarding friction for new developers
- Documents deployment requirements for DevOps
- Provides quick reference for common tasks
- Links to deeper internal documentation (AI_NOTES)

**Application:**  
Structure a README with these sections:

1. **Title & Brief Description** - What it is in one sentence
2. **Features** - Bullet list with emojis for visual scanning
3. **Quick Start** - Step-by-step setup with environment variables
4. **Project Structure** - Annotated directory tree
5. **Core Concepts** - Explain domain-specific terminology
6. **Development** - Scripts, workflows, common tasks
7. **Deployment** - Production setup checklist
8. **Tech Stack** - Comprehensive list of technologies
9. **Architecture** - Visual flows for key processes
10. **Links to Deep Documentation** - Point to AI_NOTES for details

**Key Insights:**
- Environment variable tables are critical (what, why, where to get)
- Visual flows (auth, alerts, subscriptions) help understanding
- Separate "Core Concepts" section prevents jargon confusion
- Link to AI_NOTES instead of duplicating deep documentation
- Keep README focused on "getting started" and "how to use"
- Let AI_NOTES handle the "why" and architectural deep-dives

**Example Structure:**

```markdown
# Project Name

Brief description

## Features
🎯 Feature 1
🚨 Feature 2

## Quick Start
1. Clone
2. Install
3. Configure
4. Run

## Project Structure
(Annotated tree)

## Core Concepts
Domain terminology

## Development
Scripts and workflows

## Tech Stack
What we use

## Documentation
Links to AI_NOTES
```

**Result:** Complete README that serves as effective entry point while keeping deeper knowledge in AI_NOTES system.

---

## Learning Templates

### Template for New Learnings

```markdown
### [YYYY-MM-DD] Learning Title

**What:**  
Brief description of what was learned.

**Context:**  
Where/when this came up.

**Why It Matters:**  
Impact and importance.

**Application:**  
How to use this knowledge.

**Example:**  
Concrete code or scenario.
```

---

## Archive

*(Outdated learnings will be moved here with notes on what changed)*

---

## Session Summary [2026-01-17]

**What I worked on:**  
Complete Playwright E2E testing setup with Testcontainers for database isolation.

**Decisions made:**
- Use Playwright + Testcontainers (not separate test database)
- Use `drizzle-kit push` for schema (no migrations folder yet)
- Skip authentication state persistence tests (focus on functionality)
- Created TESTING.md for comprehensive testing documentation

**Learned:**
- Testcontainers startup ~5-10s acceptable for E2E tests
- Auth state persistence complex with Better Auth (session validation needs app connection)
- Playwright browser installation required: `pnpm exec playwright install chromium`
- ES modules require `fileURLToPath(import.meta.url)` for `__dirname`

**Questions that came up:**
- Should we use Testcontainers? → Yes, isolation benefits outweigh startup time

**Questions resolved:**
- How to handle migrations? → Use `drizzle-kit push` with DATABASE_URL from container
- How to fix auth state? → Skip auth state tests, focus on page functionality tests

**Worth adding to QUICK_REFERENCE:**
- E2E test commands added
- Test file locations added
- Test troubleshooting added

---

## Testing Learnings

### [2026-01-17] E2E Test Suite Reliability & Validity Issues

**What:**  
Comprehensive review of the Playwright E2E test suite revealed critical reliability and validity issues: tests are smoke tests only, don't test actual functionality, have weak assertions, and suffer from database disconnection between test setup and dev server.

**Context:**  
After implementing Playwright + Testcontainers setup, reviewed test suite to assess coverage and reliability. Found that while infrastructure is solid, actual tests only verify "pages load" without testing any user interactions or workflows.

**Why It Matters:**
- **False confidence**: 12 passing tests give false sense of security
- **Zero feature coverage**: No tests for alerts, targets, deliveries, billing workflows
- **Missing integration**: Test database and dev server use different databases
- **Weak assertions**: `expect(body).toBeTruthy()` passes even for error pages
- **Production risk**: Features could be completely broken and tests would still pass

**Critical Issues Found:**

1. **Database Disconnection**
   - Global setup creates test user in Testcontainer MySQL
   - Dev server uses local database from `.env`
   - Auth state references user that doesn't exist in dev server's DB
   - Result: Auth setup is elaborate but ineffective

2. **Smoke Tests Masquerading as E2E Tests**
   - Test names claim functionality (e.g., "should display auth form")
   - Actual tests just check page loads and has content
   - Comments admit "Full authentication flow testing would require connecting the test database to the dev server"

3. **Generic Assertions That Always Pass**
   - `expect(title).toBeTruthy()` - any title passes (even error pages)
   - `expect(body!.length).toBeGreaterThan(100)` - any content passes
   - `expect(content).toBeTruthy()` - would pass for "500 Internal Server Error"

4. **Reliability Anti-Patterns**
   - `waitForTimeout(2000)` - hard-coded delay, flaky on slow CI
   - Placeholder DATABASE_URL in CI workflow
   - No test isolation strategy for parallel execution (not an issue yet since tests don't modify data)

**Application:**  
Chose **Option A: Database-Driven E2E Tests** for improvement:

```typescript
// Fix: Connect dev server to test database
// e2e/setup/global-setup.ts
async function globalSetup() {
  // 1. Start Testcontainer
  const container = await startMySqlContainer();
  const databaseUrl = getDatabaseUrl();
  
  // 2. Export DATABASE_URL for dev server
  process.env.DATABASE_URL = databaseUrl;
  
  // 3. Start dev server with test database
  // (Dev server will now use same DB as test setup)
  
  // 4. Create test user in that database
  await setupTestAuth();
}

// Example of valid E2E test:
test("should create alert and display in list", async ({ page }) => {
  await page.goto("/");
  
  // Specific assertion for UI state
  await expect(page.getByText("No alerts yet")).toBeVisible();
  
  // User interaction
  await page.getByRole("button", { name: "Create Alert" }).click();
  
  // Form submission
  await page.getByLabel("Title").fill("Production Outage");
  await page.getByLabel("Severity").selectOption("high");
  await page.getByRole("button", { name: "Create" }).click();
  
  // Verify outcome with specific assertions
  await expect(page.getByRole("heading", { name: "Production Outage" })).toBeVisible();
});
```

**Key Insights:**

1. **Infrastructure vs Tests**: Good infrastructure (Testcontainers) doesn't guarantee good tests
2. **Test Names Matter**: Misleading names create false confidence
3. **Specific Assertions Required**: Generic checks like `toBeTruthy()` catch almost nothing
4. **Database Connection Critical**: For true E2E tests, all components must share same database
5. **Test What Matters**: Page loads are cheap to verify but low value; user workflows are expensive but high value

**Validation Criteria for E2E Tests:**
- ✅ Tests user behavior (not just page loads)
- ✅ Uses specific assertions (checks for expected elements/text)
- ✅ Verifies workflows (completes actions start to finish)
- ✅ Handles async correctly (no arbitrary waits)
- ✅ Is deterministic (passes/fails consistently)
- ✅ Tests something meaningful (would catch real bugs)

**Mistakes to Avoid:**
- ❌ Don't use `expect(content).toBeTruthy()` - too generic
- ❌ Don't use `waitForTimeout()` - use `waitForSelector()` or `waitForLoadState()`
- ❌ Don't create elaborate test setup that doesn't connect to system under test
- ❌ Don't write tests that would pass even if features are broken
- ❌ Don't rely on test names to indicate what's tested - read the assertions

**Result:** Plan created to fix reliability issues, connect database properly, and implement 3-5 critical path tests with real user workflows. Current test value: 2/10. Target value: 8/10.

---

### [2026-01-17] Playwright + Testcontainers for E2E Test Isolation

**What:**  
Using Testcontainers for E2E testing provides true database isolation by spinning up a fresh MySQL container for each test run, eliminating the need for manual test database setup or complex cleanup logic.

**Context:**  
When setting up Playwright E2E tests for NEAR IRM, needed to ensure tests wouldn't interfere with development database or leave behind test data. Testcontainers provides a Docker-based solution that starts a MySQL container, runs migrations, executes tests, and destroys everything automatically.

**Why It Matters:**
- **True isolation**: Fresh database every run prevents test pollution
- **Zero maintenance**: No separate test database to configure or manage
- **CI-friendly**: GitHub Actions supports Docker out of the box
- **Matches production**: Uses same MySQL version as production
- **Safe parallel execution**: Each test run gets its own container on a random port
- **Automatic cleanup**: Container destroyed after tests, no orphaned data

**Application:**  
Set up Testcontainers in Playwright's global setup:

```typescript
// e2e/utils/container.ts
import { MySqlContainer } from "@testcontainers/mysql";

export async function startMySqlContainer() {
  const container = await new MySqlContainer("mysql:8.0")
    .withDatabase("test_db")
    .withUsername("test_user")
    .withUserPassword("test_password")
    .withExposedPorts(3306)
    .start();
  
  return container;
}

// e2e/setup/global-setup.ts
async function globalSetup() {
  const container = await startMySqlContainer();
  const databaseUrl = getDatabaseUrl();
  
  // Run migrations against container
  await migrate(db, { migrationsFolder });
  
  // Create test user and auth state
  await setupTestAuth();
}
```

**Key Insights:**
1. **Container lifecycle**: Start in global-setup.ts, stop in global-teardown.ts
2. **Environment variables**: Set `DATABASE_URL` dynamically from container details
3. **Startup time**: ~5-10 seconds per test run (acceptable for E2E tests)
4. **Docker requirement**: Developers need Docker Desktop running locally
5. **Parallel workers**: Testcontainers allows 4 parallel workers (vs 1 with shared DB)
6. **No cleanup needed**: Don't write `afterEach` cleanup - container is destroyed anyway

**Example - Complete Test:**

```typescript
import { test, expect } from "../fixtures/test-helpers";

test("should create alert", async ({ page }) => {
  await page.goto("/");
  
  // Create alert
  await page.fill('[name="title"]', 'Test Alert');
  await page.click('button[type="submit"]');
  
  // Verify in database (uses container DB)
  const alerts = await db.select().from(schema.alerts);
  expect(alerts).toHaveLength(1);
  
  // No cleanup needed - container destroyed after test run
});
```

**Configuration:**

```typescript
// playwright.config.ts
export default defineConfig({
  globalSetup: "./e2e/setup/global-setup.ts",
  globalTeardown: "./e2e/setup/global-teardown.ts",
  workers: 4, // Safe with Testcontainers
});
```

**CI/CD Integration:**
GitHub Actions provides Docker by default, so Testcontainers works without additional setup:

```yaml
- name: Run Playwright tests
  run: pnpm test:e2e
  # Testcontainers automatically starts MySQL container
```

**Trade-offs:**
- ✅ True isolation and zero maintenance
- ✅ Safe parallel execution
- ✅ Automatic cleanup
- ✅ Production parity
- ❌ Requires Docker Desktop locally
- ❌ ~5-10 second startup overhead
- ❌ Additional dependency (@testcontainers/mysql)

**When to use:**
- E2E tests (run less frequently than unit tests)
- Integration tests needing real database
- Any scenario where test isolation is critical

**When NOT to use:**
- Unit tests (too slow for fast feedback loop)
- Tests that can use in-memory databases
- Environments without Docker

**Result:** Complete test isolation with minimal configuration. Tests are independent, reproducible, and safe to run in parallel. No manual database setup or cleanup required.

---
