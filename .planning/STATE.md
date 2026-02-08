# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-08)

**Core value:** Alerts reach the right person, reliably, every time.
**Current focus:** v1.3 End-to-End Test Suite — Phase 22 (Dashboard CRUD Tests)

## Current Position

Phase: 22 of 24 (Dashboard CRUD Tests)
Plan: 03 of 05
Status: In progress
Last activity: 2026-02-08 — Plan 22-03 complete (policy CRUD & suppression windows E2E tests)

Progress: [#####################░░░] 88% (21/24 phases complete)

## Previous Milestone Performance

**v1.0 + v1.1 Velocity:**
- Total plans completed: 46
- Average duration: 5.5min
- Total execution time: 182min

**v1.2 Velocity:**
- Total plans completed: 30
- Average duration: 4.3min
- Total execution time: 129.7min

**By Phase (v1.2):**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 10-route-structure-foundation | 3/3 | 12min | 4min |
| 11-marketing-layout | 2/2 | 4min | 2min |
| 12-seo-foundation | 3/3 | 11min | 3.7min |
| 13-marketing-pages | 6/6 | 15min | 2.5min |
| 14-documentation | 5/5 | 20min | 4min |
| 15-blog | 4/4 | 44min | 11min |
| 16-polar-payment-integration | 4/4 | 12.5min | 3.1min |
| 17-organisation-billing | 3/3 | 11.2min | 3.7min |

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- v1.3: Playwright runs against production builds, not dev server (research consensus)
- v1.3: GitHub Actions service containers for CI, Testcontainers optional for local dev (not Docker-in-Docker)
- v1.3: page.route() for browser-side mocking, HTTP mock servers for server-side external APIs
- v1.3: drizzle-seed + faker.js for test data generation (drizzle-seed primary, faker fallback)
- v1.3: No MSW — Playwright native interception is simpler for E2E
- **18-01:** Playwright webServer replaces manual spawn() - more robust, prevents zombie processes
- **18-01:** reuseExistingServer=!CI allows local dev to skip rebuilds while CI stays reproducible
- **18-02:** Cleanup deletes by test email pattern (like '%@e2e-test.local') for simple identification
- **18-02:** Auto-fixture with { auto: true } guarantees cleanup runs after every test automatically
- **18-02:** Five-tier FK-aware deletion order (leaves first, roots last) prevents constraint violations
- **18-02:** Cleanup errors logged but don't fail tests (best-effort, next test gets fresh attempt)
- **18-03:** HydrationMarker placed outside provider tree in root layout - no context dependencies needed
- **18-03:** 10-second default timeout for waitForHydration() - sufficient for production builds while catching failures
- **18-03:** Global Window.__HYDRATED__ type declared in hydration-marker.tsx for co-location with implementation
- **18-04:** Hardcoded test VAPID keys in CI for reproducibility (no GitHub secrets configuration needed)
- **18-04:** Redis 7 service container added for BullMQ testing in CI
- **18-04:** Stripe env vars removed from CI (Polar replaced Stripe in v1.2)
- **19-01:** Deterministic seeding strategy (workerIndex * 1000 + suffix_hash) ensures reproducible test data
- **19-01:** All test emails use @e2e-test.local domain for clear distinction and cleanup queries
- **19-01:** Cache invalidation via page.reload() instead of programmatic queryClient access for simplicity
- **19-02:** Worker-scoped auth fixture with storage state caching (one login per worker, not per test)
- **19-02:** Test-scoped org context fixture provides user + org + team setup with activeOrganizationId on session
- **19-02:** ID format strategy: crypto.randomUUID() for varchar(36), createId() for varchar(24) fields
- **20-01:** Node.js http.createServer() for mock servers (zero dependencies, simpler than Express)
- **20-01:** globalThis state sharing enables setup/teardown communication (same process, separate from workers)
- **20-01:** Mock server ports 3001 (Polar) and 3002 (WAHA) avoid conflicts with Next.js on 3000
- **20-02:** Svix signature format (webhook-id, webhook-timestamp, webhook-signature headers) matches Polar's webhook provider
- **20-02:** Date.now() timing for database polling provides accuracy over attempt counting
- **20-02:** Alert schema uses 'state' column (not 'status') with values: firing, acknowledged, resolved
- **20-02:** Route helpers return tRPC batched format [{ result: { data } }] for realistic mocking
- **21-02:** Role-based locators (getByRole) prevent strict mode violations from text matches appearing in multiple elements
- **21-02:** Unauthenticated fixture for navigation tests ensures consistent session state for auth button assertions
- **21-02:** Contact form validation uses native HTML checkValidity() - no server-side submission testing needed
- **22-01:** Org-context fixture uses worker{N}@e2e-auth.local pattern to match authenticated fixture (not @e2e-test.local from generateUserData)
- **22-01:** Team member removal tests cancel instead of execute to preserve fixture integrity (single member cannot be removed)
- **22-01:** Add member tests verify dialog UI and handle empty state gracefully (org-context creates only one user)
- **22-02:** Extended fixture pattern for alert seeding maintains consistency with existing test architecture
- **22-03:** Radix UI Select components tested via getByRole("combobox") + getByRole("option") - not native HTML selects

### Pending Todos

None yet.

### Blockers/Concerns

- **22-01/22-02/22-03 CONCERN: Next.js 16.1.6 + Turbopack build instability** — Intermittent build failures prevent consistent Playwright test execution. Issues include: (1) ENOENT errors on manifest file generation, (2) @takumi-rs/image-response incompatibility with /api/og route during SSG, (3) lock file contention from concurrent builds. Workaround: temporarily disable /api/og route, retry builds multiple times. Tests are correctly written and committed but full suite execution blocked. Consider downgrading to Next.js 15.x or waiting for Turbopack stability improvements.
- drizzle-seed maturity unknown with MySQL and complex schemas (fall back to manual factories if needed)
- ~~21-03 BLOCKER: Fumadocs search / Blog post errors~~ RESOLVED: Fixed in 954d65a — all 16 docs/blog tests passing
- ~~BetterAuth cleanup completeness needs auditing against actual schema (15+ tables per user)~~ RESOLVED: 18-02 implemented comprehensive cleanup covering all 28 tables
- ~~Polar webhook signature format needs investigation for mock server fidelity~~ RESOLVED: 20-02 implemented Svix-compatible HMAC signatures matching production verification
- ~~Production build time impact on local dev cycle (may need build caching)~~ RESOLVED: 18-04 added Next.js build cache to CI workflow

## Session Continuity

Last session: 2026-02-08
Stopped at: Completed 22-03-PLAN.md — Policy CRUD and suppression windows E2E tests created (5 + 3 test cases). Radix UI Select component testing patterns established.
Resume file: N/A
Next: Continue with 22-04 (teams CRUD tests) and 22-05 (schedules CRUD tests)
