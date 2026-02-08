# Feature Landscape: E2E Test Coverage for SaaS IRM

**Domain:** End-to-end testing for incident response management SaaS application
**Researched:** 2026-02-07
**Confidence:** HIGH (based on current E2E testing best practices, Playwright patterns, and SaaS-specific testing requirements)

## Table Stakes

Features users expect from a comprehensive E2E test suite. Missing any = incomplete test coverage that won't catch regressions.

### Core Authentication Flows
| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Signup flow | Auth is critical user path, must never break | Medium | Email verification, unique constraints |
| Login (email/password) | Most common auth method, broken = locked users | Low | Form validation, session creation |
| Magic link authentication | Passwordless auth increasingly common in SaaS | High | Email service integration, token extraction |
| Password reset flow | Users expect password recovery | Medium | Email service, token lifecycle |
| Session persistence | Users expect to stay logged in | Low | Cookie/session verification |
| Logout | Users must be able to end sessions | Low | Session cleanup verification |
| Protected route access | Unauthenticated users shouldn't reach app | Low | Redirect to login |

### Multi-Tenant Organization Management
| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Organization creation | Core SaaS tenant isolation | Medium | First-time setup flow |
| Organization switching | Multi-tenant users need context switching | Medium | Data isolation verification critical |
| Member invitation | Team collaboration = invite flow | Medium | Email delivery, invitation acceptance |
| Member removal | Org admins expect member management | Low | Access revocation |
| Team CRUD operations | Core IRM requirement | Low | Standard form flows |
| Team member assignment | Users join teams within orgs | Medium | Multiple team membership |

### Billing and Subscription
| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Trial period activation | SaaS standard = free trial | Low | Date validation, feature access |
| Plan selection (monthly/yearly) | Pricing page → checkout | High | Payment provider integration mock |
| Checkout flow | Money path = highest priority | High | Polar.sh integration, external redirect |
| Plan upgrade/downgrade | Users expect plan flexibility | Medium | Proration, immediate access change |
| Plan cancellation | Required by consumer protection | Medium | Subscription end, data retention |
| Billing info display | Users need billing visibility | Low | Current plan, renewal date |

### Core IRM Feature CRUD
| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Notification policy create | Core IRM feature | Medium | Multi-step form, escalation rules |
| Policy edit/delete | Users expect full CRUD | Low | Standard operations |
| Policy step ordering | Escalation = ordered steps | High | Drag-and-drop reordering |
| Schedule rotation create | On-call scheduling core feature | Medium | Weekly rotation setup |
| Schedule calendar view | Users expect visual calendar | Medium | Date rendering, current on-call |
| Shift swap functionality | On-call flexibility requirement | Medium | Two-user coordination |
| Alert list with filtering | Users need to find alerts | Medium | Search, filter, pagination |
| Alert detail view | Users need alert context | Low | Lifecycle state, actions available |
| Alert acknowledge action | Core IRM workflow | Medium | State change, notification stop |
| Alert resolve action | Core IRM workflow | Medium | Final state, timeline complete |
| Integration configuration | Users need webhook URLs | Low | Copy URL, display config |

### Marketing and Public Pages
| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Landing page loads | Entry point must work | Low | Marketing site availability |
| Pricing page with toggle | Monthly/yearly pricing = standard | Low | Toggle interaction |
| Contact form submission | Lead generation path | Medium | Form validation, delivery |
| Documentation search | Users expect doc search | Medium | Fumadocs search functionality |
| Blog post rendering | Content must display | Low | MDX rendering, metadata |
| RSS feed generation | Blog standard | Low | XML generation |

### User Preferences
| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Notification channel settings | Users control how they're notified | Medium | Per-tier channel selection |
| User profile update | Users expect profile management | Low | Standard form |

## Differentiators

Tests that catch real-world issues specific to incident response management and multi-tenant SaaS. These go beyond table stakes to validate production reliability.

