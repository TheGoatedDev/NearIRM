# Decisions Log

Historical record of important architectural and technical decisions.

---

## Active Decisions

### [2026-01-17] 2-Tier Subscription Model with 30-Day Trials

**Context:**  
Needed to implement a sustainable monetization strategy that:
- Encourages users to try the product risk-free
- Converts trial users to paying customers
- Eliminates the free tier to ensure revenue generation
- Provides clear value differentiation between tiers

**Options Considered:**

1. **Keep 3-tier model (Free/Pro/Enterprise)**
   - ✅ Users familiar with existing structure
   - ✅ Free tier reduces friction
   - ❌ Free tier users rarely convert
   - ❌ High support costs for non-paying users
   - ❌ Difficult to justify enterprise pricing

2. **2-tier paid model (Basic/Pro) with trials**
   - ✅ Clear value proposition for each tier
   - ✅ 30-day trial reduces signup friction
   - ✅ Better Auth handles trial management automatically
   - ✅ All users eventually become paying customers
   - ✅ Simpler pricing reduces decision paralysis
   - ⚠️ Requires users to commit after trial

3. **Freemium with feature limitations**
   - ✅ Permanent free tier attracts users
   - ❌ Complex feature gating logic
   - ❌ Support burden for free users
   - ❌ Unclear upgrade value proposition

**Decision:**  
Implemented **2-tier paid model (Basic $19/Pro $49) with 30-day trials** using Better Auth's built-in trial management.

**Rationale:**
- Better Auth's `freeTrial` property handles all trial logic automatically
- 30-day trial is industry standard (enough time to evaluate)
- No free tier means predictable revenue from all users
- Clear pricing tiers ($19 vs $49) with obvious feature differences
- Trial-to-paid conversion tracking is built-in
- Automatic trial prevention prevents abuse
- Webhook hooks (`onTrialStart`, `onTrialEnd`, `onTrialExpired`) enable lifecycle emails

**Implementation Details:**
- **Basic Plan**: $19/month, 30-day trial
  - Up to 100 alerts/month
  - 5 notification targets
  - Email & Webhook notifications
  - 30-day delivery history

- **Pro Plan**: $49/month, 30-day trial
  - Unlimited alerts
  - Unlimited targets
  - All notification types
  - Unlimited history
  - Priority support

**Trial Flow:**
1. User creates organization (no subscription yet)
2. UI shows "Start Free Trial" button
3. User chooses Basic or Pro plan
4. Stripe Checkout with `trial_period_days: 30`
5. Subscription created with `status: "trialing"`
6. Better Auth `onTrialStart` hook sends welcome email
7. Full access for 30 days
8. 3 days before expiration: `trial_will_end` webhook sends reminder
9. After 30 days: subscription becomes active (if payment method) or canceled
10. Access control: `orgGuardWithSubscription` blocks write operations without active subscription

**Access Control Strategy:**
- **Read operations**: Use `orgGuard` (allow viewing even after trial expires)
- **Write operations**: Use `orgGuardWithSubscription` (require active subscription)
- Rationale: Users can see their data but can't create new alerts/targets without paying

**Organization Creation Logic:**
- First organization: Always allowed (user will start trial via UI)
- Additional organizations: Require active subscription on existing org
- Prevents users from creating unlimited trial organizations

**Consequences:**
- ✅ All users become paying customers eventually
- ✅ Predictable recurring revenue
- ✅ Better Auth handles complex trial logic
- ✅ Automatic trial abuse prevention
- ✅ Clear upgrade prompts in UI
- ⚠️ Must migrate existing free tier users
- ⚠️ Need to handle trial expiration gracefully in UI
- ⚠️ Require Stripe products configured with correct price IDs

**Migration Strategy:**
- Delete existing free subscriptions (users get fresh 30-day trial)
- Email notification explaining new pricing model
- Pro/Enterprise users automatically converted to new tiers
- Migration script: `migrations/2-tier-subscription-migration.sql`

**Related Files:**
- `src/server/better-auth/config.ts` - Trial configuration with hooks
- `src/server/api/routers/org-guard.ts` - Access control middleware
- `src/components/billing/subscription-manager.tsx` - Trial UI and progress
- `src/app/api/stripe/webhook/route.ts` - Custom trial reminder webhook
- `src/server/api/utils/subscription-helpers.ts` - Trial status utilities
- `AI_NOTES/BACKEND.md` - Updated subscription documentation

**Best Practices Followed:**
- Used Better Auth's `freeTrial` property (not custom implementation)
- Leveraged trial hooks for lifecycle management
- Extended existing `orgGuard` (not created new middleware)
- Let Better Auth handle webhook events (only intercepted for custom logic)
- Stripe checkout handles trial configuration automatically

**Outcome:**  
*To be updated after implementation and user feedback*

**Retrospective:**  
*To be added after 3-6 months of operation*

---

### [2026-01-17] React Email Templates for Transactional Emails

**Context:**  
Inline HTML strings were embedded across auth, billing, and alert delivery flows, making email content hard to maintain and inconsistent across templates.

**Options Considered:**

1. **Keep inline HTML strings**
   - ✅ Zero new dependencies
   - ✅ Fast to ship
   - ❌ Hard to reuse styles or layout
   - ❌ Easy to introduce HTML mistakes
   - ❌ Poor readability and maintainability

