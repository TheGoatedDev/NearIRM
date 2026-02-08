---
phase: 17-fix-57-failing-e2e-tests
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - e2e/tests/auth/signin.spec.ts
  - e2e/tests/auth/signup.spec.ts
  - e2e/tests/auth/magic-link.spec.ts
  - e2e/tests/auth/reset-password.spec.ts
  - e2e/tests/auth/forgot-password.spec.ts
  - e2e/fixtures/unauthenticated.ts
  - e2e/utils/auth-helpers.ts
autonomous: true
must_haves:
  truths:
    - "All auth E2E tests navigate to the correct routes (/login, /signup instead of /auth)"
    - "Signup tests directly navigate to /signup instead of toggling from signin"
    - "createTestUser() and cleanupTestUser() delete team_audit_log records before user deletion"
    - "All 57 previously failing tests pass"
  artifacts:
    - path: "e2e/tests/auth/signin.spec.ts"
      provides: "Updated signin tests pointing to /login"
    - path: "e2e/tests/auth/signup.spec.ts"
      provides: "Updated signup tests pointing to /signup"
    - path: "e2e/tests/auth/magic-link.spec.ts"
      provides: "Updated magic link tests pointing to /login"
    - path: "e2e/tests/auth/reset-password.spec.ts"
      provides: "Updated reset password post-success flow"
    - path: "e2e/fixtures/unauthenticated.ts"
      provides: "Updated auth selectors for separate login/signup pages"
    - path: "e2e/utils/auth-helpers.ts"
      provides: "FK-safe user cleanup including teamAuditLog"
  key_links:
    - from: "e2e/tests/auth/signin.spec.ts"
      to: "/login"
      via: "page.goto"
      pattern: 'page\.goto\("/login"\)'
    - from: "e2e/tests/auth/signup.spec.ts"
      to: "/signup"
      via: "page.goto"
      pattern: 'page\.goto\("/signup"\)'
    - from: "e2e/utils/auth-helpers.ts"
      to: "teamAuditLog"
      via: "delete before user"
      pattern: "delete.*teamAuditLog"
---

<objective>
Fix all 57 failing E2E tests caused by two independent root causes:
1. Auth routes renamed (/auth -> /login and /signup as separate pages) but tests not updated
2. createTestUser()/cleanupTestUser() missing team_audit_log deletion causing FK constraint errors

Purpose: Restore full E2E test suite to passing state
Output: All auth test files and auth-helpers updated
</objective>

<execution_context>
@/Users/thomasburridge/.claude/get-shit-done/workflows/execute-plan.md
@/Users/thomasburridge/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@e2e/tests/auth/signin.spec.ts
@e2e/tests/auth/signup.spec.ts
@e2e/tests/auth/magic-link.spec.ts
@e2e/tests/auth/reset-password.spec.ts
@e2e/tests/auth/forgot-password.spec.ts
@e2e/fixtures/unauthenticated.ts
@e2e/utils/auth-helpers.ts
@src/app/(public)/login/_components/login-form.tsx
@src/app/(public)/signup/_components/signup-form.tsx
@src/app/(public)/auth/reset-password/page.tsx
@src/app/(public)/auth/forgot-password/page.tsx
@src/server/db/schema/teams.ts
</context>

<tasks>

<task type="auto">
  <name>Task 1: Fix team_audit_log FK constraint in auth-helpers cleanup</name>
  <files>e2e/utils/auth-helpers.ts</files>
  <action>
In `e2e/utils/auth-helpers.ts`, fix both `createTestUser()` and `cleanupTestUser()` to delete `teamAuditLog` records before deleting users.

1. Add `teamAuditLog` to the import from `../../src/server/db/schema/teams` (line 17 already imports `teamMembers` — add `teamAuditLog` to the same import).

2. In `createTestUser()` (the stale user cleanup block, lines 237-257): Add deletion of `teamAuditLog` records BEFORE the `teamMembers` deletion (line 239). Delete where `actorId = existing.id` OR `targetUserId = existing.id`:
   ```typescript
   // Delete team_audit_log records that reference this user
   await db
     .delete(teamAuditLog)
     .where(
       or(
         eq(teamAuditLog.actorId, existing.id),
         eq(teamAuditLog.targetUserId, existing.id),
       ),
     );
   ```

3. In `cleanupTestUser()` (lines 312-342): Add team-related cleanup BEFORE deleting accounts. After finding the user (line 326), add:
   ```typescript
   // Delete team_audit_log records that reference this user
   await db
     .delete(teamAuditLog)
     .where(
       or(
         eq(teamAuditLog.actorId, userId),
         eq(teamAuditLog.targetUserId, userId),
       ),
     );

   // Delete team members referencing this user
   await db
     .delete(teamMembers)
     .where(
       or(
         eq(teamMembers.userId, userId),
         eq(teamMembers.addedBy, userId),
       ),
     );

   // Delete organization member records
   await db.delete(member).where(eq(member.userId, userId));

   // Delete sessions
   await db.delete(session).where(eq(session.userId, userId));
   ```

   Note: `cleanupTestUser()` currently only deletes `account`, `verification`, and `user` — it is missing `teamAuditLog`, `teamMembers`, `member`, and `session`. The `or` import is already available from drizzle-orm (line 9).
  </action>
  <verify>TypeScript compiles without errors: `npx tsc --noEmit --project tsconfig.json 2>&1 | grep -i "auth-helpers" || echo "No errors in auth-helpers"`</verify>
  <done>Both createTestUser() and cleanupTestUser() delete teamAuditLog records (actorId and targetUserId) before attempting user deletion. cleanupTestUser() also deletes teamMembers, member, and session records.</done>