### Multi-Tenant Data Isolation
| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Cross-tenant access prevention | Security = trust = revenue | High | Modify API params, forged tokens, SQL injection attempts |
| Org context persistence | Users shouldn't see wrong org data | Medium | Switch orgs, verify all pages show correct data |
| Team membership verification | Users only see their teams | Medium | Login as different users, verify team lists |
| Alert ownership validation | Critical: alerts must stay within org | High | Cannot access other org's alerts via URL manipulation |

### Real-Time Update Validation
| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Alert list auto-refresh | New alerts appear without refresh | High | Polling mechanism, WebSocket if used |
| On-call status real-time updates | Schedule changes reflect immediately | Medium | Dashboard widget updates |
| Notification delivery confirmation | Users see delivery status | Medium | Timeline updates after notification sent |

### Escalation and Timing
| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Policy escalation flow simulation | Core IRM value = reliable escalation | High | Mock time advancement, verify step execution |
| Acknowledgment timeout re-escalation | Ensures alerts aren't ignored | High | Time-based testing with mocked clock |
| Auto-resolve after timeout | Prevents alert buildup | Medium | Time-based testing |
| Suppression window enforcement | Maintenance mode = no false alerts | Medium | Date/time range validation |

### Email Integration Testing
| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Magic link extraction | E2E tests need programmatic email access | High | Mailosaur, MailSlurp, or similar service |
| Email verification flow | New users must verify email | High | Email capture, link extraction |
| Invitation email delivery | Org invites must reach recipients | High | Email service integration in tests |
| Password reset email | Users must receive reset links | High | Email service integration in tests |

### Complex UI Interactions
| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Drag-and-drop policy step reordering | Visual interaction = needs E2E validation | High | Playwright dragTo, verify new order persisted |
| Calendar date navigation | Schedule view needs date interaction | Medium | Date picker, week navigation |
| Modal workflows | Create/edit forms in modals | Low | Modal open/close, form submission |
| Dropdown and select interactions | Form inputs throughout app | Low | Select options, verify selections |

### Webhook and Integration Testing
| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Grafana Alert Manager webhook | External alert ingestion must work | High | Mock webhook sender, verify alert created |
| Generic webhook receiver | Custom integrations | High | Mock sender, verify parsing |
| Webhook URL copy functionality | Users need URLs for external config | Low | Copy button, verify clipboard |

### Billing Edge Cases
| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Trial expiration behavior | Users expect grace period or lockout | Medium | Mock time, verify feature access |
| Write operation subscription guard | Only active subs can write | Medium | Attempt write with expired sub |
| Polar checkout redirect and return | External payment flow | High | Mock Polar responses, verify success/failure |

## Anti-Features

Test patterns to deliberately NOT implement. Common mistakes in E2E testing that create more pain than value.

### Over-Testing UI Details
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Pixel-perfect visual regression | Brittle, slow, high false positives | Test functional behavior, not CSS |
| Testing CSS classes applied | Implementation detail, not user behavior | Verify visible text, buttons work |
| Exhaustive color/spacing validation | Belongs in visual design QA, not E2E | Trust component library, test interactions |
| Testing every button hover state | Not user-facing bug risk | Test clicks work, skip hover states |

### Over-Mocking and Under-Integration
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Mocking database | Defeats E2E purpose | Use Testcontainers for real MySQL |
| Mocking tRPC layer | Tests won't catch API bugs | Run full Next.js app in tests |
| Mocking too much auth flow | Won't catch auth integration bugs | Test real Better Auth flows |
| Stubbing all external services at network level | Misses integration contract issues | Mock only unavoidable externals (Polar, WAHA) |

### Test Duplication
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Testing every CRUD form variation | Repetitive, maintenance burden | Test one complete CRUD flow per entity |
| Testing same flow in every browser | Slow, diminishing returns | Chromium only, unless browser-specific bugs |
| Re-testing unit-tested logic | Belongs in unit tests | E2E tests for user flows only |
| Testing all field validation rules | Belongs in unit/component tests | Test one validation failure, one success |

