# Requirements: NearIRM v1.3

**Defined:** 2026-02-08
**Core Value:** Alerts reach the right person, reliably, every time.
**Milestone Focus:** Comprehensive E2E test suite — every page, every user flow, CI green and reliable.

## v1.3 Requirements

Requirements for this milestone. Each maps to roadmap phases.

### Test Infrastructure

- [ ] **INFRA-01**: Playwright runs tests against production build (`pnpm build && pnpm start`), not dev server
- [ ] **INFRA-02**: Comprehensive database cleanup covers all BetterAuth and domain tables (FK-aware teardown)
- [ ] **INFRA-03**: Hydration-aware test helpers prevent "click had no effect" failures on Server Components
- [ ] **INFRA-04**: GitHub Actions CI workflow runs E2E tests with MySQL and Redis service containers
- [ ] **INFRA-05**: Testcontainers available as optional local dev dependency (skipped when DATABASE_URL set)
- [ ] **INFRA-06**: Playwright updated to latest stable (1.58.x+)
- [ ] **INFRA-07**: Global setup/teardown handles process cleanup with timeouts (no zombie processes)

### Test Data & Fixtures

- [ ] **FIX-01**: Authenticated Playwright fixture provides pre-logged-in user context per test
- [ ] **FIX-02**: Organization-scoped fixture provides user + org + team context for multi-tenant tests
- [ ] **FIX-03**: Test data factories generate realistic data with worker-specific prefixes (parallel-safe)
- [ ] **FIX-04**: tRPC query cache invalidation pattern established (reload after database seeding)
- [ ] **FIX-05**: drizzle-seed or faker.js generates schema-aware test data

### External Service Mocking

- [ ] **MOCK-01**: HTTP mock server for Polar API (checkout, portal, webhooks) on dedicated port
- [ ] **MOCK-02**: HTTP mock server for WAHA API (WhatsApp messaging) on dedicated port
- [ ] **MOCK-03**: BullMQ job completion polling utility (wait for async job results via database)
- [ ] **MOCK-04**: Playwright `page.route()` patterns for browser-side API interception
- [ ] **MOCK-05**: Webhook replay utilities for simulating Polar subscription events

### Auth Flow Tests

- [ ] **AUTH-01**: User can sign up with email/password and reach dashboard
- [ ] **AUTH-02**: User can sign in with existing credentials
- [ ] **AUTH-03**: Magic link login flow works end-to-end (email extraction, link click, session)
- [ ] **AUTH-04**: Password reset flow works (request, email, reset form, login with new password)
- [ ] **AUTH-05**: Email verification flow completes successfully
- [ ] **AUTH-06**: Unauthenticated user is redirected to login page from protected routes
- [ ] **AUTH-07**: Session persists across page navigations (no re-login required)

### Marketing Site Tests

- [ ] **MKT-01**: Home page loads with hero animation, value proposition, and CTA buttons
- [ ] **MKT-02**: Features page renders capability grid and comparison table
- [ ] **MKT-03**: Pricing page displays plans with monthly/annual toggle
- [ ] **MKT-04**: Why NearIRM page loads with comparison content
- [ ] **MKT-05**: Contact page form submits successfully with validation
- [ ] **MKT-06**: Marketing header navigation links work across all pages
- [ ] **MKT-07**: Documentation pages render with sidebar navigation and search
- [ ] **MKT-08**: Blog index loads with posts and category filtering
- [ ] **MKT-09**: Individual blog post pages render MDX content correctly

### Dashboard CRUD Tests

- [ ] **CRUD-01**: User can create, view, edit, and delete teams
- [ ] **CRUD-02**: User can add and remove team members
- [ ] **CRUD-03**: User can create notification policy with matching rules
- [ ] **CRUD-04**: User can add escalation steps to policy with timeout configuration
- [ ] **CRUD-05**: User can reorder policies by priority (drag-and-drop or position)
- [ ] **CRUD-06**: User can create suppression window for maintenance periods
- [ ] **CRUD-07**: User can create on-call schedule with weekly rotation
- [ ] **CRUD-08**: User can view schedule calendar showing team rotations
- [ ] **CRUD-09**: User can create and view shift overrides on schedule
- [ ] **CRUD-10**: Alert list displays with status filtering (firing, acknowledged, resolved)
- [ ] **CRUD-11**: Alert detail page shows timeline and supports acknowledge/resolve actions
- [ ] **CRUD-12**: User can create and manage webhook integrations
- [ ] **CRUD-13**: User can update notification preferences (channel selection per tier)
- [ ] **CRUD-14**: Organization settings page shows org details and member list

### Billing Flow Tests

- [ ] **BILL-01**: New organization starts with 14-day trial automatically
- [ ] **BILL-02**: Owner can initiate checkout flow via Polar (mocked)
- [ ] **BILL-03**: Plan selection UI shows monthly/yearly options with correct pricing
- [ ] **BILL-04**: Owner can change subscription plan (upgrade/downgrade via mocked Polar)
- [ ] **BILL-05**: Owner can cancel subscription with confirmation dialog
- [ ] **BILL-06**: Non-owner sees read-only billing info (no management actions)
- [ ] **BILL-07**: Subscription banner displays correct status on dashboard pages

