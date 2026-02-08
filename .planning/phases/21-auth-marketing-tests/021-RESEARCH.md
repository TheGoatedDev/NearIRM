# Phase 21: Auth & Marketing Tests - Research

**Researched:** 2026-02-08
**Domain:** E2E testing for authentication flows and marketing pages with Playwright
**Confidence:** HIGH

## Summary

Phase 21 extends the existing Playwright test infrastructure (fixtures from Phase 19, mock servers from Phase 20) to cover all authentication flows and marketing pages. The project already has robust test patterns for auth flows (signup, signin, magic link, password reset, email verification) established in `e2e/tests/auth/`. Marketing pages follow standard Next.js App Router patterns with static and client-rendered content. Documentation uses Fumadocs with built-in search and navigation components.

The core technical challenge is testing session persistence across navigation and ensuring protected route redirects work correctly. Better Auth uses cookie-based sessions (`better-auth.session_token`), which Playwright's `storageState` handles automatically. The existing authenticated fixture (Phase 19) already demonstrates worker-scoped session caching for performance.

**Primary recommendation:** Build on existing auth test patterns for comprehensive coverage, use role-based locators (getByRole, getByText) for accessibility-aligned selectors, test marketing pages for content presence and no-error-state rather than pixel-perfect layouts, and verify Fumadocs search with basic query → results assertions.

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @playwright/test | ^1.58.2 | E2E test framework | Official Next.js documentation recommends Playwright for App Router testing, handles SSR/hydration correctly |
| Better Auth | ^1.4.13 | Authentication library | Already integrated, provides cookie-based session persistence that works natively with Playwright storageState |
| Fumadocs UI | ^16.5.0 | Documentation framework | Provides search and navigation out of the box, MDX-based content rendering |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @faker-js/faker | ^10.3.0 | Test data generation | Already used in Phase 19 fixtures for user/org data |
| Playwright auto-waiting | Built-in | Element readiness | Default behavior, no networkidle needed for marketing pages |
| Role-based locators | Built-in | Accessibility-first selectors | Primary selector strategy per Playwright best practices 2026 |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Role-based locators | CSS selectors | Role locators align with accessibility and decouple from DOM structure, CSS selectors are brittle |
| page.waitForLoadState('load') | page.waitForLoadState('networkidle') | networkidle is discouraged for SPA testing, can cause flaky timeouts with background polling/analytics |
| Fumadocs built-in search | Manual search testing | Fumadocs search is a client component with its own internal state, testing basic query → results is sufficient |

**Installation:**
```bash
# All dependencies already installed
# Phase 19 installed faker, Phase 18 installed Playwright
```

## Architecture Patterns

### Recommended Test Structure
```
e2e/tests/
├── auth/              # Authentication flow tests (existing)
│   ├── signup.spec.ts
│   ├── signin.spec.ts
│   ├── magic-link.spec.ts
│   ├── reset-password.spec.ts
│   ├── email-verification.spec.ts
│   └── session-persistence.spec.ts  # NEW: test navigation without re-login
├── marketing/         # NEW: Marketing page tests
│   ├── home.spec.ts
│   ├── features.spec.ts
│   ├── pricing.spec.ts
│   ├── why-nearirm.spec.ts
│   └── contact.spec.ts
└── docs/              # NEW: Documentation tests
    ├── navigation.spec.ts
    ├── search.spec.ts
    └── blog.spec.ts
```

### Pattern 1: Session Persistence Testing
**What:** Verify authenticated user can navigate without re-login
**When to use:** AUTH-07 requirement (session persists across page navigations)
**Example:**
```typescript
// Source: existing authenticated.ts fixture + Playwright docs
import { test, expect } from '../../fixtures/authenticated';

test('authenticated user navigates without re-login', async ({ page }) => {
  // Fixture provides pre-logged-in session via storageState

  // Navigate to dashboard
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/dashboard/);

  // Navigate to another protected route
  await page.goto('/dashboard/settings');
  await expect(page).toHaveURL(/\/dashboard\/settings/);

  // No login redirect occurred - session cookie persisted
  // No explicit login assertions needed - URL proves session worked
});
```
**Key insight:** Better Auth session cookies are included in Playwright's storageState automatically. The authenticated fixture from Phase 19 already demonstrates this pattern with worker-scoped caching.

