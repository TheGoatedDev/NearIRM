# Project Research Summary

**Project:** NearIRM E2E Testing Infrastructure
**Domain:** E2E test suite for multi-tenant SaaS IRM application
**Researched:** 2026-02-07
**Confidence:** HIGH

## Executive Summary

NearIRM already has a functional E2E foundation: 6 auth tests in `e2e/tests/auth/`, a working global-setup/teardown lifecycle, direct database helpers for BetterAuth token extraction, and a Playwright config targeting localhost:3000. The research task was not "how do we start E2E testing" but rather "how do we scale from 6 tests to comprehensive coverage without creating a flaky, unmaintainable mess." The answer is straightforward: keep the existing patterns that work, add targeted infrastructure for external service mocking and queue testing, and resist over-engineering the container strategy.

The most important architectural tension surfaced by the researchers is around **Testcontainers vs GitHub Actions service containers**. The STACK researcher recommended Testcontainers as the primary approach for both local and CI. The ARCHITECTURE and PITFALLS researchers pushed back hard, noting that the current GitHub Actions service container setup already works, Testcontainers adds Docker-in-Docker complexity in CI (2-5 minute startup vs 30-60 seconds), and local developers can simply use their existing MySQL/Redis instances. **The consensus recommendation: use GitHub Actions service containers for CI, make Testcontainers optional for local dev when Docker is available.** This avoids a rewrite of working infrastructure while preserving the option to adopt Testcontainers later.

The second critical finding is that the current test setup runs against `pnpm dev` (the Next.js development server). All researchers agree this must migrate to `pnpm build && pnpm start` (production builds) to catch hydration mismatches, build-time errors, and performance regressions. This is the single highest-impact change to make before writing any new tests.

## Key Findings

### Recommended Stack

The existing Playwright setup is solid and requires only minor additions. No new testing frameworks needed.

**Core technologies (keep):**
- **Playwright 1.58.x** -- already installed at 1.57.0, update recommended for CI trace improvements
- **Existing auth helpers** -- direct DB token extraction for BetterAuth works well, keep as-is
- **Existing global-setup/teardown** -- functional lifecycle, extend rather than replace

**New additions (install):**
- **testcontainers + @testcontainers/mysql + @testcontainers/redis** -- optional local dev isolation; skip if DATABASE_URL already set
- **drizzle-seed** -- schema-aware test data generation using existing Drizzle schema
- **@faker-js/faker** -- supplementary edge-case data generation (long strings, special characters)

**Explicitly rejected:**
- **MSW** -- Playwright's native `page.route()` is simpler and more reliable for E2E network mocking
- **supertest** -- tests go through browser, not direct HTTP
- **dotenv-cli** -- global-setup.ts already handles env loading
- **docker-compose** -- Testcontainers API is more flexible when needed

### Expected Features

The FEATURES researcher identified 5 priority tiers for test coverage. See `FEATURES.md` for the full matrix.

**Must have (table stakes):**
- Auth flows (signup, login, magic link, password reset, session persistence)
- Organization CRUD and member invitation
- Team CRUD and member assignment
- Notification policy CRUD with escalation step ordering
- Schedule rotation creation and calendar view
- Alert list, detail, acknowledge, and resolve actions
- Integration configuration (webhook URLs)
- Billing flows (trial, checkout, plan change, cancellation)

**Should have (differentiators):**
- Cross-tenant data isolation validation (security-critical)
- Escalation timing simulation with mocked clocks
- Email integration testing (magic link extraction, invitation delivery)
- Webhook ingestion tests (Grafana Alert Manager, generic)
- Drag-and-drop policy step reordering

**Defer (post-MVP):**
- Cross-browser testing beyond Chromium
- Performance/load testing (use dedicated tools like k6)
- Real-time polling validation
- Security penetration testing
- Visual regression testing

**Anti-features (do NOT build):**
- Pixel-perfect visual regression tests
- Mocking tRPC or the database layer
- Exhaustive CRUD form variation tests
- Hard-coded sleep/wait times
- Shared test data across parallel tests

### Architecture Approach

The architecture extends the existing `e2e/` directory structure with new fixture, utility, and test directories. The core pattern is "fixture-based seeding" where each test creates its own isolated data via Playwright fixtures, uses it, and cleans up in teardown. External APIs (Polar, WAHA) are mocked via lightweight HTTP servers started in global-setup, while internal async processing (BullMQ) is verified via database polling rather than queue mocking.