2. **React Email templates rendered to HTML**
   - ✅ Component reuse and typed props
   - ✅ Consistent layout and copy
   - ✅ Easy HTML + plain text rendering
   - ✅ Fits existing React/Next.js stack
   - ⚠️ Adds new dependency

3. **MJML templates**
   - ✅ Email-specific markup and tooling
   - ❌ Adds a parallel templating system
   - ❌ Less aligned with React stack

**Decision:**  
Adopt **React Email templates** rendered to HTML and plain text, while keeping SMTP delivery via Nodemailer.

**Rationale:**
- React components are easier to refactor and reuse
- `render(..., { plainText: true })` provides text fallback without extra manual work
- Works with existing SMTP sender and avoids switching providers

**Consequences:**
- New templates live in `src/emails/`
- SMTP sender now supports React template rendering
- Email copy centralized and easier to update

**Related Files:**
- `src/emails/` - Email templates
- `src/server/notifications/senders.ts` - Template rendering helper
- `src/server/better-auth/config.ts` - Magic link and trial emails
- `src/app/api/stripe/webhook/route.ts` - Trial reminder email
- `src/server/api/routers/delivery.ts` - Alert delivery email

---

### [2026-01-17] Comprehensive README Instead of Minimal Stub

**Context:**  
The project had a minimal README (`# .`) which provided no information about what the project does, how to set it up, or how to use it.

**Options Considered:**

1. **Keep Minimal README**
   - ✅ No maintenance burden
   - ❌ No onboarding for new developers
   - ❌ Forces people to read code to understand project
   - ❌ No deployment guidance

2. **Comprehensive README with all details**
   - ✅ Clear entry point for anyone
   - ✅ Quick start guide for setup
   - ✅ Environment variables documented
   - ✅ Deployment checklist
   - ⚠️ Risk of duplication with AI_NOTES
   - ⚠️ Needs maintenance when things change

3. **Brief README with link to AI_NOTES**
   - ✅ Low maintenance
   - ❌ AI_NOTES are internal documentation (not user-facing)
   - ❌ No quick start for external contributors

**Decision:**  
Created **comprehensive README** with practical information (setup, deployment, usage) while linking to AI_NOTES for deeper architectural context.

**Rationale:**
- README serves different audience than AI_NOTES
- README = "how to use it" (external, practical)
- AI_NOTES = "why we built it this way" (internal, context)
- Clear separation prevents duplication
- Links between them connect the layers
- README should enable someone to get started in minutes
- AI_NOTES should enable someone to understand decisions over time

**Implementation Details:**
- Features section with emojis for visual scanning
- Environment variables table with "where to get" column
- Quick start with step-by-step commands
- Project structure with annotations
- Core concepts section to explain domain terminology
- Development section with all available scripts
- Stripe setup guide for local development
- Deployment checklist for production
- Tech stack breakdown by category
- Architecture flows for key processes
- Links to AI_NOTES for deeper dives

**Consequences:**
- New developers can get started without asking questions
- DevOps has clear deployment requirements
- Contributors understand the tech stack
- External users see professional documentation
- AI_NOTES remain focused on "why" and context
- README needs updates when adding major features

**Related Files:**
- `README.md` - The comprehensive documentation
- `AI_NOTES/MASTER_INDEX.md` - Links to README for external entry point

---

### [2026-01-17] Stretch Deliveries Card to Page Bottom

**Context:**  
The Deliveries card on the dashboard did not extend to the bottom of the page, leaving unused vertical space below it.

**Options Considered:**

1. **Set a fixed/min height on the Deliveries card**
   - ✅ Simple change
   - ❌ Breaks on different viewport sizes
2. **Make the dashboard layout flex and let Deliveries grow**
   - ✅ Responsive across screen sizes
   - ✅ Uses natural layout flow
   - ❌ Requires adjusting parent layout classes

**Decision:**  
Convert the dashboard `main` container to a flex column and make the Deliveries card/content `flex-1` with `min-h-0` so it grows to the page bottom.

**Outcome:**  
Pending user validation.

**Retrospective:**  
TBD.

**Related Files:**
- `src/app/_components/dashboard-content.tsx`
- `src/app/_components/deliveries-section.tsx`

---

### [2026-01-17] Align Alerts Header Controls with Targets Pattern

**Context:**  
The Alerts card used Tabs inside the content area, while the Targets card places its primary action in the header. The UI needed consistent control placement between these cards.

**Options Considered:**

1. **Keep tabs in content area**
   - ✅ No structural changes
   - ❌ Inconsistent with Targets action placement
2. **Move tabs to card header (match Targets)**
   - ✅ Consistent layout and visual hierarchy
   - ✅ Actions are immediately discoverable
   - ❌ Requires rearranging the Tabs layout

**Decision:**  
Moved the Alerts tabs (All Alerts/Create) into the card header and aligned them with the title, matching the Targets header action placement.

**Outcome:**  
Pending user validation.

**Retrospective:**  
TBD.

**Related Files:**
- `src/app/_components/alerts-section.tsx`

---

### [2026-01-17] Free Organization Limit Enforcement

