# Master Index - NEAR IRM Knowledge Base

**Last Updated:** 2026-01-18

## Overview

This knowledge base contains accumulated insights, decisions, and context for the NEAR IRM (Incident Response Management) project. All documentation follows the AI_NOTES system for persistent knowledge across sessions.

**External Documentation:**
- [README.md](../README.md) - Project setup, quick start, and deployment guide
- [TESTING.md](./TESTING.md) - Comprehensive testing documentation

---

## Knowledge Domains

### 🟢 Testing & Quality Assurance
**File:** [TESTING.md](./TESTING.md)  
**Status:** Up-to-date  
**Last Updated:** 2026-01-17  
**Coverage:**
- ⚠️ **Current state & limitations** (smoke tests vs real E2E tests)
- Playwright E2E testing setup
- Testcontainers for database isolation
- Why E2E tests over unit tests
- Test structure and organization (47 new real E2E tests)
- Running tests locally and in CI
- Writing new tests (examples of good vs bad tests)
- Troubleshooting guide
- Performance considerations
- **Test reliability issues and fixes**
- **Comprehensive test coverage** (alerts, targets, dashboard, errors)

**Recent Changes (2026-01-17):**
- Added critical issues section documenting current limitations
- Created 5 new test files with 47 real E2E tests
- Fixed reliability issues (removed waitForTimeout)
- Deprecated 3 smoke-only test files
- Test suite value improved from 2/10 to 7/10

**Key Topics:** E2E Testing, Playwright, Testcontainers, CI/CD, Test Isolation, Test Quality, Reliability

---

### 🟢 UI Framework & Design Language
**File:** [UI.md](./UI.md)  
**Status:** Up-to-date  
**Last Updated:** 2026-01-15  
**Coverage:**
- Tailwind CSS v4 + Shadcn UI setup
- Design principles (flat hierarchies, no card nesting)
- Color system and theming
- Responsive design patterns
- Component guidelines
- Typography (Poppins font family)
- Layout structures

**Key Topics:** Design system, Shadcn UI, Tailwind, Responsiveness, Dark mode

---

### 🟢 Backend Architecture
**File:** [BACKEND.md](./BACKEND.md)  
**Status:** Up-to-date  
**Last Updated:** 2026-01-17  
**Coverage:**
- tRPC API structure (routers: alert, target, delivery)
- Better Auth implementation (magic link, organization, **Stripe billing**)
- Organization scoping middleware (`orgGuard`)
- Notification system (email, webpush, slack, webhook)
- React Email templates for transactional emails
- **Subscription billing (organization-based, Stripe integration)**
- Multi-tenancy strategy
- Type safety patterns
- Error handling

**Key Topics:** tRPC, Better Auth, Stripe, Subscriptions, Multi-tenancy, Notifications, API Security

---

### 🟢 Database Design
**File:** [DATABASE.md](./DATABASE.md)  
**Status:** Up-to-date  
**Last Updated:** 2026-01-16  
**Coverage:**
- Schema organization (3 domains: auth, alerts, notifications)
- Table definitions and relationships
- Multi-tenancy via organization scoping
- Index strategy for performance
- CUID2 ID generation
- Migration workflow
- Query patterns and common pitfalls

**Key Topics:** Drizzle ORM, MySQL, Schema Design, Multi-tenancy, Indexes

---

## Core Documentation Files

| File | Purpose | Status |
|------|---------|--------|
| [MASTER_INDEX.md](./MASTER_INDEX.md) | Central hub (this file) | 🟢 Current |
| [DECISIONS_LOG.md](./DECISIONS_LOG.md) | Architectural decisions | 🟢 Current |
| [LEARNINGS.md](./LEARNINGS.md) | Insights and discoveries | 🟢 Current |
| [QUESTIONS.md](./QUESTIONS.md) | Open/resolved questions | 🟢 Current |
| [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) | Fast lookups | 🟢 Current |
| [UI.md](./UI.md) | UI framework documentation | 🟢 Current |
| [BACKEND.md](./BACKEND.md) | Backend architecture | 🟢 Current |
| [DATABASE.md](./DATABASE.md) | Database design | 🟢 Current |
| [TESTING.md](./TESTING.md) | Testing guide | 🟢 Current |

---

## Recent Updates (2026-01-17)