**Major components:**
1. **`e2e/setup/containers.ts`** -- optional Testcontainers lifecycle; skips if DATABASE_URL already set
2. **`e2e/setup/mock-servers.ts`** -- HTTP mock servers for Polar (port 3001) and WAHA (port 3002)
3. **`e2e/utils/redis-helpers.ts`** -- BullMQ queue inspection, job completion polling, queue draining
4. **`e2e/fixtures/authenticated.ts`** -- pre-logged-in user context via Playwright fixtures
5. **`e2e/fixtures/organization.ts`** -- user + org + team context for multi-tenant tests
6. **Page Object Models** -- one per route (`e2e/pages/dashboard/teams.page.ts`, etc.)

**Key patterns:**
- **Optional Testcontainers** -- containers start only if no DATABASE_URL in env
- **Database-first verification** -- verify behavior via DB queries, not HTTP interception
- **Two-tier mocking** -- HTTP mocks for external APIs, DB stubs for fire-and-forget services
- **BullMQ queue polling** -- poll for job completion instead of mocking workers

### Critical Pitfalls

All four researchers converged on the same top concerns:

1. **Testing against dev server instead of production build** -- Dev server hydration timing, HMR interference, and Turbopack vs webpack differences cause false positives. Migrate to `pnpm build && pnpm start` in playwright.config.ts webServer. Address in Phase 1.

2. **Incomplete database cleanup in multi-tenant context** -- Current `cleanupTestUser()` misses sessions, org memberships, invitations, and domain-specific data. BetterAuth creates records across 15+ tables per user. Implement comprehensive FK-aware cleanup or adopt database-per-worker strategy. Address in Phase 1.

3. **Hydration race conditions in Server Component tests** -- Playwright sees visible buttons before React hydration completes, causing "click had no effect" failures. Add `data-hydrated` markers or use `networkidle` wait strategy. Worse on slow CI machines. Address in Phase 1.

4. **BullMQ job processing timing** -- Tests trigger async jobs but don't wait for completion, causing intermittent failures. Implement database polling for job results or disable async processing in test env. Address in Phase 3.

5. **Testcontainers Docker-in-Docker failures in CI** -- 2-5 minute startup, image pull timeouts, port conflicts, memory exhaustion. Keep GitHub Actions service containers for CI. Address by not migrating away from current approach.

## Researcher Consensus and Conflicts

### Consensus

All four researchers agreed on:
- Playwright is the right framework (already installed, excellent TypeScript support)
- Do NOT mock tRPC or the database layer in E2E tests
- Use `page.route()` instead of MSW for network mocking
- Tests must run against production builds, not dev server
- Each test must create and clean up its own data
- Chromium-only in CI is sufficient
- Page Object Model pattern for selector management

### Conflicts

| Topic | STACK Researcher | ARCHITECTURE/PITFALLS Researchers | Resolution |
|-------|-----------------|-----------------------------------|------------|
| **Testcontainers in CI** | Recommended as primary for both local and CI | Recommended GitHub Actions service containers for CI, Testcontainers optional for local | **Use service containers in CI.** Testcontainers adds Docker-in-Docker complexity for no benefit when service containers already work. Make Testcontainers optional for local dev. |
| **MSW usage** | Initially recommended, then self-corrected to `page.route()` | Not discussed | **Use `page.route()`.** STACK researcher caught this during their own analysis. |
| **Mock server approach** | Recommended Playwright route mocking | Recommended lightweight HTTP servers in global-setup | **Use HTTP mock servers for server-side calls (Polar API, WAHA API) and `page.route()` for browser-side interception.** Both are needed for different layers. |
| **drizzle-seed maturity** | Rated MEDIUM confidence | Not assessed | **Install but have faker.js as fallback.** Limited real-world examples but official Drizzle team support. |

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Test Infrastructure Foundation

**Rationale:** Every subsequent phase depends on reliable infrastructure. The dev-server-vs-production-build issue and incomplete cleanup will undermine all future tests if not addressed first.

**Delivers:** Production build test target, comprehensive DB cleanup, hydration-aware test helpers, CI workflow with service containers, process cleanup verification.

**Addresses features:** None directly -- this is pure infrastructure.

**Avoids pitfalls:** #1 (dev server), #2 (cleanup), #3 (hydration), #5 (CI containers), #10 (process leaks).