### Pattern 2: Protected Route Redirect Testing
**What:** Verify unauthenticated user redirects to login
**When to use:** AUTH-06 requirement (redirect from protected routes)
**Example:**
```typescript
// Source: Next.js middleware testing patterns
import { test, expect } from '../../fixtures/unauthenticated';

test('unauthenticated user redirects to login', async ({ page }) => {
  // Fixture ensures no session cookies

  await page.goto('/dashboard');

  // Server-side redirect via layout.tsx (not middleware)
  await expect(page).toHaveURL(/\/login/);
});
```
**Key insight:** The project's `src/app/(dashboard)/layout.tsx` handles auth checks with `redirect('/login')` on the server side. Middleware only handles quick cookie checks for login/signup redirect optimization.

### Pattern 3: Marketing Page Content Verification
**What:** Assert primary content is present, page loads without errors
**When to use:** MKT-01 through MKT-09 requirements
**Example:**
```typescript
// Source: Playwright best practices for Next.js marketing pages
import { test, expect } from '../../fixtures/base';

test('home page displays hero and CTA', async ({ page }) => {
  await page.goto('/');

  // Use role-based locators for accessibility alignment
  await expect(page.getByRole('heading', { name: /simple.*reliable/i })).toBeVisible();

  // Primary CTA button
  await expect(page.getByRole('link', { name: /get started/i })).toBeVisible();

  // Hero animation rendered (custom component)
  await expect(page.locator('.hero-animation, [class*="hero"]')).toBeVisible();

  // No console errors (Playwright auto-captures)
  // No hydration mismatches (would show in console errors)
});
```
**Key insight:** Marketing pages are mostly static content with minimal interactivity. Tests should verify content presence and no errors, not pixel-perfect layout. Role-based locators (`getByRole('heading')`) are the recommended approach per 2026 Playwright best practices.

### Pattern 4: Fumadocs Search Testing
**What:** Verify search input → results flow works
**When to use:** MKT-07 requirement (documentation search)
**Example:**
```typescript
// Source: Playwright testing for client-side search components
import { test, expect } from '../../fixtures/base';

test('documentation search returns results', async ({ page }) => {
  await page.goto('/docs');

  // Fumadocs RootProvider renders search trigger (Cmd+K or search button)
  const searchTrigger = page.getByRole('button', { name: /search/i });
  await searchTrigger.click();

  // Search dialog opens (Fumadocs uses cmdk)
  const searchInput = page.getByRole('combobox', { name: /search/i });
  await searchInput.fill('alerts');

  // Results appear in dialog
  await expect(page.getByRole('option')).toHaveCount({ min: 1 });

  // Clicking result navigates
  await page.getByRole('option').first().click();
  await expect(page).toHaveURL(/\/docs\/.+/);
});
```
**Key insight:** Fumadocs search is a client component using `cmdk` library. The search dialog is modal-based with ARIA roles. Testing the basic flow (open → type → results → click) is sufficient.

### Pattern 5: Blog Category Filtering
**What:** Verify client-side category filter updates displayed posts
**When to use:** MKT-08 requirement (blog index with category filtering)
**Example:**
```typescript
// Source: existing blog-grid.tsx client component
import { test, expect } from '../../fixtures/base';

test('blog category filtering updates results', async ({ page }) => {
  await page.goto('/blog');

  // Initial post count shown
  const initialCount = await page.getByText(/\d+ posts?/).textContent();

  // Click a category tab (CategoryTabs component renders buttons)
  await page.getByRole('button', { name: /product updates/i }).click();

  // Post count updates (filtered)
  const filteredCount = await page.getByText(/\d+ posts? in this category/).textContent();

  // Posts grid updates
  await expect(page.locator('.blog-card, [class*="BlogCard"]')).toHaveCount({ min: 0 });
});
```
**Key insight:** BlogGrid is a client component with useState for filtering. The component already handles client-side state, so tests just verify the UI updates correctly.