**Context:**  
Needed to limit users to a maximum of 2 free-tier organizations to:
- Prevent abuse of free tier
- Encourage upgrades to paid plans
- Ensure fair resource usage across users
- Maintain sustainable business model

**Options Considered:**

1. **Better-Auth `allowUserToCreateOrganization` Hook**
   - ✅ Built into Better-Auth organization plugin
   - ✅ Server-side validation (secure)
   - ✅ Runs before organization creation
   - ✅ Clean integration with existing auth flow
   - ✅ Returns boolean for allow/deny
   - ❌ Cannot customize error message directly

2. **Custom tRPC Middleware**
   - ✅ More control over error messages
   - ✅ Can add complex business logic
   - ❌ Would need to intercept Better-Auth calls
   - ❌ More complex implementation
   - ❌ Duplicates validation logic

3. **Frontend-Only Validation**
   - ✅ Immediate user feedback
   - ✅ No API call needed
   - ❌ Easily bypassed (insecure)
   - ❌ Can't be relied upon alone
   - ❌ Validation logic in multiple places

**Decision:**  
Implemented **Better-Auth `allowUserToCreateOrganization` hook** with enhanced frontend error handling.

**Rationale:**
- Secure server-side enforcement prevents bypassing
- Native Better-Auth integration requires minimal code
- Can enhance with frontend checks later for UX
- Follows the principle of validating at the source
- Subscription data already available in database

**Implementation Details:**
- Hook queries `member` table for user's owned organizations
- Joins with `subscription` table to check plan status
- Counts organizations without paid subscriptions as "free"
- Returns `false` when user already owns 2+ free orgs
- Frontend catches error and displays user-friendly message

**Edge Cases Handled:**
- User with 0 orgs: Can create 2 free orgs
- User with 1 free org: Can create 1 more
- User with 2 free orgs: Cannot create more (error shown)
- User with paid orgs: Only free orgs count toward limit
- User upgrades org: Frees up a slot immediately
- User deletes org: Can create again if below limit

**Consequences:**
- Users are incentivized to upgrade organizations
- Prevents unlimited free organization creation
- Clear upgrade path communicated in error message
- No breaking changes to existing functionality

**Related Files:**
- `src/server/better-auth/config.ts` - Hook implementation
- `src/server/db/schema/better-auth.ts` - Subscription relations
- `src/app/_components/org-switcher.tsx` - Error handling

---

### [2026-01-16] Better-Auth Stripe Integration for Billing

**Context:**  
Needed to implement subscription billing for the NEAR IRM project with:
- Organization-based subscriptions (not user-based)
- Multiple pricing tiers (Free, Pro, Enterprise)
- Stripe Checkout integration
- Customer billing portal access
- Webhook handling for subscription events

**Options Considered:**

1. **Better-Auth Stripe Plugin (@better-auth/stripe)**
   - ✅ Seamless integration with existing Better-Auth setup
   - ✅ Built-in organization-based billing support
   - ✅ Automatic schema generation for subscription tables
   - ✅ Webhook handling out of the box
   - ✅ Type-safe API for subscription management
   - ⚠️ Tied to Better-Auth ecosystem

2. **Direct Stripe SDK Integration**
   - ✅ Maximum flexibility and control
   - ✅ Direct access to all Stripe features
   - ❌ Significant development time required
   - ❌ Need to build webhook handling from scratch
   - ❌ Need to manage customer/subscription tables manually
   - ❌ More boilerplate code

3. **Third-party billing libraries (e.g., Polar, Stigg)**
   - ✅ Additional features beyond payments
   - ❌ Additional dependency and learning curve
   - ❌ May not integrate well with Better-Auth
   - ❌ Potentially higher costs

**Decision:**  
Chose **@better-auth/stripe plugin** with organization-based billing.

**Rationale:**
- Minimizes development time with pre-built integration
- Perfect fit for our existing Better-Auth + organization setup
- Type-safe subscription management on client and server
- Automatic database schema generation reduces manual work
- Built-in webhook handling reduces error-prone custom code
- Organization-scoped billing matches our multi-tenant architecture

**Implementation Details:**
- Stripe API version: `2025-12-15.clover`
- Customer type: `organization` (one subscription per org)
- Plans configured: Free (no price), Pro, Pro-Annual, Enterprise
- Webhook endpoint: `/api/stripe/webhook`
- Environment variables: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- Auto-creates Stripe customer on organization sign-up
- UI component: `SubscriptionManager` for plan upgrades and billing portal

**Consequences:**
- ✅ Rapid implementation (completed in single session)
- ✅ Type-safe subscription APIs available throughout app
- ✅ Database schema automatically updated with subscription tables
- ⚠️ Placeholder price IDs need replacing with actual Stripe product prices
- ⚠️ Webhook secret required for local testing (use Stripe CLI or ngrok)

**Related Files:**
- [`src/env.js`](../src/env.js) - Environment variable validation
- [`src/server/better-auth/config.ts`](../src/server/better-auth/config.ts) - Server-side Stripe plugin config
- [`src/server/better-auth/client.ts`](../src/server/better-auth/client.ts) - Client-side Stripe plugin
- [`src/app/api/stripe/webhook/route.ts`](../src/app/api/stripe/webhook/route.ts) - Webhook handler
- [`src/components/billing/subscription-manager.tsx`](../src/components/billing/subscription-manager.tsx) - UI component

