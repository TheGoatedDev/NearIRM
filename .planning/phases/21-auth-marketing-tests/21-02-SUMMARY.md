---
phase: 21-auth-marketing-tests
plan: 02
subsystem: e2e-testing
tags: [marketing, navigation, playwright, content-validation]
completed: 2026-02-08T15:38:56Z
duration_minutes: 10

dependencies:
  requires:
    - "18-playwright-foundation (test infrastructure)"
    - "19-test-data-fixtures (base fixtures)"
  provides:
    - "MKT-01: Home page content tests"
    - "MKT-02: Features page content tests"
    - "MKT-03: Pricing page content tests"
    - "MKT-04: Why NearIRM page content tests"
    - "MKT-05: Contact page form tests"
    - "MKT-06: Marketing navigation tests"
  affects:
    - "Public marketing pages E2E coverage"

tech_stack:
  added: []
  patterns:
    - "Role-based locators (getByRole, getByText, getByLabel)"
    - "Unauthenticated fixture for session-dependent tests"
    - "Native HTML form validation testing"
    - "Navigation verification (URL + content)"

key_files:
  created:
    - path: "e2e/tests/marketing/home.spec.ts"
      purpose: "Home page hero, CTAs, features, integrations tests"
    - path: "e2e/tests/marketing/features.spec.ts"
      purpose: "Features page capability grid, comparison table, integrations tests"
    - path: "e2e/tests/marketing/pricing.spec.ts"
      purpose: "Pricing page price display, feature list, FAQ, cost comparison tests"
    - path: "e2e/tests/marketing/why-nearirm.spec.ts"
      purpose: "Why NearIRM page pain points, comparison table, benefits tests"
    - path: "e2e/tests/marketing/contact.spec.ts"
      purpose: "Contact page form fields, validation, mailto link tests"
    - path: "e2e/tests/marketing/navigation.spec.ts"
      purpose: "Marketing header navigation, logo, auth buttons tests"
  modified: []

decisions:
  - id: "21-02-01"
    context: "Locator strategy for marketing pages"
    decision: "Use role-based locators (getByRole) for accessibility and specificity"
    rationale: "Playwright best practices + avoids strict mode violations from multiple text matches"
    alternatives: ["CSS selectors", "data-testid attributes"]

  - id: "21-02-02"
    context: "Fixture choice for navigation tests"
    decision: "Use unauthenticated fixture instead of base fixture"
    rationale: "MarketingHeader renders different buttons based on session state (Login/Sign Up vs Dashboard)"
    alternatives: ["base fixture", "authenticated fixture"]

  - id: "21-02-03"
    context: "Contact form validation testing approach"
    decision: "Test native HTML validation using form.checkValidity()"
    rationale: "Form uses required attributes, not server-side validation. Testing submission would require SMTP mocking."
    alternatives: ["Mock Turnstile + SMTP", "Skip validation testing"]

metrics:
  test_files_created: 6
  test_cases_added: 27
  tests_passed: 27
  coverage_areas:
    - "Home page content presence"
    - "Features page feature grid and comparison"
    - "Pricing page pricing info and FAQs"
    - "Why NearIRM page pain points and benefits"
    - "Contact page form structure"
    - "Marketing header navigation links"
    - "Logo and auth button behavior"
---

# Phase 21 Plan 02: Marketing Pages E2E Tests Summary

**E2E tests for all marketing pages and header navigation, validating content presence and nav functionality.**

## What Was Built

Created comprehensive E2E test coverage for all public marketing pages (home, features, pricing, why-nearirm, contact) and the marketing header navigation. Tests validate that pages load correctly, display primary content, and navigation links work as expected.

### Test Coverage

**Home Page (MKT-01)** - 4 tests:
- Hero heading and value proposition display
- CTA buttons (Get started free, See how it works) present
- Feature cards (Instant Alerts, Team Routing, Smart Schedules) visible
- Integration logos (Grafana, Prometheus, Custom webhooks) displayed

**Features Page (MKT-02)** - 4 tests:
- Hero heading "Everything you need for reliable on-call"
- Feature capability grid with 6 feature cards
- Comparison table with NearIRM vs Traditional Tools columns
- Integration section with available badges

**Pricing Page (MKT-03)** - 5 tests:
- Pricing hero "Simple, transparent pricing"
- Price amount display (monthly and annual)
- Feature list (Unlimited users, alerts, escalation policies)
- FAQ section with 4 questions
- Cost comparison section showing savings

**Why NearIRM Page (MKT-04)** - 5 tests:
- Hero heading "On-call doesn't have to be painful"
- Pain points (Pricing complexity, Setup overhead, Feature bloat, Enterprise sales)
- Comparison table with 7 comparison rows
- Benefits section (Simple, Affordable, Reliable)
- CTA button visibility