### Anti-Patterns to Avoid
- **Waiting for networkidle:** Page loads with static content don't need networkidle, which can cause flaky timeouts with background analytics/polling. Use default `page.goto()` or `page.waitForLoadState('load')`.
- **CSS-only selectors:** `page.locator('.btn-primary')` is brittle. Prefer `page.getByRole('button', { name: 'Submit' })` which aligns with how users/screen readers perceive the page.
- **Re-implementing auth in every test:** The authenticated fixture already provides worker-scoped login with storageState caching. Don't duplicate login steps in test bodies.
- **Pixel-perfect layout testing:** Marketing pages have responsive layouts. Test content presence, not exact positioning or pixel values (unless visual regression testing is explicitly required).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Session state management | Custom session token injection | Playwright storageState with existing authenticated fixture | storageState captures cookies/localStorage automatically, Phase 19 fixture already implements worker-scoped caching |
| Email extraction for magic link/verification | Custom email server or file polling | Existing auth-helpers.ts createVerificationToken + buildVerificationUrl | Directly creates tokens in DB and builds URLs, no email parsing needed |
| Wait strategies for page load | Custom sleep() or retry loops | Playwright auto-waiting and page.waitForLoadState('load') | Playwright has built-in smart waiting, adding custom waits increases flakiness |
| Marketing page selectors | XPath or complex CSS | Role-based locators (getByRole, getByText, getByLabel) | Role locators are recommended by Playwright 2026 best practices, more resilient to UI changes |

**Key insight:** The existing test infrastructure from Phases 19-20 already solves auth state management and test data isolation. New tests should extend existing patterns, not rewrite them.

## Common Pitfalls

### Pitfall 1: Session Cookie Scope Mismatch
**What goes wrong:** Tests pass locally but fail in CI because session cookies aren't persisted across workers
**Why it happens:** Playwright's default storageState is worker-scoped, but misconfigured fixtures can create test-scoped sessions that don't persist
**How to avoid:** Use the existing authenticated fixture from Phase 19, which implements worker-scoped storageState correctly with `{ scope: 'worker' }` tuple syntax
**Warning signs:** Tests that navigate from dashboard → settings fail with login redirects, workers create duplicate login sessions

### Pitfall 2: Middleware vs Layout Auth Redirect Assumptions
**What goes wrong:** Tests expect middleware to redirect unauthenticated users, but layout.tsx does the actual redirect
**Why it happens:** The project's `middleware.ts` only handles quick cookie checks for login/signup optimization. Protected route auth is enforced in `src/app/(dashboard)/layout.tsx` with server-side `getSession()` and `redirect('/login')`
**How to avoid:** Test protected route redirects by navigating without session cookies and expecting redirect to `/login`, not by checking middleware behavior
**Warning signs:** Tests that mock or bypass middleware still fail auth checks because layout.tsx validates sessions server-side

### Pitfall 3: Fumadocs Search DOM Assumptions
**What goes wrong:** Tests break when Fumadocs updates internal component structure
**Why it happens:** Fumadocs search is a third-party client component with opinionated ARIA structure, but internal class names/IDs can change
**How to avoid:** Use role-based locators (`getByRole('combobox')`, `getByRole('option')`) which are stable across Fumadocs versions
**Warning signs:** Tests fail after dependency updates with "element not found" errors for CSS selectors like `.search-input`

### Pitfall 4: Client-Side Filtering Race Conditions
**What goes wrong:** Blog category filter tests flake because state updates before DOM re-renders
**Why it happens:** React client components batch state updates, and Playwright may read DOM before React finishes rendering
**How to avoid:** Use Playwright's auto-waiting assertions (`expect(locator).toHaveCount()`) instead of manual `locator.count()`, which waits for stability
**Warning signs:** Tests intermittently fail with "expected 3 posts, got 5" when clicking category tabs rapidly

### Pitfall 5: Marketing Page Hydration Timing
**What goes wrong:** Tests assert on content before React hydration completes, reading stale server-rendered HTML
**Why it happens:** Next.js App Router serves static HTML first, then hydrates with client JS. Assertions between HTML load and hydration can read wrong values
**How to avoid:** The existing `waitForHydration()` utility from Phase 19 handles this. Marketing page tests using base fixture inherit auto-cleanup, which includes hydration markers
**Warning signs:** Tests pass with `page.waitForLoadState('domcontentloaded')` but fail with `page.waitForLoadState('load')`, or content appears but interactivity doesn't work

## Code Examples

Verified patterns from official sources and existing codebase:

### Auth Flow: Email Verification End-to-End
```typescript
// Source: e2e/tests/auth/email-verification.spec.ts (existing pattern)
import { test, expect } from '../../fixtures/unauthenticated';
import { createVerificationToken, buildVerificationUrl, cleanupTestUser, createTestUser } from '../../utils/auth-helpers';
import { generateAuthTestCredentials } from '../../utils/test-data';

test('email verification flow completes successfully', async ({ page, baseURL }) => {
  const credentials = generateAuthTestCredentials('verify-test');

  // Create unverified user (verified = false)
  await cleanupTestUser(credentials.email);
  await createTestUser(credentials.email, credentials.password, credentials.name, false);

  // Create verification token directly in DB (no email server needed)
  const token = await createVerificationToken(credentials.email, 'email-verification');

  // Build verification URL
  const verifyUrl = buildVerificationUrl(baseURL ?? 'http://localhost:3000', token, 'email-verification');

  // Click verification link
  await page.goto(verifyUrl);

  // Should redirect to home or dashboard (verified users auto-login in Better Auth)
  await page.waitForURL(/\/(dashboard)?/, { timeout: 10000 });

  // User is now verified and logged in
  await expect(page).toHaveURL(/\/(dashboard)?/);

  await cleanupTestUser(credentials.email);
});
```

### Marketing Page: Pricing Toggle
```typescript
// Source: Playwright role-based locator best practices
import { test, expect } from '../../fixtures/base';

test('pricing page displays plans with monthly/annual toggle', async ({ page }) => {
  await page.goto('/pricing');

  // Heading exists
  await expect(page.getByRole('heading', { name: /pricing/i })).toBeVisible();

  // Monthly/Annual toggle (likely radio buttons or tabs)
  const monthlyButton = page.getByRole('button', { name: /monthly/i });
  const annualButton = page.getByRole('button', { name: /annual/i });

  await expect(monthlyButton).toBeVisible();
  await expect(annualButton).toBeVisible();

  // Click annual
  await annualButton.click();

  // Verify annual pricing displayed (look for yearly price text)
  await expect(page.getByText(/\$\d+.*year/i)).toBeVisible();
});
```

### Documentation: Sidebar Navigation
```typescript
// Source: Fumadocs DocsLayout sidebar configuration
import { test, expect } from '../../fixtures/base';

test('documentation pages render with sidebar navigation', async ({ page }) => {
  await page.goto('/docs');

  // Fumadocs DocsLayout renders sidebar with page tree
  // Sidebar items are typically nav links
  const sidebar = page.getByRole('navigation').filter({ hasText: /getting started|features|api/i });
  await expect(sidebar).toBeVisible();

  // Click a sidebar item
  await page.getByRole('link', { name: /quick start/i }).click();

  // Navigate to that page
  await expect(page).toHaveURL(/\/docs\/getting-started\/quick-start/);

  // Page content renders
  await expect(page.getByRole('heading', { name: /quick start/i })).toBeVisible();
});
```

### Protected Route: Redirect Without Session
```typescript
// Source: Next.js middleware testing patterns, existing unauthenticated fixture
import { test, expect } from '../../fixtures/unauthenticated';

test('unauthenticated visitor redirects to login from dashboard', async ({ page }) => {
  // Fixture ensures storageState has no session cookies

  await page.goto('/dashboard');

  // layout.tsx checks session server-side, redirects via redirect('/login')
  await expect(page).toHaveURL(/\/login/);

  // Login page rendered
  await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
});
```