---

### [2026-01-15] Shadcn UI as Component Library

**Context:**  
Needed a component library for the NEAR IRM project that would provide:
- High-quality, accessible components
- Full customization control
- Dark mode support
- Integration with Tailwind CSS

**Options Considered:**

1. **Shadcn UI (copy-paste components)**
   - ✅ Full control over component code
   - ✅ No dependency lock-in
   - ✅ Easy to customize
   - ✅ Built on Radix UI (accessibility)
   - ❌ Requires manual updates for new versions

2. **Material UI (MUI)**
   - ✅ Comprehensive component library
   - ✅ Well-documented
   - ❌ Heavy bundle size
   - ❌ Opinionated styling harder to override
   - ❌ Less Tailwind-friendly

3. **Chakra UI**
   - ✅ Good DX
   - ✅ Built-in dark mode
   - ❌ CSS-in-JS approach conflicts with Tailwind
   - ❌ Adds runtime overhead

**Decision:**  
Chose **Shadcn UI** with New York style variant.

**Rationale:**
- Provides full control over component code (can modify directly)
- Perfectly integrates with Tailwind CSS
- Built on Radix UI for excellent accessibility
- No npm dependency - components live in our codebase
- Easy to extend and customize for project needs

**Consequences:**  
- Components in `src/components/ui/` are part of our codebase
- Updates require manual re-addition via CLI
- Full flexibility to modify components as needed

---

### [2026-01-15] Tailwind CSS v4 for Styling

**Context:**  
Need a styling solution that supports:
- Rapid development
- Dark mode
- Responsive design
- Maintainable at scale

**Options Considered:**

1. **Tailwind CSS v4**
   - ✅ Utility-first, fast development
   - ✅ Built-in dark mode via CSS variables
   - ✅ Excellent tooling (IntelliSense)
   - ✅ Minimal runtime overhead
   - ❌ Requires learning utility classes

2. **CSS Modules**
   - ✅ Scoped styles
   - ✅ No learning curve
   - ❌ More verbose
   - ❌ Dark mode requires manual theming

3. **Styled Components / Emotion**
   - ✅ Component-scoped styles
   - ❌ Runtime CSS-in-JS overhead
   - ❌ SSR complexity
   - ❌ Conflicts with Tailwind

**Decision:**  
Chose **Tailwind CSS v4** with CSS variables for theming.

**Rationale:**
- Perfect match with Shadcn UI components
- CSS variables enable seamless dark mode
- Utility-first approach speeds up development
- Excellent tooling and community support
- Zero runtime overhead

**Consequences:**
- All styling uses Tailwind utility classes
- Theme colors defined as CSS variables in `globals.css`
- Requires discipline to avoid utility class bloat

---

### [2026-01-15] Poppins as Primary Font

**Context:**  
Needed a professional, modern typeface for the application.

**Options Considered:**

1. **Poppins**
   - ✅ Modern geometric sans-serif
   - ✅ Excellent readability
   - ✅ Professional appearance
   - ✅ Good weight variety (400-700)

2. **Inter**
   - ✅ Designed for UI
   - ✅ Excellent at small sizes
   - ❌ Very common (less distinctive)

3. **System Fonts**
   - ✅ Zero load time
   - ✅ Native look
   - ❌ Inconsistent across platforms
   - ❌ Less distinctive

**Decision:**  
Chose **Poppins** with weights 400, 500, 600, 700.

**Rationale:**
- Modern, professional appearance
- Excellent readability at all sizes
- Distinctive enough to give the app character
- Good weight variety for hierarchy

**Consequences:**
- Font loaded via Next.js `next/font/google`
- Applied globally via CSS variable `--font-poppins`

---

### [2026-01-15] Flat Layout Hierarchy (No Card Nesting)

**Context:**  
Early designs showed excessive visual depth with cards inside cards, creating cluttered UI.

**Options Considered:**

1. **Allow Card Nesting**
   - ✅ Easy to implement
   - ❌ Creates visual clutter
   - ❌ Reduces content space
   - ❌ Poor mobile experience

2. **Strict Flat Hierarchy**
   - ✅ Cleaner, more spacious UI
   - ✅ Better mobile experience
   - ✅ Easier to scan
   - ❌ Requires alternative grouping methods

**Decision:**  
**Prohibit card nesting entirely.** Maximum 1 level of visual containment.

**Rationale:**
- Excessive nesting creates visual noise
- Flat hierarchies are easier to scan
- Better mobile experience with less padding overhead
- Forces thoughtful information architecture

**Alternatives for Grouping:**
- Background color differences (`bg-muted`)
- Separators (`<Separator />`)
- Border accents (left/top borders)
- Whitespace and padding

**Consequences:**
- Documented as critical rule in UI.md
- All components must follow flat hierarchy
- Developers must use alternative grouping methods

---

### [2026-01-16] AI_NOTES System Implementation

**Context:**  
Need persistent knowledge management across AI sessions to maintain context about decisions, learnings, and project patterns.

**Options Considered:**