### Timing and Concurrency Traps
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Hard-coded sleep/wait times | Flaky, slow tests | Use Playwright auto-wait, waitFor conditions |
| Prioritizing test execution order | Creates hidden dependencies | Every test must be independent |
| Shared test data across tests | Race conditions, failures in parallel | Unique data per test |
| Testing race conditions in E2E | Nearly impossible to reproduce reliably | Unit test race conditions |

### Maintenance Nightmares
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| No Page Object Model | Brittle selectors everywhere | Centralize selectors in page objects |
| Testing via complex CSS selectors | Breaks on UI changes | Use test IDs, accessible roles, visible text |
| Assertions without context | Debugging "expected true, got false" | Descriptive assertion messages |
| Monolithic test files | Slow, hard to maintain | One test file per feature/page |

### Scope Creep
| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| Performance testing in E2E | Wrong tool for the job | Use dedicated load testing (Artillery, k6) |
| Security penetration testing | Requires specialized tools | Use dedicated security scanners |
| Cross-browser compatibility matrix | Expensive, slow feedback | Playwright Chromium only for E2E, browser testing separately |
| Testing error logging/telemetry | Implementation detail | Test user-visible error states only |
| Testing email delivery reliability | External service concern | Mock email service, verify send was called |

## Feature Dependencies

### Test Infrastructure Prerequisites
```
Authentication tests → All other tests (need logged-in user)
Organization creation → All multi-tenant features (need org context)
Email service mock → Magic links, verification, invitations
Database (Testcontainers) → All persistence tests
Mocked payment provider → Billing flow tests
Mocked notification services → Alert delivery tests (WAHA, Slack)
```

### User Flow Dependencies
```
Signup → Email verification → Login → Dashboard
Organization creation → Team creation → Member invitation
Team creation → Schedule creation → On-call assignment
Schedule creation → Notification policy (with team targeting)
Integration setup → Alert ingestion → Notification delivery
Alert ingestion → Alert list → Alert detail → Acknowledge/Resolve
Trial activation → Plan selection → Checkout → Active subscription
```

### Data Dependencies
```
User → Session → Protected routes
Organization → Teams → Team members
Teams → Schedules → On-call rotation
Notification policies → Teams/Schedules → Alert routing
Alerts → Policies → Notifications
Subscription → Write operations (guard)
```

## MVP Test Suite Recommendation

For initial E2E test suite (v1.3), prioritize based on risk and user impact:

### Phase 1: Authentication and Core Flows (Critical)
1. **Signup and login** - Broken auth = no users
2. **Organization creation** - Multi-tenancy foundation
3. **Team creation** - IRM core concept
4. **Alert list and detail** - Primary user interface

### Phase 2: IRM Core Features (High Priority)
5. **Notification policy CRUD** - Alert routing logic
6. **Schedule creation and on-call view** - On-call management
7. **Alert acknowledge/resolve** - Core IRM actions
8. **Integration configuration** - Alert ingestion

### Phase 3: Billing and Membership (High Priority)
9. **Trial activation and plan selection** - Revenue path
10. **Checkout flow (mocked)** - Money path
11. **Member invitation** - Team collaboration

### Phase 4: Advanced Features (Medium Priority)
12. **Magic link authentication** - Alternative auth method
13. **Password reset** - User recovery path
14. **Drag-and-drop policy reordering** - Complex interaction
15. **Shift swap** - On-call flexibility
16. **Organization switching** - Multi-tenant switching

### Phase 5: Marketing and Public (Lower Priority)
17. **Landing page loads** - Public entry point
18. **Documentation search** - User onboarding
19. **Contact form** - Lead generation
20. **Pricing page** - Conversion path