### E2E Test Reliability Review & Implementation
**What Changed:**
- Comprehensive review of all 12 existing tests revealed they were smoke tests only
- Created 5 new test files with 47 real E2E tests covering user workflows
- Fixed reliability issues: removed `waitForTimeout()`, documented CI DATABASE_URL limitation
- Updated all documentation with honest assessment of test coverage
- Test suite value improved from 2/10 to 7/10

**New Test Files:**
- `e2e/tests/alert-workflows.spec.ts` - 6 tests for alert creation and management
- `e2e/tests/target-workflows.spec.ts` - 13 tests for target CRUD operations
- `e2e/tests/dashboard-integration.spec.ts` - 9 tests for full dashboard workflows
- `e2e/tests/alert-sending.spec.ts` - 7 tests for alert delivery workflows
- `e2e/tests/error-handling.spec.ts` - 12 tests for edge cases and error states

**Documentation Updated:**
- `TESTING.md` - Added critical issues section
- `LEARNINGS.md` - Added E2E test reliability entry
- `DECISIONS_LOG.md` - Added database-driven test architecture decision
- `QUICK_REFERENCE.md` - Added new test files and commands

**Key Decisions:**
- Chose Option A: Database-Driven E2E Tests for true integration testing
- Documented known limitations honestly (database disconnection, CI placeholder URL)
- Deprecated old smoke test files with clear warnings

---

## Cross-References

### Related Topics
- **TESTING.md** ↔️ **BACKEND.md**: Testing tRPC APIs and Better Auth flows
- **TESTING.md** ↔️ **DATABASE.md**: Testcontainers for database isolation
- **TESTING.md** ↔️ **DECISIONS_LOG.md**: Why we chose Playwright + Testcontainers
- **UI.md** ↔️ **QUICK_REFERENCE.md**: Common UI patterns and Shadcn commands
- **BACKEND.md** ↔️ **DATABASE.md**: API layer uses database schema
- **DECISIONS_LOG.md** ↔️ **BACKEND.md**: Why we chose tRPC, Better Auth, etc.
- **DECISIONS_LOG.md** ↔️ **DATABASE.md**: Why we chose Drizzle, CUID2, multi-tenancy approach
- **DECISIONS_LOG.md** ↔️ **UI.md**: Why we chose specific UI technologies
- **LEARNINGS.md** ↔️ **BACKEND.md**: tRPC patterns, middleware insights
- **LEARNINGS.md** ↔️ **DATABASE.md**: Query patterns, performance tips
- **LEARNINGS.md** ↔️ **UI.md**: Hard-won UI/UX insights
- **LEARNINGS.md** ↔️ **TESTING.md**: Testcontainers insights, E2E patterns

---

## Project Context

**Project:** NEAR IRM (Incident Response Management)  
**Stack:**
- **Frontend:** Next.js 16 (App Router), React Server Components
- **Styling:** Tailwind CSS v4, Shadcn UI
- **Backend:** tRPC, Better Auth
- **Database:** MySQL with Drizzle ORM
- **Testing:** Playwright E2E with Testcontainers
- **Package Manager:** pnpm

**Purpose:** Multi-tenant incident response management system with alerts, deliveries, and targets.

---

## Maintenance Schedule

**Weekly (5 min):**
- Check `QUESTIONS.md` for resolved items needing documentation
- Scan git commits for undocumented decisions

**Monthly (15 min):**
- Review 🟡 items → promote to 🟢 or flag 🔴
- Update `QUICK_REFERENCE.md` for stale entries
- Add outcomes to recent decisions

**Quarterly (30 min):**
- Audit all 🟢 items for relevance
- Archive 🔴 outdated content
- Reorganize if structure needs adjustment

---

## Contributing to AI_NOTES

When adding knowledge:

1. **Update this index** with links to new documents
2. **Use status indicators**: 🟢 (current) | 🟡 (needs review) | 🔴 (outdated)
3. **Document WHY, not just WHAT**
4. **Write for 6-months-from-now**
5. **Cross-reference related topics**

---

## Status Legend

- 🟢 **Up-to-date**: Validated and actively useful
- 🟡 **Needs Review**: Recently added or requires validation
- 🔴 **Outdated**: Needs update or archival
- 📦 **Archived**: Historical reference only