**Details:**
- Migrate `webServer.command` from `pnpm dev` to `pnpm build && pnpm start`
- Implement comprehensive `cleanupTestUser()` covering all FK relationships
- Add hydration markers or adopt `networkidle` wait strategy
- Create GitHub Actions workflow with MySQL and Redis service containers
- Add timeout-based process cleanup in global-teardown
- Install Testcontainers as optional local-dev dependency
- Update Playwright to 1.58.x
- Establish read-only auth user convention for storageState reuse

### Phase 2: Test Data and Fixtures

**Rationale:** Before writing feature tests, you need reusable fixtures for authenticated users, organizations, and teams. The fixture pattern prevents test data duplication and ensures cleanup.

**Delivers:** Authenticated and org-scoped Playwright fixtures, test data factories, drizzle-seed integration, worker-specific data namespacing.

**Addresses features:** Organization creation, team creation (as test prerequisites).

**Avoids pitfalls:** #7 (auth state mutation), #9 (parallel data collision), #14 (missing factories).

**Details:**
- Create `e2e/fixtures/authenticated.ts` with per-test user lifecycle
- Create `e2e/fixtures/organization.ts` with org + team scaffolding
- Install drizzle-seed and @faker-js/faker
- Add worker-specific prefixes to all test data generators
- Establish tRPC cache invalidation patterns (reload after DB seeding)

### Phase 3: External Service Mocking

**Rationale:** IRM features depend on external services (Polar billing, WAHA notifications, SMTP emails). Mock infrastructure must exist before testing these flows.

**Delivers:** HTTP mock servers for Polar and WAHA, BullMQ job polling utilities, email verification helpers, Playwright route mocking patterns.

**Addresses features:** Billing flows (mocked Polar), notification delivery verification, email integration.

**Avoids pitfalls:** #4 (external service calls), #8 (BullMQ timing).

**Details:**
- Implement `e2e/setup/mock-servers.ts` with Polar and WAHA endpoints
- Implement `e2e/utils/redis-helpers.ts` with `waitForJobCompletion()`
- Configure BullMQ workers to start in global-setup alongside dev server
- Add Playwright `page.route()` patterns for OAuth callback mocking
- Create webhook replay utilities for Polar subscription events

### Phase 4: Auth and Marketing Tests

**Rationale:** Auth tests already exist (6 tests). Extend them and add low-complexity marketing page tests. Quick wins that validate infrastructure from Phases 1-3.

**Delivers:** Extended auth flow coverage, marketing page smoke tests.

**Addresses features:** Magic link, password reset, landing page, pricing page, docs search, contact form.

**Avoids pitfalls:** #13 (implementation details -- use role-based selectors).

### Phase 5: Dashboard CRUD Tests

**Rationale:** Core IRM features -- teams, policies, schedules, alerts. Depends on org-scoped fixtures from Phase 2.

**Delivers:** Full CRUD test coverage for IRM domain entities.

**Addresses features:** Team CRUD, notification policy CRUD, schedule rotation, alert list/detail/acknowledge/resolve, integration configuration.

**Avoids pitfalls:** #6 (tRPC cache invalidation), #9 (multi-tenant data isolation).

### Phase 6: Billing Flow Tests

**Rationale:** Revenue path testing depends on Polar mock infrastructure from Phase 3.

**Delivers:** Trial activation, checkout flow, plan upgrade/downgrade, cancellation tests.

**Addresses features:** Trial period, plan selection, checkout, plan change, cancellation, billing info display.

**Avoids pitfalls:** #4 (mocked Polar, not real API).

### Phase 7: Integration and Advanced Tests

**Rationale:** Complex tests that depend on all previous infrastructure. Webhook ingestion, escalation timing, cross-tenant security.

**Delivers:** Webhook ingestion tests, escalation flow simulation, cross-tenant data isolation validation.

**Addresses features:** Grafana webhook, generic webhook, escalation timing, acknowledgment timeout, cross-tenant access prevention.

**Avoids pitfalls:** #8 (BullMQ timing via polling utilities).

### Phase Ordering Rationale