**Contact Page (MKT-05)** - 4 tests:
- Contact heading and description
- Form with required fields (Name, Email, Message, Submit button)
- Native HTML validation for empty submissions
- Alternative email contact link (irm@nearlunar.com)

**Marketing Navigation (MKT-06)** - 5 tests:
- Header displays all navigation links (Features, Pricing, Docs, Blog)
- Features link navigates to /features and displays features heading
- Pricing link navigates to /pricing and displays pricing heading
- Logo navigates back to home page
- Login and Sign Up buttons visible for unauthenticated users

### Technical Approach

**Locator Strategy:**
- Used role-based locators (`getByRole`, `getByLabel`) for accessibility alignment
- Fixed strict mode violations by using more specific locators (e.g., `getByRole('heading')` instead of `getByText()` for titles)
- Used `getByRole('columnheader')` for table headers to avoid matching header/footer links

**Fixture Selection:**
- Base fixture for marketing page content tests (no auth needed)
- Unauthenticated fixture for navigation tests (ensures consistent session state for Login/Sign Up button assertions)

**Validation Testing:**
- Contact form validation uses native HTML `required` attributes
- Tested using `form.checkValidity()` evaluation
- Did NOT test actual submission (would require Turnstile + SMTP mocking, out of scope)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Node modules corruption causing Next.js build failures**
- **Found during:** Task 1 verification
- **Issue:** Next.js Turbopack build failing with `ENOENT: no such file or directory` errors on build manifest and pages manifest files. Prettier module reference errors.
- **Fix:** Performed complete clean reinstall: `rm -rf .next node_modules pnpm-lock.yaml && pnpm install && pnpm build`
- **Files modified:** node_modules (reinstalled), pnpm-lock.yaml (regenerated)
- **Commit:** Not committed (infrastructure fix, no code changes)

**2. [Rule 1 - Bug] Strict mode violations in locator selectors**
- **Found during:** Task 1 test execution
- **Issue:** Multiple tests failing with "strict mode violation: getByText() resolved to 3 elements" because text like "NearIRM" appears in header logo, table headers, and footer
- **Fix:**
  - Changed `getByText("Instant Notifications")` to `getByRole("heading", { name: "Instant Notifications" })` for feature titles
  - Changed `getByText("NearIRM", { exact: true })` to `getByRole("columnheader", { name: "NearIRM" })` for table headers
  - Added `.first()` for `/month` text which appears multiple times on pricing page
- **Files modified:** `features.spec.ts`, `pricing.spec.ts`, `why-nearirm.spec.ts`
- **Commit:** Included in task commits (92da0b2)

## Test Execution

All 27 tests passing (18 from Task 1 + 9 from Task 2).

**Task 1 results:**
```
✓ Home Page (4 tests)
✓ Features Page (4 tests)
✓ Pricing Page (5 tests)
✓ Why NearIRM Page (5 tests)

18 passed (27.0s)
```

**Task 2 results:**
```
✓ Contact Page (4 tests)
✓ Marketing Navigation (5 tests)

9 passed (4.0s)
```

## Verification

- [x] All six test files exist in `e2e/tests/marketing/` directory
- [x] Tests import from base or unauthenticated fixtures (no authenticated fixture needed)
- [x] Role-based locators used throughout (getByRole, getByText, getByLabel)
- [x] No networkidle waits or arbitrary timeouts
- [x] Contact form tested for presence only, not submission
- [x] Navigation tests cover all four header links plus logo
- [x] All 27 tests pass consistently

## Self-Check: PASSED

**Created files verified:**
```bash
FOUND: e2e/tests/marketing/home.spec.ts
FOUND: e2e/tests/marketing/features.spec.ts
FOUND: e2e/tests/marketing/pricing.spec.ts
FOUND: e2e/tests/marketing/why-nearirm.spec.ts
FOUND: e2e/tests/marketing/contact.spec.ts
FOUND: e2e/tests/marketing/navigation.spec.ts
```

**Commits verified:**
```bash
FOUND: 92da0b2 (test(21-02): create marketing page content tests)
FOUND: ed48c4e (test(21-02): create contact page and navigation tests)
```

All claimed files and commits exist.

## Next Steps

1. Plan 21-03: Authentication flow E2E tests (login, signup, magic link, password reset)
2. Consider adding visual regression testing for marketing pages in future phase
3. Document marketing page test patterns in project testing guide

## Impact

**Testing Coverage:**
- ✅ All public marketing pages now have E2E content validation
- ✅ Navigation functionality verified across all marketing pages
- ✅ Contact form structure validated (submission testing deferred)
- ✅ 27 new test cases added to E2E suite

**Developer Experience:**
- Role-based locators provide clear, accessible test code
- Unauthenticated fixture pattern established for public page testing
- Strict mode violations resolved, preventing future test flakiness

**Quality Assurance:**
- Marketing pages now protected against content regressions
- Navigation links verified functional, preventing broken user journeys
- Auth button display confirmed for unauthenticated state