### Defer to Post-MVP
- Cross-tenant access prevention tests (security audit phase)
- Escalation timing tests (requires complex time mocking)
- Real-time update polling (requires async testing patterns)
- All email integration tests (requires email service setup)
- Webhook ingestion tests (requires mock webhook sender)
- Billing edge cases (trial expiration, subscription guards)

## Test Complexity Matrix

| Complexity | Feature Examples | Estimated Effort | Infrastructure Needs |
|------------|-----------------|------------------|---------------------|
| Low | Landing page, Login, Logout, Profile update | 1-2 hours per test | Basic test setup |
| Medium | Team CRUD, Alert list, Schedule view, Plan selection | 2-4 hours per test | Database, mocked auth |
| High | Magic links, Drag-and-drop, Checkout flow, Org switching | 4-8 hours per test | Email service, payment mocks, multi-user setup |
| Very High | Cross-tenant security, Escalation timing, Real-time updates, Webhook ingestion | 8-16 hours per test | Advanced mocking, time control, async patterns |

## Testing Anti-Pattern Scorecard

Use this to evaluate whether a proposed test should be written:

| Question | Yes = Good | No = Anti-Pattern |
|----------|-----------|-------------------|
| Does this test a user-visible behavior? | ✓ Write it | ✗ Skip it |
| Will this test catch regressions users care about? | ✓ Write it | ✗ Skip it |
| Is this the right testing layer (not unit/integration)? | ✓ Write it | ✗ Skip it |
| Can this test run independently (no shared state)? | ✓ Write it | ✗ Refactor first |
| Is this test fast enough (<5s per test)? | ✓ Write it | ✗ Optimize or skip |
| Will this test be maintainable as UI changes? | ✓ Write it | ✗ Use better selectors |

## Playwright-Specific Patterns

### Recommended Patterns
- **Page Object Model** - Centralize selectors and page interactions
- **Fixtures** - Reusable setup for logged-in users, orgs, teams
- **Test IDs** - `data-testid` for stable selectors
- **Auto-waiting** - Trust Playwright's built-in waiting, avoid manual waits
- **Parallel execution** - Unique test data enables parallel runs
- **Trace on failure** - Playwright trace for debugging failed tests

### Selector Priority
1. User-visible text: `page.getByRole('button', { name: 'Create Team' })`
2. Accessible roles: `page.getByRole('heading', { level: 1 })`
3. Test IDs: `page.getByTestId('team-list')`
4. Avoid: Complex CSS selectors, XPath

### Test Organization
```
tests/
├── auth/          # Authentication flows
├── dashboard/     # Protected app pages
├── marketing/     # Public pages
├── billing/       # Payment and subscription
├── fixtures/      # Reusable test setup
└── pages/         # Page Object Models
```

## Sources

Research confidence: **HIGH**

This research is based on:

