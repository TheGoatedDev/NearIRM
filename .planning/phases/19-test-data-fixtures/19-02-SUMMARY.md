---
phase: 19-test-data-fixtures
plan: 02
subsystem: e2e-testing
tags: [playwright, fixtures, authentication, test-data, worker-scoped, test-scoped]
dependency-graph:
  requires: [19-01, 18-02, 18-03]
  provides: [authenticated-fixture, org-context-fixture]
  affects: [all-future-e2e-tests]
tech-stack:
  added: [worker-scoped-storage-state, test-scoped-org-context]
  patterns: [playwright-fixtures, storage-state-caching, deterministic-test-data]
key-files:
  created:
    - e2e/fixtures/authenticated.ts
    - e2e/fixtures/org-context.ts
decisions: []
metrics:
  duration: 243s
  completed: 2026-02-08
---

# Phase 19 Plan 02: Authenticated & Organization Context Fixtures Summary

**One-liner:** Worker-scoped authenticated fixture with storage state caching + test-scoped organization context fixture providing full user + org + team setup per test.

## What Was Built

Created two Playwright fixtures that eliminate authentication and organization setup boilerplate from test bodies:

1. **authenticated.ts** - Worker-scoped fixture that creates a unique user per worker, logs in once via UI, caches storage state, and provides pre-authenticated sessions to all tests in that worker
2. **org-context.ts** - Test-scoped fixture that extends authenticated, creates organization + member + team + teamMember via DB inserts, sets activeOrganizationId on session, invalidates cache, and provides complete context object

## Implementation Details

### Task 1: Worker-Scoped Authenticated Fixture

**File:** `e2e/fixtures/authenticated.ts`

**Pattern:** Playwright worker-scoped authentication with storage state caching

**Implementation:**
- Extends base fixture with storageState override and workerStorageState fixture
- Uses `{ scope: 'worker' }` to run once per parallel worker (critical for performance)
- Generates deterministic user data using `generateUserData(workerIndex)` from factories
- Creates user via `createTestUser()` with emailVerified=true to skip verification flow
- Creates new browser page with `storageState: undefined` to avoid inheritance
- Navigates to `/auth`, fills email + password, submits, waits for `/dashboard` redirect
- Saves storage state to `.auth/worker-N.json` in project outputDir (test-results/)
- Caches storage state file - if it exists, skips login and reuses it
- All subsequent tests in worker inherit authenticated session automatically

**Key constraints met:**
- Worker-scoped (NOT test-scoped) via `{ scope: 'worker' }` tuple syntax
- Email uses `@e2e-test.local` domain for auto-cleanup pattern matching
- Storage state isolated per worker for parallel safety
- 15-second timeout for dashboard redirect

**Commit:** `6309b18`

### Task 2: Test-Scoped Organization Context Fixture

**File:** `e2e/fixtures/org-context.ts`

**Pattern:** Test-scoped DB seeding with cache invalidation

**Implementation:**
- Extends authenticated fixture (inherits pre-logged-in state + auto-cleanup)
- Defines `OrgContext` interface: `{ userId, orgId, orgName, orgSlug, teamId, teamName }`
- Generates unique org data per test using `generateOrgData(testId)`
- Looks up authenticated user by regenerating their email from `generateUserData(workerIndex)`
- Creates organization with `crypto.randomUUID()` (varchar(36) requirement)
- Creates member record (owner role) with `crypto.randomUUID()` (varchar(36))
- Creates team with `createId()` from cuid2 (varchar(24) requirement)
- Creates teamMember record (admin role) with `createId()` (varchar(24))
- **Critical:** Sets `session.activeOrganizationId = orgId` so BetterAuth API calls include org context
- Calls `invalidateByReload(page)` to flush tRPC cache after DB seeding
- Passes complete context object to test

**ID format strategy:**
- varchar(36) fields (orgId, memberId): `crypto.randomUUID()`
- varchar(24) fields (teamId, teamMemberId): `createId()` from @paralleldrive/cuid2

**Cleanup:** Handled automatically by base fixture - all test emails use `@e2e-test.local` pattern

**Commit:** `50163b1`

## Verification

All verification criteria passed:

1. ✅ `pnpm typecheck` passes without errors
2. ✅ Both `e2e/fixtures/authenticated.ts` and `e2e/fixtures/org-context.ts` exist
3. ✅ authenticated.ts has `{ scope: 'worker' }` for worker-level auth caching
4. ✅ org-context.ts creates organization, member, team, and teamMember records
5. ✅ org-context.ts sets activeOrganizationId on session
6. ✅ org-context.ts calls invalidateByReload after DB seeding
7. ✅ Both fixtures inherit auto-cleanup from base.ts

## Success Criteria Met

- ✅ authenticated fixture provides pre-logged-in user per worker
- ✅ orgContext fixture provides user + org + team context per test
- ✅ Parallel workers use different user emails (workerIndex-based seeding)
- ✅ After org data seeding, page reload ensures fresh tRPC cache
- ✅ All test data cleaned up automatically via email pattern

## Deviations from Plan

None - plan executed exactly as written.

## Impact

**For test authors:**
- Import `test` from `e2e/fixtures/authenticated.ts` → pre-authenticated session (no login boilerplate)
- Import `test` from `e2e/fixtures/org-context.ts` → full org + team context available via `orgContext` fixture parameter

**Performance:**
- Worker-scoped auth = one login per worker (not per test)
- Storage state caching means second+ tests in worker skip login entirely
- For 100 tests across 4 workers: 4 logins instead of 100 logins

**Example usage:**
```typescript
// Authenticated only
import { test, expect } from '@/e2e/fixtures/authenticated';

test('can access dashboard', async ({ page }) => {
  // Already logged in, session persists across tests in this worker
  await page.goto('/dashboard');
  await expect(page.locator('h1')).toContainText('Dashboard');
});

// Org context
import { test, expect } from '@/e2e/fixtures/org-context';

test('can view team members', async ({ page, orgContext }) => {
  // Already logged in + org + team created
  await page.goto(`/org/${orgContext.orgSlug}/teams/${orgContext.teamId}`);
  await expect(page.locator('table')).toBeVisible();
});
```

## Files Created

| File | Purpose | Lines |
|------|---------|-------|
| e2e/fixtures/authenticated.ts | Worker-scoped auth fixture with storage state caching | 65 |
| e2e/fixtures/org-context.ts | Test-scoped org + team context fixture | 99 |

## Next Steps

Ready for Phase 19 Plan 03 (if any) or Phase 20.

Tests can now:
1. Import authenticated fixture for basic logged-in state
2. Import org-context fixture for full organizational context
3. Focus test bodies on behavior, not setup

## Self-Check

Verifying all claimed files and commits exist:

**Files:**
- FOUND: e2e/fixtures/authenticated.ts
- FOUND: e2e/fixtures/org-context.ts

**Commits:**
- FOUND: 6309b18 (Task 1: worker-scoped authenticated fixture)
- FOUND: 50163b1 (Task 2: test-scoped organization context fixture)

## Self-Check: PASSED

All files and commits verified.