### Integration & Advanced Tests

- [ ] **ADV-01**: Grafana Alert Manager webhook delivers alert that appears in alert list
- [ ] **ADV-02**: Generic webhook delivers alert that appears in alert list
- [ ] **ADV-03**: Cross-tenant data isolation verified (org A cannot see org B's data)
- [ ] **ADV-04**: Escalation timing simulation validates step progression
- [ ] **ADV-05**: Alert acknowledgment stops escalation chain

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Cross-browser testing beyond Chromium | Playwright Chromium covers 95% of issues; add Firefox/WebKit later if needed |
| Performance/load testing | Use dedicated tools (k6); E2E tests are for correctness, not performance |
| Visual regression testing | Pixel-perfect screenshots are brittle; test behavior not appearance |
| Security penetration testing | Separate security audit; E2E tests verify access control, not exploit surfaces |
| Real-time polling validation | Complex timing assertions; verify data correctness instead |
| SMS notification testing | SMS not implemented in v1; nothing to test |
| Unit or integration tests | Different scope; this milestone is E2E only |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| INFRA-01 | Phase 18 | Pending |
| INFRA-02 | Phase 18 | Pending |
| INFRA-03 | Phase 18 | Pending |
| INFRA-04 | Phase 18 | Pending |
| INFRA-05 | Phase 18 | Pending |
| INFRA-06 | Phase 18 | Pending |
| INFRA-07 | Phase 18 | Pending |
| FIX-01 | Phase 19 | Pending |
| FIX-02 | Phase 19 | Pending |
| FIX-03 | Phase 19 | Pending |
| FIX-04 | Phase 19 | Pending |
| FIX-05 | Phase 19 | Pending |
| MOCK-01 | Phase 20 | Pending |
| MOCK-02 | Phase 20 | Pending |
| MOCK-03 | Phase 20 | Pending |
| MOCK-04 | Phase 20 | Pending |
| MOCK-05 | Phase 20 | Pending |
| AUTH-01 | Phase 21 | Pending |
| AUTH-02 | Phase 21 | Pending |
| AUTH-03 | Phase 21 | Pending |
| AUTH-04 | Phase 21 | Pending |
| AUTH-05 | Phase 21 | Pending |
| AUTH-06 | Phase 21 | Pending |
| AUTH-07 | Phase 21 | Pending |
| MKT-01 | Phase 21 | Pending |
| MKT-02 | Phase 21 | Pending |
| MKT-03 | Phase 21 | Pending |
| MKT-04 | Phase 21 | Pending |
| MKT-05 | Phase 21 | Pending |
| MKT-06 | Phase 21 | Pending |
| MKT-07 | Phase 21 | Pending |
| MKT-08 | Phase 21 | Pending |
| MKT-09 | Phase 21 | Pending |
| CRUD-01 | Phase 22 | Pending |
| CRUD-02 | Phase 22 | Pending |
| CRUD-03 | Phase 22 | Pending |
| CRUD-04 | Phase 22 | Pending |
| CRUD-05 | Phase 22 | Pending |
| CRUD-06 | Phase 22 | Pending |
| CRUD-07 | Phase 22 | Pending |
| CRUD-08 | Phase 22 | Pending |
| CRUD-09 | Phase 22 | Pending |
| CRUD-10 | Phase 22 | Pending |
| CRUD-11 | Phase 22 | Pending |
| CRUD-12 | Phase 22 | Pending |
| CRUD-13 | Phase 22 | Pending |
| CRUD-14 | Phase 22 | Pending |
| BILL-01 | Phase 23 | Pending |
| BILL-02 | Phase 23 | Pending |
| BILL-03 | Phase 23 | Pending |
| BILL-04 | Phase 23 | Pending |
| BILL-05 | Phase 23 | Pending |
| BILL-06 | Phase 23 | Pending |
| BILL-07 | Phase 23 | Pending |
| ADV-01 | Phase 24 | Pending |
| ADV-02 | Phase 24 | Pending |
| ADV-03 | Phase 24 | Pending |
| ADV-04 | Phase 24 | Pending |
| ADV-05 | Phase 24 | Pending |

**Coverage:**
- v1.3 requirements: 59 total
- Mapped to phases: 59 (100%)
- Unmapped: 0

**Phase breakdown:**
- Phase 18 (Test Infrastructure): 7 requirements (INFRA 1-7)
- Phase 19 (Test Data & Fixtures): 5 requirements (FIX 1-5)
- Phase 20 (External Service Mocking): 5 requirements (MOCK 1-5)
- Phase 21 (Auth & Marketing Tests): 16 requirements (AUTH 1-7, MKT 1-9)
- Phase 22 (Dashboard CRUD Tests): 14 requirements (CRUD 1-14)
- Phase 23 (Billing Flow Tests): 7 requirements (BILL 1-7)
- Phase 24 (Integration & Advanced Tests): 5 requirements (ADV 1-5)

---
*Requirements defined: 2026-02-08*
*Last updated: 2026-02-08*