**General E2E Testing Best Practices (2026):**
- [End-To-End Testing: 2026 Guide for E2E Testing](https://www.leapwork.com/blog/end-to-end-testing)
- [E2E Test Coverage: Ensure You're Testing the Right Scenarios](https://bugbug.io/blog/software-testing/e2e-test-coverage/)
- [How to Create E2E Testing Best Practices](https://oneuptime.com/blog/post/2026-01-30-e2e-testing-best-practices/view)
- [SaaS Testing Services - Testing SaaS Applications​ in 2026](https://www.qasource.com/saas-testing)
- [SaaS Application Testing - Automation & Best Practices](https://www.virtuosoqa.com/post/testing-saas-applications)

**Playwright and Test Patterns:**
- [Guide to Playwright end-to-end testing in 2026](https://www.deviqa.com/blog/guide-to-playwright-end-to-end-testing-in-2025/)
- [Building a Comprehensive E2E Test Suite with Playwright: Lessons from 100+ Test Cases](https://dev.to/bugslayer/building-a-comprehensive-e2e-test-suite-with-playwright-lessons-from-100-test-cases-171k)
- [How to Get Started with Playwright for E2E Testing](https://oneuptime.com/blog/post/2026-01-26-playwright-e2e-testing/view)

**Authentication Testing:**
- [Building a Bulletproof E2E Testing Strategy for User Authentication](https://dev.to/__3a368075913ae5b0fd5f/building-a-bulletproof-e2e-testing-strategy-for-user-authentication-49fp)
- [E2E testing | Stytch authentication](https://stytch.com/docs/b2b/guides/testing/e2e-testing)
- [What is Magic Link Login? How it Works](https://www.pingidentity.com/en/resources/blog/post/what-is-magic-link-login.html)

**Multi-Tenant SaaS Testing:**
- [QA for SaaS: What You Must Know Before Launch](https://softwareumbrella.com/blog/qa-for-saas-2026)
- [Designing a Multi-Tenant SaaS Application: Data Isolation Strategies](https://medium.com/@niteshthakur498/designing-a-multi-tenant-saas-application-data-isolation-strategies-dea298a1309b)
- [Tenant isolation - SaaS Architecture Fundamentals](https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/tenant-isolation.html)

**Real-Time and Complex Interactions:**
- [WebSocket Testing Essentials: Strategies and Code for Real-Time Apps](https://www.thegreenreport.blog/articles/websocket-testing-essentials-strategies-and-code-for-real-time-apps/websocket-testing-essentials-strategies-and-code-for-real-time-apps.html)
- [How to test drag-and-drop interactions in Playwright](https://reflect.run/articles/how-to-test-drag-and-drop-interactions-in-playwright/)
- [Drag and Drop with React. Writing E2E tests using Playwright](http://wanago.io/2024/05/06/react-drag-drop-e2e-playwright/)

**Billing and Payment Testing:**
- [Testing Stripe Billing | Stripe Documentation](https://docs.stripe.com/billing/testing)
- [Test your integration with test clocks | Stripe Documentation](https://docs.stripe.com/billing/testing/test-clocks)
- [How We Test Stripe Billing Cycles in 5 Minutes (Instead of Waiting 40 Days)](https://dev.to/paultowers/how-we-test-stripe-billing-cycles-in-5-minutes-instead-of-waiting-40-days-30jd)

**Email Testing:**
- [Setting up 2FA testing with Playwright and Mailosaur](https://mailosaur.com/blog/automate-2fa-mfa-testing-playwright)
- [How to test signup flows with Playwright and real email verification](https://dev.to/rodion_3389008d3dc9f14749/how-to-test-signup-flows-with-playwright-and-real-email-verification-2ki7)
- [Tigrmail | Temporary Email API for E2E Testing](https://tigrmail.com/)

**Testing Anti-Patterns:**
- [Modern E2E Test Architecture: Patterns and Anti-Patterns for a Maintainable Test Suite](https://www.thunders.ai/articles/modern-e2e-test-architecture-patterns-and-anti-patterns-for-a-maintainable-test-suite)
- [Avoiding Test Automation Pitfalls: 5 Common Anti-Patterns](https://www.testdevlab.com/blog/5-test-automation-anti-patterns-and-how-to-avoid-them)
- [E2E Testing: Mistakes to Avoid & Improve Your Tests](https://testquality.com/end-to-end-testing-mistakes-to-avoid/)
- [Software Testing Anti-patterns · Codepipes Blog](https://blog.codepipes.com/testing/software-testing-antipatterns.html)

**Incident Management Context:**
- [Incident Management: The Essential Guide for Test Environment 2026](https://www.apwide.com/incident-management-the-essential-guide/)
- [5 best AI-powered incident management platforms 2026](https://incident.io/blog/5-best-ai-powered-incident-management-platforms-2026)

---
*E2E Testing Feature Research for: NearIRM SaaS Application*
*Researched: 2026-02-07*
*Confidence: HIGH (current best practices, verified patterns, authoritative sources)*