- **Phases 1-3 before 4-7:** Infrastructure must be solid before feature tests. Writing tests on broken infrastructure creates tech debt that compounds.
- **Phase 2 before 5:** Dashboard CRUD tests need org-scoped fixtures. Building fixtures inline creates duplication.
- **Phase 3 before 6-7:** Billing and integration tests need mock servers. Without them, tests either hit real APIs (flaky, costly) or skip critical paths.
- **Phase 4 before 5:** Auth and marketing tests are simpler and validate that the infrastructure works before tackling complex multi-step CRUD flows.
- **Phase 7 last:** Advanced tests (timing, security, webhooks) are highest complexity and lowest frequency. They deliver important coverage but have the highest implementation cost.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 3 (External Service Mocking):** Polar webhook signature verification in tests, BullMQ worker lifecycle management, and the specific mock server response contracts all need investigation against the actual application code.
- **Phase 7 (Integration and Advanced Tests):** Clock mocking for escalation timing, cross-tenant security test methodology, and webhook payload format verification need research.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Infrastructure):** Well-documented Playwright CI patterns, standard production build configuration.
- **Phase 2 (Fixtures):** Playwright fixture documentation is excellent; drizzle-seed has official docs.
- **Phase 4 (Auth/Marketing):** Extends existing 6 auth tests; marketing tests are simple page-load checks.
- **Phase 5 (Dashboard CRUD):** Standard form interaction tests with established Page Object Model patterns.
- **Phase 6 (Billing):** Standard checkout flow testing with mocked payment provider.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Playwright, Testcontainers, and faker.js are well-documented. drizzle-seed is MEDIUM (newer library, fewer examples). |
| Features | HIGH | Feature prioritization based on standard SaaS testing patterns and IRM domain analysis. Well-sourced from 2025-2026 guides. |
| Architecture | HIGH | Extends existing working patterns. Container strategy validated against GitHub Actions docs and Testcontainers Node.js docs. |
| Pitfalls | HIGH | Pitfalls drawn from real Next.js 16 hydration issues, documented CI failures, and established Playwright anti-patterns. |

**Overall confidence:** HIGH

### Gaps to Address

- **drizzle-seed real-world validation:** Limited examples of drizzle-seed with MySQL and complex schemas. Test during Phase 2 and fall back to manual factories if it struggles with the NearIRM schema.
- **BetterAuth cleanup completeness:** The exact set of tables BetterAuth creates per user needs auditing against the actual schema. Current cleanup may miss tables added since the initial 6 tests were written.
- **Polar webhook signature format:** Mock servers need to produce valid (or bypassable) webhook signatures. Need to check if the app validates signatures in test mode.
- **BullMQ worker initialization path:** Whether workers start inside the Next.js process or as separate processes affects how global-setup manages them. Needs codebase investigation during Phase 3 planning.
- **Production build time impact:** Switching from `pnpm dev` to `pnpm build && pnpm start` adds build time to every test run. May need build caching strategy for local development.

## Sources

### Primary (HIGH confidence)
- [Playwright Documentation](https://playwright.dev/docs/intro) -- auth, CI setup, fixtures, network mocking, page object model
- [Testcontainers for Node.js](https://node.testcontainers.org/) -- MySQL, Redis modules, GitHub Actions compatibility
- [Next.js Testing: Playwright](https://nextjs.org/docs/app/guides/testing/playwright) -- integration patterns, webServer config
- [Playwright CI Introduction](https://playwright.dev/docs/ci-intro) -- GitHub Actions workflow, artifact upload
- [GitHub Actions Service Containers](https://www.freecodecamp.org/news/how-to-run-integration-tests-with-github-service-containers/) -- MySQL, Redis in CI

### Secondary (MEDIUM confidence)
- [Drizzle ORM Seeding](https://orm.drizzle.team/docs/seed-overview) -- drizzle-seed API, schema-aware generation
- [Testcontainers Best Practices](https://www.docker.com/blog/testcontainers-best-practices/) -- CI patterns, startup optimization
- [BullMQ Integration Testing](https://oneuptime.com/blog/post/2026-01-21-bullmq-integration-testing/view) -- queue inspection, worker testing
- [Next.js Hydration Errors 2026](https://medium.com/@blogs-world/next-js-hydration-errors-in-2026-the-real-causes-fixes-and-prevention-checklist-4a8304d53702) -- hydration timing, SSR/CSR mismatch

### Tertiary (LOW confidence)
- [Mock database in Svelte tests with Drizzle](https://mainmatter.com/blog/2025/08/21/mock-database-in-svelte-tests/) -- drizzle-seed patterns (different framework, may not transfer)

---
*Research completed: 2026-02-08*
*Ready for roadmap: yes*