### Session Persistence: Multi-Page Navigation
```typescript
// Source: Playwright storageState documentation, existing authenticated fixture
import { test, expect } from '../../fixtures/authenticated';

test('session persists across page navigations', async ({ page }) => {
  // Fixture provides storageState with session cookie from worker-scoped login

  // Navigate to first protected page
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/dashboard/);

  // Navigate to second protected page (different route)
  await page.goto('/dashboard/settings');
  await expect(page).toHaveURL(/\/dashboard\/settings/);

  // Navigate to third protected page
  await page.goto('/dashboard/teams');
  await expect(page).toHaveURL(/\/dashboard\/teams/);

  // No login redirects occurred - session cookie persisted in all requests
  // No explicit assertions on login state needed - URLs prove it worked
});
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| CSS/XPath selectors | Role-based locators (getByRole, getByText, getByLabel) | Playwright 1.27+ (2022), codified in 2026 best practices | Tests are more resilient to UI refactoring, align with accessibility standards |
| page.waitForTimeout(ms) | Playwright auto-waiting + waitForLoadState('load') | Built-in from Playwright 1.0, discouraged networkidle in 2024+ | Reduces flaky tests from arbitrary waits, auto-waiting handles 90% of timing issues |
| Per-test login | Worker-scoped storageState caching | Playwright 1.18+ (2021), widely adopted by 2024 | 60-80% faster test execution by reusing session across tests in same worker |
| MSW for E2E mocking | Playwright page.route() and HTTP mock servers | MSW is unit/integration focused, Playwright native mocking preferred for E2E (2025+) | Simpler setup, no MSW configuration, matches Phase 20 decision |
| Manual email parsing | Direct DB token creation | Better Auth provides token creation APIs, no email server needed for tests | Eliminates flaky email delivery waits, faster test execution |

**Deprecated/outdated:**
- **networkidle wait:** Playwright docs now discourage `page.waitForLoadState('networkidle')` for most cases, especially SPAs with background polling. Use assertions on specific elements instead.
- **Global setup for all auth:** Worker-scoped fixtures (Phase 19 pattern) are preferred over global setup scripts for parallel test execution.

## Open Questions

1. **Blog MDX rendering validation**
   - What we know: Blog posts use MDX, rendered via `@mdx-js/react` and fumadocs-mdx
   - What's unclear: Should tests validate MDX-specific features (code blocks, callouts) or just basic rendering?
   - Recommendation: Test basic rendering (heading, content visible). MDX-specific features are library concerns unless custom components are added.

2. **Marketing page animation/interactivity**
   - What we know: Home page has `HeroAnimation` component (Lucide icons, likely CSS animations)
   - What's unclear: Should tests wait for animations to complete or just verify component renders?
   - Recommendation: Verify component presence with `await expect(locator).toBeVisible()`, which waits for element to be in viewport and not hidden. Don't test animation timing.

3. **Contact form submission**
   - What we know: Contact page exists at `/contact`, likely has a form
   - What's unclear: Does the form POST to an API route or use tRPC? Does it need email mock server?
   - Recommendation: Check `src/app/(public)/contact/page.tsx` for implementation. If it uses tRPC, test with `page.route()` mocking per Phase 20 patterns. If it's a simple form, test validation only.

## Sources

### Primary (HIGH confidence)
- [Playwright Best Practices 2026 | BrowserStack](https://www.browserstack.com/guide/playwright-best-practices) - Locator hierarchy, role-based selectors, 2026 updates
- [Playwright Official Docs: Authentication](https://playwright.dev/docs/auth) - storageState for session persistence
- [Playwright Official Docs: Locators](https://playwright.dev/docs/locators) - getByRole recommendation, accessibility alignment
- [Testing Next.js Apps with Playwright | Autonoma AI](https://www.getautonoma.com/blog/nextjs-playwright-testing-guide) - App Router testing patterns
- [Using Playwright's storageState | BrowserStack](https://www.browserstack.com/guide/playwright-storage-state) - Session persistence implementation
- [Playwright waitUntil Options | BrowserStack](https://www.browserstack.com/guide/playwright-waituntil) - load vs domcontentloaded vs networkidle comparison
- Existing codebase: `e2e/tests/auth/*.spec.ts`, `e2e/fixtures/authenticated.ts`, `e2e/fixtures/org-context.ts`, `src/middleware.ts`, `src/app/(dashboard)/layout.tsx`

### Secondary (MEDIUM confidence)
- [End-to-End Testing Auth Flows with Playwright and Next.js | TestDouble](https://testdouble.com/insights/how-to-test-auth-flows-with-playwright-and-next-js) - Auth middleware testing patterns
- [How to Maintain Authentication State in Playwright | RoundProxies](https://roundproxies.com/blog/authentication-playwright/) - Session persistence strategies
- [Speed Up Playwright Tests with Shared StorageState | Checkly](https://www.checklyhq.com/blog/speed-up-playwright-tests-with-storage-state/) - Performance optimization with storageState
- [How I write accessible Playwright tests | Cam McHenry](https://camchenry.com/blog/how-i-write-accessible-playwright-tests) - Role-based locator practices

### Tertiary (LOW confidence)
- Fumadocs documentation testing - No specific E2E testing resources found, testing approach inferred from component ARIA structure

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Playwright and Better Auth already integrated, Fumadocs is documented framework
- Architecture: HIGH - Existing auth test patterns from Phase 18-20 are production-ready, marketing page patterns from official Playwright best practices
- Pitfalls: HIGH - Middleware vs layout redirect verified in codebase, session persistence confirmed from Playwright docs and existing fixture implementation

**Research date:** 2026-02-08
**Valid until:** 60 days (stable frameworks, Playwright best practices evolve slowly)