1. **Inline Code Comments**
   - ✅ Close to code
   - ❌ Gets outdated quickly
   - ❌ Hard to find cross-cutting concerns
   - ❌ No central index

2. **README Files**
   - ✅ Familiar format
   - ❌ Limited structure
   - ❌ No cross-referencing
   - ❌ Grows unwieldy

3. **AI_NOTES System**
   - ✅ Structured knowledge base
   - ✅ Cross-referenced topics
   - ✅ Persistent across sessions
   - ✅ Searchable and indexed
   - ❌ Requires maintenance discipline

**Decision:**  
Implement full **AI_NOTES system** with required files:
- MASTER_INDEX.md
- DECISIONS_LOG.md (this file)
- LEARNINGS.md
- QUESTIONS.md
- QUICK_REFERENCE.md
- Topic-specific files (e.g., UI.md)

**Rationale:**
- Provides persistent context for AI assistants
- Centralizes knowledge that would otherwise be lost
- Makes onboarding and context-switching easier
- Documents "why" behind decisions

**Consequences:**
- Requires regular maintenance
- Must update after significant work
- Need to maintain cross-references

---

### [2026-01-16] tRPC for API Layer

**Context:**  
Needed a type-safe API layer for communication between Next.js frontend and backend. Critical requirements:
- End-to-end type safety
- No code generation overhead
- React Query integration
- Organization scoping middleware support

**Options Considered:**

1. **tRPC**
   - ✅ End-to-end type safety (TypeScript)
   - ✅ No code generation needed
   - ✅ Built-in React Query integration
   - ✅ Middleware support for auth/org scoping
   - ✅ Excellent DX with autocomplete
   - ❌ Requires monorepo or shared types

2. **REST with OpenAPI**
   - ✅ Standard, widely understood
   - ✅ Language-agnostic
   - ❌ Requires code generation for types
   - ❌ Types can drift from implementation
   - ❌ More boilerplate

3. **GraphQL**
   - ✅ Flexible querying
   - ✅ Type system built-in
   - ❌ Significant complexity overhead
   - ❌ Caching complexity
   - ❌ Overkill for CRUD operations

**Decision:**  
Chose **tRPC** for the API layer.

**Rationale:**
- Types automatically inferred from implementation (never drift)
- React Query integration gives us caching, loading states, optimistic updates
- Middleware pattern perfect for organization scoping (`orgGuard`)
- Minimal boilerplate compared to REST or GraphQL
- Excellent developer experience with IDE autocomplete

**Consequences:**
- All API calls go through tRPC procedures
- `orgGuard` middleware enforces organization access control
- Client-side hooks auto-generated from server procedures
- Requires monorepo structure (frontend + backend in same project)

**Outcome:**  
Working excellently. Type safety catches errors at compile time, and React Query integration handles all the complex state management.

---

### [2026-01-16] Better Auth for Authentication

**Context:**  
Needed authentication system with:
- Passwordless (magic link) authentication
- Organization/multi-tenant support
- Session management
- MySQL compatibility

**Options Considered:**

1. **Better Auth**
   - ✅ Modern, TypeScript-first
   - ✅ Built-in organization plugin
   - ✅ Magic link support
   - ✅ Drizzle ORM integration
   - ✅ Flexible plugin system
   - ❌ Newer library (less battle-tested)

2. **NextAuth.js (Auth.js)**
   - ✅ Very popular, battle-tested
   - ✅ Many providers
   - ❌ No built-in organization support
   - ❌ Complex to extend
   - ❌ Prisma-focused (less flexible ORM support)

3. **Clerk**
   - ✅ Full-featured, hosted
   - ✅ Organization support
   - ❌ Expensive for production
   - ❌ Vendor lock-in
   - ❌ Less control over auth flow

**Decision:**  
Chose **Better Auth** with organization and magic link plugins.

**Rationale:**
- Built-in organization plugin handles multi-tenancy perfectly
- Magic link authentication = better UX (no passwords)
- Integrates seamlessly with Drizzle ORM
- Full control over auth flow and data storage
- Modern TypeScript-first API

**Consequences:**
- All authentication goes through Better Auth
- Organization membership tracked automatically
- Session includes `activeOrganizationId` for current context
- Users can belong to multiple organizations
- Magic link emails sent via Resend SMTP

**Outcome:**  
Excellent choice. Organization plugin handles all the multi-tenancy complexity, and magic link authentication is smoother than expected.

---

### [2026-01-16] Drizzle ORM over Prisma

**Context:**  
Needed a type-safe ORM for MySQL database access.

**Options Considered:**

1. **Drizzle ORM**
   - ✅ SQL-like query builder (less magic)
   - ✅ Extremely lightweight
   - ✅ Zero runtime overhead
   - ✅ Better TypeScript inference
   - ✅ Schema-first or database-first
   - ❌ Smaller ecosystem than Prisma

2. **Prisma**
   - ✅ Very popular, large ecosystem
   - ✅ Great DX with Prisma Studio
   - ✅ Excellent migrations
   - ❌ Heavy runtime overhead
   - ❌ Less flexible query API
   - ❌ Schema language (not TypeScript)