</task>

<task type="auto">
  <name>Task 2: Update auth test routes and selectors for /login and /signup split</name>
  <files>
    e2e/tests/auth/signin.spec.ts
    e2e/tests/auth/signup.spec.ts
    e2e/tests/auth/magic-link.spec.ts
    e2e/tests/auth/reset-password.spec.ts
    e2e/tests/auth/forgot-password.spec.ts
    e2e/fixtures/unauthenticated.ts
  </files>
  <action>
**A. Update `e2e/fixtures/unauthenticated.ts` selectors:**

The login and signup are now separate pages (not toggle modes). Update `authSelectors`:
- Change `signUpLink` from `'button:has-text("Sign up")'` to `'a[href="/signup"]'` (it's a Next.js Link on the login page, text "Sign up")
- Change `signInLink` from `'button:has-text("Sign in")'` to `'a[href="/login"]'` (it's a Next.js Link on the signup page, text "Sign in")
- Keep `forgotPasswordLink` as `'a[href="/auth/forgot-password"]'` (unchanged — still correct)

**B. Update `e2e/tests/auth/signin.spec.ts`:**

All 5 tests navigate to `/auth` — change every `page.goto("/auth")` to `page.goto("/login")`.

Test "successful signin redirects to dashboard":
- Change `page.waitForURL("/", ...)` to `page.waitForURL("**/dashboard**", ...)` (login redirects to `/dashboard`)
- Change `await expect(page).toHaveURL("/")` to `await expect(page).toHaveURL(/\/dashboard/)`

Test "forgot password link is visible and navigates correctly":
- The forgot password link text on the actual page is "Forgot password?" (with question mark). The test currently checks `page.getByText("Forgot password")` — this is fine since getByText does substring matching. Keep as-is.

**C. Update `e2e/tests/auth/signup.spec.ts`:**

All 5 tests navigate to `/auth` then click signUpLink toggle — change to navigate directly to `/signup`.

For each test:
- Change `page.goto("/auth")` to `page.goto("/signup")`
- Remove the `page.click(authSelectors.signUpLink)` line (no longer needed — signup is its own page)

Test "displays signup form when clicking Sign up":
- Rename to "displays signup form on signup page"
- Just navigate to `/signup` and verify elements

**D. Update `e2e/tests/auth/magic-link.spec.ts`:**

All 4 tests navigate to `/auth` — change to `/login`.

Test "successfully authenticates with magic link":
- Change `page.waitForURL("/", ...)` to `page.waitForURL("**/dashboard**", ...)` (magic link callbackURL defaults to `/dashboard` per login-form.tsx line 82)
- Change `await expect(page).toHaveURL("/")` to `await expect(page).toHaveURL(/\/dashboard/)`

Test "can switch back to password mode":
- Verify "Sign in" text (not "Sign in with password") — the actual login form shows "Sign in" as CardTitle

**E. Update `e2e/tests/auth/reset-password.spec.ts`:**

Test "successfully resets password and can sign in" (lines 145-192):
- The success page shows "Password reset!" (with exclamation mark). Update line 173: `page.getByText("Password reset")` — this is fine (substring match). Keep as-is.
- Line 177: The "Sign in" button does `router.push("/login")`. Change the assertion on line 180 from `await expect(page).toHaveURL("/auth")` to `await expect(page).toHaveURL("/login")`.
- Lines 186-188: After signing in on `/login`, redirect goes to `/dashboard`. Change `page.waitForURL("/", ...)` to `page.waitForURL("**/dashboard**", ...)`.

**F. Update `e2e/tests/auth/forgot-password.spec.ts`:**

The forgot-password page title is "Forgot password?" (with question mark). The tests use `toContainText("Forgot password")` which matches via substring. No changes needed — these tests navigate to `/auth/forgot-password` which is still the correct route. Leave this file unchanged.
  </action>
  <verify>Run the auth tests: `npx playwright test e2e/tests/auth/ --reporter=list 2>&1 | tail -30`</verify>
  <done>All auth test files navigate to /login or /signup (not /auth). Signup tests go directly to /signup without toggle clicks. Post-login redirects expect /dashboard. Reset password "Sign in" button expects /login. All 19 auth tests pass.</done>
</task>

</tasks>

<verification>
Run the full E2E test suite to confirm all 57 previously failing tests now pass:
```bash
npx playwright test --reporter=list 2>&1 | tail -50
```
</verification>

<success_criteria>
- All auth E2E tests (signin, signup, magic-link, reset-password, forgot-password) pass
- All dashboard E2E tests pass (no more FK constraint errors from createTestUser)
- Zero test failures attributable to stale /auth routes or team_audit_log FK violations
</success_criteria>

<output>
After completion, create `.planning/quick/17-fix-57-failing-e2e-tests-across-auth-das/17-SUMMARY.md`
</output>