3. **TypeORM**
   - ✅ Mature, stable
   - ✅ Decorator-based
   - ❌ Less type-safe than modern ORMs
   - ❌ Verbose decorators
   - ❌ ActiveRecord pattern (less idiomatic)

**Decision:**  
Chose **Drizzle ORM**.

**Rationale:**
- SQL-like API is transparent (you know what SQL it generates)
- Zero runtime overhead (just query building)
- TypeScript schema = better IDE support
- Better Auth has excellent Drizzle adapter
- Relational queries without JOIN complexity
- Lightweight (no heavy runtime like Prisma)

**Consequences:**
- Schema defined in TypeScript files
- Migrations generated from schema changes
- Drizzle Studio available for DB exploration
- Queries feel like SQL (low learning curve)

**Outcome:**  
Very happy with this choice. The lightweight nature and SQL-like API make debugging easy, and type inference is excellent.

---

### [2026-01-16] CUID2 for ID Generation

**Context:**  
Needed a collision-resistant ID generation strategy for database primary keys.

**Options Considered:**

1. **CUID2**
   - ✅ Collision-resistant
   - ✅ Sortable by creation time
   - ✅ URL-safe (no special characters)
   - ✅ Compact (24 characters)
   - ✅ More secure than CUID v1
   - ❌ Not as widely recognized as UUID

2. **UUID v4**
   - ✅ Standard, universally recognized
   - ✅ Built into most databases
   - ❌ Longer (36 characters with dashes)
   - ❌ Not sortable by time
   - ❌ Not URL-friendly (has dashes)

3. **Auto-increment Integer**
   - ✅ Simple, compact
   - ✅ Built into MySQL
   - ❌ Predictable (security concern)
   - ❌ Difficult to merge databases
   - ❌ Exposes record count

**Decision:**  
Chose **CUID2** for application tables.

**Rationale:**
- Sortable IDs enable time-based queries without timestamps
- URL-safe = can use directly in routes
- 24 characters = shorter than UUID but still collision-resistant
- More secure than CUID v1 (better entropy)
- Better Auth uses 36-char IDs (we accept mixed formats)

**Consequences:**
- Application tables use 24-character CUID2 IDs
- Better Auth tables use 36-character IDs (generated by plugin)
- Foreign keys match source table ID format
- IDs generated via `@paralleldrive/cuid2` package

**Outcome:**  
Working well. Compact IDs are nice for URLs, and sortability is a bonus for debugging.

---

### [2026-01-16] Multi-Tenant via Organization Scoping

**Context:**  
Application needs to support multiple organizations with complete data isolation.

**Options Considered:**

1. **Organization Column + Middleware**
   - ✅ Single database, simple infrastructure
   - ✅ Shared resources (cost-effective)
   - ✅ Easy to implement
   - ❌ Requires careful query filtering
   - ❌ Risk of data leakage if forgotten

2. **Database per Organization**
   - ✅ Complete isolation (very secure)
   - ✅ Easy to backup individual orgs
   - ❌ High operational complexity
   - ❌ Expensive (many databases)
   - ❌ Difficult to query across orgs

3. **Schema per Organization**
   - ✅ Good isolation
   - ✅ Single database connection
   - ❌ MySQL schema management complexity
   - ❌ Limited scalability
   - ❌ Migration complexity

**Decision:**  
Chose **organization column + middleware enforcement** (Option 1).

**Rationale:**
- Most cost-effective for early stage
- Middleware (`orgGuard`) enforces access control centrally
- Better Auth organization plugin handles membership
- Indexes on `organizationId` ensure performance
- CASCADE deletes ensure clean data removal
- Can migrate to database-per-tenant later if needed

**Consequences:**
- Every tenant-scoped table has `organizationId` column
- All queries MUST filter by organization (enforced by middleware)
- `orgGuard` middleware validates user has access to organization
- Organization deletion cascades to all child records
- Indexes on `organizationId` required for performance

**Outcome:**  
Working as expected. The middleware pattern catches access control bugs early, and the centralized enforcement gives us confidence.

---

### [2026-01-16] Shadcn Sidebar Component for Navigation

**Context:**  
Needed a navigation system that works well on both desktop and mobile, with organization switching.

**Options Considered:**

1. **Shadcn Sidebar Component**
   - ✅ Built-in responsive behavior
   - ✅ Collapsible on desktop
   - ✅ Sheet/drawer on mobile
   - ✅ Integrates with Shadcn ecosystem
   - ✅ Customizable but opinionated

2. **Custom Navigation**
   - ✅ Full control
   - ✅ No dependencies
   - ❌ Need to implement responsive behavior
   - ❌ More code to maintain
   - ❌ Reinventing the wheel

3. **Headless UI Disclosure/Menu**
   - ✅ Unstyled, flexible
   - ❌ Need to implement responsive logic
   - ❌ More setup required
   - ❌ Doesn't match Shadcn design language

**Decision:**  
Chose **Shadcn Sidebar component**.

**Rationale:**
- Handles responsive behavior out of the box
- Collapsible sidebar on desktop (icon-only mode)
- Sheet/drawer on mobile automatically
- Perfect for organization switcher in header
- Matches our existing Shadcn UI components
- Well-documented and maintained

**Consequences:**
- `AppSidebar` component handles all navigation
- Organization switcher lives in sidebar header
- User menu in sidebar footer
- Navigation items scroll independently
- Mobile menu triggered by `SidebarTrigger`

**Outcome:**  
Excellent component. The responsive behavior is flawless, and the organization switcher integration is exactly what we needed.

---

### [2026-01-16] Component Split for Dashboard

**Context:**  
Main dashboard was becoming a monolithic component with multiple concerns (alerts, targets, deliveries, stats).

**Options Considered:**

1. **Split into Feature Components**
   - ✅ Each section is a separate component
   - ✅ Easier to test individually
   - ✅ Better code organization
   - ✅ Can reuse sections elsewhere
   - ❌ More files to manage

2. **Keep Monolithic**
   - ✅ Everything in one place
   - ✅ Fewer files
   - ❌ Hard to navigate large file
   - ❌ Mixing concerns (stats, CRUD, UI)
   - ❌ Difficult to test

**Decision:**  
Split into feature-based components:
- `dashboard-content.tsx` - Layout and data fetching
- `stats-cards.tsx` - Metrics display
- `alerts-section.tsx` - Alert management
- `targets-section.tsx` - Target management
- `deliveries-section.tsx` - Delivery tracking
- `org-switcher.tsx` - Organization selection

**Rationale:**
- Single Responsibility Principle (each component has one job)
- Easier to understand individual sections
- Can test components in isolation
- Sections can be reused in different layouts
- Parent component just handles data fetching and layout

**Consequences:**
- Dashboard Content fetches all data, passes down as props
- Each section receives only the data it needs
- Mutations invalidate queries in parent
- Props explicitly typed for each section

**Outcome:**  
Much better organization. Each file is now < 150 lines and focused on one concern.

---

## Decision Templates

### Template for New Decisions

```markdown
### [YYYY-MM-DD] Decision Title

**Context:**  
Why this decision was needed.

**Options Considered:**

1. **Option A**
   - ✅ Pro
   - ❌ Con

2. **Option B**
   - ✅ Pro
   - ❌ Con

**Decision:**  
What we chose.

**Rationale:**  
Why we chose it.

**Consequences:**  
What this means going forward.

**Outcome:** *(Add later after implementation)*  
What actually happened.

**Retrospective:** *(Add later during review)*  
Would we decide differently now?
```

---

## Archive

*(Outdated or superseded decisions will be moved here with date)*

---

## Testing Decisions

### [2026-01-17] Playwright with Testcontainers for E2E Testing

**Context:**  
Needed an E2E testing solution for NEAR IRM that could:
- Test authentication flows and protected routes
- Verify multi-tenant data isolation
- Test billing and subscription features
- Run safely in CI/CD without interfering with development
- Provide true test isolation without manual database cleanup

**Options Considered:**

1. **Playwright + Separate Test Database**
   - ✅ Familiar pattern (manual test DB setup)
   - ✅ Playwright excellent for E2E testing
   - ❌ Manual database configuration required
   - ❌ Risk of test data pollution between runs
   - ❌ Requires cleanup logic after each test
   - ❌ Shared state can cause flaky tests
   - ❌ Need to document database setup for team

2. **Playwright + Testcontainers (MySQL)**
   - ✅ Fresh database for every test run
   - ✅ Zero manual configuration needed
   - ✅ True test isolation (automatic cleanup)
   - ✅ Safe parallel execution
   - ✅ Matches production MySQL version exactly
   - ✅ CI-friendly (GitHub Actions has Docker)
   - ⚠️ Requires Docker Desktop locally (~5-10s startup time)
   - ⚠️ Additional dependency

3. **Cypress**
   - ✅ Mature ecosystem
   - ✅ Time-travel debugging
   - ❌ Slower than Playwright
   - ❌ Still need database isolation solution
   - ❌ Less modern API than Playwright
   - ❌ Configuration more complex

4. **Jest + Testing Library (Component Tests Only)**
   - ✅ Fast unit tests
   - ✅ No browser overhead
   - ❌ Cannot test authentication flows
   - ❌ Cannot test actual routing
   - ❌ Mocking complexity for real scenarios
   - ❌ Doesn't verify end-to-end behavior

**Decision:**  
Chose **Playwright + Testcontainers** for E2E testing with automatic database isolation.

**Rationale:**
- Testcontainers provides true isolation without manual database setup
- Fresh MySQL container for each test run eliminates cleanup complexity
- Playwright's modern API and speed superior to alternatives
- GitHub Actions supports Docker by default (no extra CI configuration)
- Container destruction after tests guarantees no orphaned data
- Parallel execution is safe (each run gets own container on random port)
- ~5-10s container startup time acceptable for E2E tests (run less frequently)
- Docker Desktop requirement reasonable for development workflow

**Implementation Details:**
- MySQL 8.0 container started in global-setup.ts
- Drizzle migrations run automatically against container
- Test user and organization created with auth state
- Playwright uses stored authentication state (no re-login per test)
- 4 parallel workers enabled (Testcontainers provides isolation)
- Container stopped and destroyed in global-teardown.ts

**Test Structure:**
```
e2e/
├── fixtures/          # Custom test helpers
├── setup/            # Global setup/teardown
├── tests/            # Test files
└── utils/            # Database and test data utilities
```

**Access Pattern:**
- Tests get `DATABASE_URL` dynamically from container
- No .env.test file needed for database
- Auth state stored once, reused across tests
- Container lifecycle managed automatically

**Consequences:**
- ✅ Developers need Docker Desktop running
- ✅ Zero manual test database configuration
- ✅ Tests are truly isolated and reproducible
- ✅ Safe to run in parallel
- ✅ No cleanup code needed in tests
- ✅ CI works without extra setup
- ⚠️ Container startup adds ~5-10s to test runs
- ⚠️ Team must have Docker Desktop installed

**Related Files:**
- `playwright.config.ts` - Playwright configuration
- `e2e/setup/global-setup.ts` - Container start + migrations
- `e2e/setup/global-teardown.ts` - Container stop
- `e2e/utils/container.ts` - Testcontainers setup
- `.github/workflows/playwright.yml` - CI configuration

**Outcome:**  
Infrastructure works well (Testcontainer setup reliable), but actual tests were smoke tests only. See follow-up decision below.

**Retrospective:**  
Good infrastructure doesn't guarantee good tests. Need to focus on test quality and coverage, not just setup.

---

### [2026-01-17] Fix E2E Test Architecture: Database-Driven Tests (Option A)

**Context:**  
Comprehensive review of E2E test suite revealed critical issues:
- Tests only verify pages load (smoke tests)
- No user interactions or workflows tested
- Test database disconnected from dev server
- Weak assertions that always pass
- False confidence from 12 passing tests

**Problem:**
Current architecture creates test user in Testcontainer MySQL, but dev server uses local database from `.env`. Auth state references non-existent user. Tests can never truly test authenticated flows or database operations.

**Options Considered:**

1. **Option A: Database-Driven E2E Tests (True Integration)**
   - ✅ Tests actually interact with backend
   - ✅ True end-to-end testing
   - ✅ Catches real integration bugs
   - ✅ Infrastructure already exists (Testcontainers)
   - ✅ Multi-tenancy testing requires database
   - ⚠️ Requires dev server restart per test run
   - ⚠️ More complex setup
   - ⚠️ Slower startup (~5-10s container + server)

2. **Option B: UI-Focused E2E Tests (with MSW mocks)**
   - ✅ Simpler setup (no database container)
   - ✅ Faster execution
   - ✅ UI-focused testing
   - ❌ Doesn't test backend integration
   - ❌ Requires mocking layer (MSW)
   - ❌ Misses database/API bugs
   - ❌ Defeats purpose of having Testcontainers

3. **Option C: Hybrid API Integration Tests + Focused E2E**
   - ✅ Business logic tested in isolation (fast)
   - ✅ UI tested for rendering (simple)
   - ✅ Best of both worlds
   - ❌ Two test suites to maintain
   - ❌ Need to decide test boundaries
   - ⚠️ More complex overall structure

**Decision:**  
Choose **Option A: Database-Driven E2E Tests** to fix the architecture and enable true integration testing.

**Reasoning:**
- Infrastructure already in place (Testcontainers working)
- Multi-tenant app requires database-level testing
- Want to catch integration bugs, not just UI rendering
- Complexity is manageable - mainly configuration changes
- Startup time acceptable for E2E test runs
- True E2E value justifies setup complexity

**Implementation Plan:**

1. **Fix Database Connection** (Immediate)
   - Export DATABASE_URL from Testcontainer in global setup
   - Ensure dev server uses test database during test runs
   - Verify auth state works against test database

2. **Fix Reliability Issues** (Immediate)
   - Remove `waitForTimeout(2000)` - use proper waits
   - Fix CI DATABASE_URL placeholder
   - Add proper async handling

3. **Implement Critical Path Tests** (Short Term)
   - Alert creation workflow
   - Target management workflow
   - Dashboard data display
   - Use specific assertions and real interactions

4. **Expand Coverage** (Medium Term)
   - All core features (alerts, targets, deliveries)
   - Multi-tenancy isolation tests
   - Billing/subscription workflows
   - Error handling

**Consequences:**
- ✅ Tests will actually test functionality
- ✅ Will catch real integration bugs
- ✅ Multi-tenancy can be properly validated
- ✅ Higher confidence in deployments
- ⚠️ Tests require Docker + longer startup
- ⚠️ More complex setup for new developers

**Validation Criteria for New Tests:**
- ✅ Tests user behavior (not just page loads)
- ✅ Uses specific assertions (expected elements/text)
- ✅ Verifies workflows (complete actions)
- ✅ Handles async correctly (no arbitrary waits)
- ✅ Is deterministic (consistent pass/fail)
- ✅ Tests something meaningful (catches real bugs)

**Related Files:**
- `e2e/fixtures/auth.setup.ts` - Fix waitForTimeout, connect to correct DB
- `e2e/tests/*.spec.ts` - Replace smoke tests with real workflows
- `.github/workflows/playwright.yml` - Fix DATABASE_URL configuration
- `TESTING.md` - Document current limitations and improvements
- Plan file: `~/.cursor/plans/e2e_test_reliability_review_*.plan.md`

**Outcome:**  
*To be updated after implementation*

**Retrospective:**  
*To be added after test improvements are complete and running in CI*

---
